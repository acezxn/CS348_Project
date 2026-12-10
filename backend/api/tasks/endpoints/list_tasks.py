from typing import Annotated
from fastapi import APIRouter, status, Depends, HTTPException, Query
from sqlmodel import Session, select
from api.tasks.schemas.objects_data import Requirement, Task, TaskStatus
from api.tasks.schemas.requests_data import ListTaskRequest
from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.groups.schemas.objects_data import GroupMembership, Group
from db.engine import get_session

router = APIRouter(
    prefix="/list",
    tags=["List"],
    responses={404: {"description": "Not found"}},
)

@router.get("/", status_code=status.HTTP_200_OK)
def list_tasks(
        data: Annotated[ListTaskRequest, Query()],
        session: Session = Depends(get_session),
        current_user: User = Depends(get_current_user),
    ):
    
    # Check if group exists
    group_id = data.group_id
    group = session.get(Group, group_id)
    
    if group is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Group not found")

    # Check if user is a member of the group
    is_member = group.owner_user_id == current_user.id or session.exec(
        select(GroupMembership)
        .where(GroupMembership.group_id == group_id)
        .where(GroupMembership.user_id == current_user.id)
    ).first() is not None
    
    if not is_member:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not have permission to view tasks in this group")

    # Build the base query
    statement = select(Task, TaskStatus.name, TaskStatus.color).outerjoin(
        TaskStatus, Task.status_id == TaskStatus.id
    ).where(Task.group_id == group_id)

    # Apply filtering if specified
    if data.filter_by and data.filter_value:
        column = getattr(Task, data.filter_by)
        statement = statement.where(column.icontains(data.filter_value.strip(), autoescape=True))

    # Apply ordering if specified
    order_column = getattr(Task, data.order_by or "started_at")
    order_column = order_column.desc() if data.order_direction == "desc" else order_column.asc()
    
    # Task.id tie-breaker keeps pages stable when sort values repeat
    statement = (
        statement.order_by(order_column, Task.id)
        .limit(data.max_results)
        .offset((data.pagination - 1) * data.max_results)
    )
    
    # Execute the query and return the results
    results = session.exec(statement).all()
    tasks = [task for task, _status_name, _status_color in results]
    task_ids = [task.id for task in tasks]
    requirements = session.exec(
        select(Requirement).where(Requirement.dst_task_id.in_(task_ids))
    ).all() if task_ids else []
    prerequisites_by_task = {}
    for requirement in requirements:
        prerequisites_by_task.setdefault(requirement.dst_task_id, []).append(requirement.src_task_id)

    return [
        {
            **task.model_dump(),
            "status": status_name,
            "status_color": status_color,
            "prerequisite_task_ids": prerequisites_by_task.get(task.id, []),
        }
        for task, status_name, status_color in results
    ]