from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from api.auth.security import get_current_user
from api.auth.schemas.objects_data import User
from api.groups.schemas.objects_data import Group, GroupMembership
from api.groups.schemas.requests_data import CreateGroupRequest
from db.engine import get_session

router = APIRouter(
    prefix="/new",
    tags=["New"],
    responses={404: {"description": "Not found"}},
)

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_group(
    data: CreateGroupRequest,
    session: Session = Depends(get_session),
    _current_user: User = Depends(get_current_user),
):
    existing_group = session.exec(select(Group).where(Group.name == data.name)).first()
    if existing_group:
        raise HTTPException(status.HTTP_409_CONFLICT, "Group name is already taken")

    group = Group(
        name=data.name,
        description=data.description,
        idea_title=data.idea_title,
        idea_description=data.idea_description,
        owner_user_id=_current_user.id,
        created_at=datetime.now(timezone.utc).isoformat(),
        total_spots=data.total_spots,
        accepting_joins=data.accepting_joins,
    )
    session.add(group)
    session.commit()
    session.refresh(group)
    session.add(GroupMembership(group_id=group.id, user_id=_current_user.id))
    group.enrolled_count = 1
    session.add(group)
    session.commit()
    session.refresh(group)
    return group