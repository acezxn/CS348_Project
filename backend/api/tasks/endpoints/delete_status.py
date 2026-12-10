from fastapi import APIRouter, status, Depends, HTTPException
from sqlmodel import Session, select
from api.tasks.schemas.objects_data import Task, TaskStatus
from api.tasks.schemas.requests_data import DeleteStatusRequest
from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.groups.schemas.objects_data import GroupMembership, Group
from db.engine import get_session

router = APIRouter(
    prefix="/status/delete",
    tags=["Delete"],
    responses={404: {"description": "Not found"}},
)

@router.delete("/", status_code=status.HTTP_200_OK)
def delete_status(
    data: DeleteStatusRequest,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    # Reject users who are not logged in
    if not current_user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Login required")
    
    # Fetch the status to be deleted
    status_obj = session.exec(
        select(TaskStatus)
        .where(TaskStatus.id == data.status_id)
        .with_for_update()
    ).first()

    if not status_obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Status not found")
    
    # Reject users who are not in the group
    owner_match = session.exec(
        select(Group)
        .where(Group.id == status_obj.group_id)
        .where(Group.owner_user_id == current_user.id)
        .with_for_update()
    ).first()

    member_match = session.exec(
        select(GroupMembership)
        .where(GroupMembership.group_id == status_obj.group_id)
        .where(GroupMembership.user_id == current_user.id)
        .with_for_update()
    ).first()

    if not owner_match and not member_match:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not have permission to delete this status")

    # Tasks keep no status when their explicitly deleted status is removed
    tasks = session.exec(select(Task).where(Task.status_id == status_obj.id)).all()
    for task in tasks:
        task.status_id = None
        session.add(task)

    session.flush()
    session.delete(status_obj)
    session.commit()
    return {"detail": "Status deleted successfully"}