from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user, get_optional_current_user
from api.groups.schemas.objects_data import Group, GroupMembership, JoinRequests
from api.groups.schemas.requests_data import UpdateGroupRequest
from db.engine import get_session

router = APIRouter(tags=["Group details"])

@router.patch("/{group_id}")
def update_group(
    group_id: int,
    data: UpdateGroupRequest,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    group = session.get(Group, group_id)
    if group is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Group not found")
    if group.owner_user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the group owner can edit settings")

    updates = data.model_dump(exclude_unset=True)
    non_nullable_fields = {"name", "idea_title", "idea_description", "total_spots", "accepting_joins"}
    if any(field in updates and updates[field] is None for field in non_nullable_fields):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Required group settings cannot be null",
        )
    if "name" in updates:
        existing_group = session.exec(
            select(Group).where(Group.name == updates["name"], Group.id != group_id)
        ).first()
        if existing_group is not None:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Group name is already taken")
    if "total_spots" in updates and updates["total_spots"] < group.enrolled_count:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Total spots cannot be less than the current enrolled count",
        )

    for field, value in updates.items():
        setattr(group, field, value)
    session.add(group)
    session.commit()
    session.refresh(group)
    return group
