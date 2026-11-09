from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.groups.schemas.objects_data import Group, GroupMembership, JoinRequests
from db.engine import get_session

router = APIRouter(tags=["List join requests"])

@router.get("/{group_id}/join-requests", status_code=status.HTTP_200_OK)
def list_join_requests(
    group_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    group = session.get(Group, group_id)
    if group is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Group not found")
    
    if group.owner_user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permission denied")
    
    join_requests = session.exec(
        select(JoinRequests, User.username)
        .join(User, JoinRequests.user_id == User.id)
        .where(JoinRequests.group_id == group.id)
    ).all()
    
    return [
        {
            **join_request.model_dump(),
            "username": username,
        }
        for join_request, username in join_requests
    ]
    