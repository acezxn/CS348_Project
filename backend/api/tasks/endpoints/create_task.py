from datetime import datetime
from api.tasks.schemas.objects_data import Task, TaskStatus, Requirement
from fastapi import APIRouter, status, Depends, HTTPException
from sqlmodel import Session, select
from api.tasks.schemas.requests_data import CreateTaskRequest
from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.groups.schemas.objects_data import GroupMembership, Group
from db.engine import get_session
import random

router = APIRouter(
    prefix="/new",
    tags=["New"],
    responses={404: {"description": "Not found"}},
)

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_task(
    data: CreateTaskRequest,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    # Reject users who are not logged in
    if not current_user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Login required")

    # Validate required fields are present
    if not data.group_id or not data.title or not data.description or not data.started_at or not data.due_at:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Missing required fields")

    # Lock the group row
    group = session.exec(
        select(Group)
        .where(Group.id == data.group_id)
        .with_for_update()
    ).first()

    if group is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Group not found")

    owner_match = group.owner_user_id == current_user.id

    # Lock the membership row
    member_match = session.exec(
        select(GroupMembership)
        .where(GroupMembership.group_id == data.group_id)
        .where(GroupMembership.user_id == current_user.id)
        .with_for_update()
    ).first()

    # Check if the user has permission to create a task in the group
    if not owner_match and not member_match:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not have permission to create a task in this group")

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
    for prereq_id in set(data.prerequisite_task_ids):
        prereq = session.exec(
            select(Task)
            .where(Task.id == prereq_id)
            .with_for_update()
        ).first()

        if not prereq:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Prerequisite task with ID {prereq_id} not found")

        if prereq.group_id != data.group_id:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Prerequisite task with ID {prereq_id} is not in this group")

        prereq_due_timestamp = datetime.fromisoformat(prereq.due_at).timestamp()
        if start_timestamp < prereq_due_timestamp:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Task cannot start before all prerequisites are due")

    # Look up the status in the group, creating it if it does not exist
    task_status = None
    if data.status:
        task_status = session.exec(
            select(TaskStatus)
            .where(TaskStatus.group_id == data.group_id)
            .where(TaskStatus.name == data.status)
        ).first()

        if not task_status:
            task_status = TaskStatus(
                group_id=data.group_id,
                name=data.status,
                color="#{:06x}".format(random.randint(0, 0xFFFFFF)),
            )
            session.add(task_status)
            session.flush()

    # Validate that the title is unique within the group
    title_match = session.exec(
        select(Task)
        .where(Task.group_id == data.group_id)
        .where(Task.title == data.title)
    ).first()

    if title_match:
        raise HTTPException(status.HTTP_409_CONFLICT, "A task with this title already exists in this group")

    # Create the new task
    new_task = Task(
        group_id=data.group_id,
        title=data.title,
        description=data.description,
        started_at=data.started_at,
        due_at=data.due_at,
        status_id=task_status.id if task_status else None,
    )
    session.add(new_task)
    session.flush()

    # Add the prerequisites (src: requirement, dst: new task)
    for prereq_id in set(data.prerequisite_task_ids):
        session.add(Requirement(src_task_id=prereq_id, dst_task_id=new_task.id))

    session.commit()
    session.refresh(new_task)
    return new_task