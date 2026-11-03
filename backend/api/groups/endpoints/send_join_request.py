from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.groups.schemas.objects_data import Group, GroupMembership, JoinRequests
from db.engine import get_session

router = APIRouter(tags=["Group details"])

@router.post("/{group_id}/join-requests", status_code=status.HTTP_201_CREATED)
def send_join_request(
    group_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    group = session.get(Group, group_id)
    if group is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Group not found")
    if not group.accepting_joins or group.enrolled_count >= group.total_spots:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This group is not accepting join requests")

    membership = session.exec(
        select(GroupMembership).where(
            GroupMembership.group_id == group_id,
            GroupMembership.user_id == current_user.id,
        )
    ).first()
    if current_user.id == group.owner_user_id or membership is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="You are already in this group")

    existing_request = session.exec(
        select(JoinRequests).where(
            JoinRequests.group_id == group_id,
            JoinRequests.user_id == current_user.id,
        )
    ).first()
    if existing_request is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Join request already sent")

    session.add(JoinRequests(group_id=group_id, user_id=current_user.id))
    session.commit()
    return {"detail": "Join request sent"}