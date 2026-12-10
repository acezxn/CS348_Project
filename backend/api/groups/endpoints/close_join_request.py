from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.groups.schemas.objects_data import Group, GroupMembership, JoinRequests
from db.engine import get_session

router = APIRouter(tags=["Close join requests"])

@router.post("/{group_id}/join-requests/{request_id}/close", status_code=status.HTTP_200_OK)
def close_join_request(
    group_id: int,
    request_id: int,
    accept: bool,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    # Locks the group row for update to prevent race conditions when modifying enrolled_count
    group = session.exec(
        select(Group)
        .where(Group.id == group_id)
        .with_for_update()
    ).first()
    
    if group is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Group not found")
    
    if group.owner_user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permission denied")
    
    join_request = session.exec(
        select(JoinRequests).where(
            JoinRequests.id == request_id,
            JoinRequests.group_id == group_id,
        ).with_for_update()
    ).first()
    if join_request is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Join request not found")
    
    if accept:
        membership = session.exec(
            select(GroupMembership).where(
                GroupMembership.group_id == group_id,
                GroupMembership.user_id == join_request.user_id,
            )
        ).first()
        if membership is None:
            if group.enrolled_count >= group.total_spots:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="This group has no available spots",
                )
            session.add(GroupMembership(group_id=group_id, user_id=join_request.user_id))
            group.enrolled_count += 1
            session.add(group)
    
    session.delete(join_request)
    session.commit()
    
    return {"detail": "Join request closed"}
    