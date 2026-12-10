from datetime import datetime
from api.tasks.schemas.objects_data import Requirement, Task, TaskStatus
from fastapi import APIRouter, status, Depends, HTTPException
from sqlmodel import Session, delete, select
from api.tasks.schemas.requests_data import UpdateTaskRequest
from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.groups.schemas.objects_data import GroupMembership, Group
from db.engine import get_session
import random

router = APIRouter(
    prefix="/update",
    tags=["Update"],
    responses={404: {"description": "Not found"}},
)

@router.patch("/", status_code=status.HTTP_200_OK)
def update_task(
    data: UpdateTaskRequest,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    # Reject users who are not logged in
    if not current_user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Login required")
    
    # Validate required fields are present
    if not data.task_id or not data.title or not data.description or not data.started_at or not data.due_at:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Missing required fields")
    
    # Check if the task exists
    task = session.get(Task, data.task_id)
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
    
    owner_match = group.owner_user_id == current_user.id
    
    member_match = session.exec(
        select(GroupMembership)
        .where(GroupMembership.group_id == task.group_id)
        .where(GroupMembership.user_id == current_user.id)
    ).first()
    
    # Check if the user has permission to update the task
    if not owner_match and not member_match:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not have permission to update the task")
    
    # Validate that the dates are ISO 8601 timestamps
    try:
        start_timestamp = datetime.fromisoformat(data.started_at).timestamp()
        due_timestamp = datetime.fromisoformat(data.due_at).timestamp()
    except ValueError:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Dates must be ISO 8601 timestamps")
    
    # Validate that the due date is not earlier than the start date
    if due_timestamp < start_timestamp:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Due date cannot be earlier than start date")
    
    # Validate that the task starts after all the prerequisites are due
    for prereq_id in data.prerequisite_task_ids:
        prereq = session.exec(
            select(Task)
            .where(Task.id == prereq_id)
        ).first()
        
        if not prereq:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Prerequisite task with ID {prereq_id} not found")
        
        if prereq.id == task.id:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Task cannot be its own prerequisite")
        
        if prereq.group_id != task.group_id:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Prerequisite task with ID {prereq_id} is not in this group")

        prereq_due_timestamp = datetime.fromisoformat(prereq.due_at).timestamp()
        if start_timestamp < prereq_due_timestamp:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Task cannot start before all prerequisites are due")
        
    # Validate that the tasks depending on this task still start after it is due
    dependents = session.exec(
        select(Task)
        .join(Requirement, Requirement.dst_task_id == Task.id)
        .where(Requirement.src_task_id == task.id)
    ).all()
    
    for dependent in dependents:
        if datetime.fromisoformat(dependent.started_at).timestamp() < due_timestamp:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Task cannot be due after a dependent task starts")
    
    # Look up the status in the group, creating it if it does not exist
    task_status = None
    if data.status:
        task_status = session.exec(
            select(TaskStatus)
            .where(TaskStatus.group_id == task.group_id)
            .where(TaskStatus.name == data.status)
        ).first()
        
        if not task_status:
            task_status = TaskStatus(
                group_id=task.group_id,
                name=data.status,
                color="#{:06x}".format(random.randint(0, 0xFFFFFF)),
            )
            session.add(task_status)
            session.flush()
    
    # Validate that the title is unique within the group
    title_match = session.exec(
        select(Task)
        .where(Task.group_id == task.group_id)
        .where(Task.title == data.title)
        .where(Task.id != task.id)
    ).first()
    
    if title_match:
        raise HTTPException(status.HTTP_409_CONFLICT, "A task with this title already exists in this group")
    
    # Update the existing task
    task.title = data.title
    task.description = data.description
    task.started_at = data.started_at
    task.due_at = data.due_at
    task.status_id = task_status.id if task_status else None
    
    # Remove old prerequisites
    session.exec(
        delete(Requirement)
        .where(Requirement.dst_task_id == task.id)
    )
    
    session.flush()
    
    # Add the prerequisites (src: requirement, dst: new task)
    for prereq_id in set(data.prerequisite_task_ids):
        session.add(Requirement(src_task_id=prereq_id, dst_task_id=task.id))

    session.add(task)
    session.commit()
    session.refresh(task)
    return task