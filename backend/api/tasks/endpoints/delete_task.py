from fastapi import APIRouter, status, Depends, HTTPException
from sqlmodel import Session, delete, or_, select
from api.tasks.schemas.objects_data import Assignment, Requirement, Task
from api.tasks.schemas.requests_data import DeleteTaskRequest
from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.groups.schemas.objects_data import GroupMembership, Group
from db.engine import get_session

router = APIRouter(
    prefix="/delete",
    tags=["Delete"],
    responses={404: {"description": "Not found"}},
)

@router.delete("/", status_code=status.HTTP_200_OK)
def delete_task(
    data: DeleteTaskRequest,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    # Reject users who are not logged in
    if not current_user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Login required")
    
    # Fetch the task to be deleted
    task = session.exec(
        select(Task).where(Task.id == data.task_id)
    ).first()

    if not task:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")

    group = session.exec(
        select(Group)
        .where(Group.id == task.group_id)
        .with_for_update()
    ).first()
    if group is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Group not found")

    task = session.exec(
        select(Task)
        .where(Task.id == data.task_id)
        .with_for_update()
    ).first()
    if not task:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")
    
    # Reject users who are not in the group
    owner_match = group.owner_user_id == current_user.id

    member_match = session.exec(
        select(GroupMembership)
        .where(GroupMembership.group_id == task.group_id)
        .where(GroupMembership.user_id == current_user.id)
    ).first()

    if not owner_match and not member_match:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not have permission to delete this task")

    # Delete all assignments associated with the task
    session.exec(
        delete(Assignment).where(Assignment.task_id == task.id)
    )
    
    # Get all prerequisite objects pending deletion
    requirement_ids = session.exec(
        select(Requirement.id)
        .where(or_(Requirement.src_task_id == task.id, Requirement.dst_task_id == task.id))
    ).all()
    
    # Delete all requirements associated with the task
    session.exec(
        delete(Requirement).where(Requirement.id.in_(requirement_ids))
    )
    
    # Requirements and assignments must be gone before the task row
    session.flush()
    session.delete(task)
    session.commit()
    return {"detail": "Task deleted successfully"}