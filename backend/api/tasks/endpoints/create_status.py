from api.tasks.schemas.objects_data import TaskStatus
from fastapi import APIRouter, status, Depends, HTTPException
from sqlmodel import Session, select
from api.tasks.schemas.requests_data import CreateStatusRequest
from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.groups.schemas.objects_data import GroupMembership, Group
from db.engine import get_session
import random
import re
router = APIRouter(
    prefix="/status/new",
    tags=["New"],
    responses={404: {"description": "Not found"}},
)

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_status(
    data: CreateStatusRequest,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    name = data.name.strip()
    if not name:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Status name cannot be empty")

    # Lock the group row
    group = session.exec(
        select(Group)
        .where(Group.id == data.group_id)
        .with_for_update()
    ).first()
    if not group:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Group not found")

    # Check if the user owns or belongs to the group
    membership = session.exec(
        select(GroupMembership)
        .where(GroupMembership.group_id == data.group_id)
        .where(GroupMembership.user_id == current_user.id)
        .with_for_update()
    ).first()
    if group.owner_user_id != current_user.id and not membership:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "User is not a member of the group")

    # Check if the status already exists
    status_obj = session.exec(
        select(TaskStatus)
        .where(TaskStatus.group_id == data.group_id)
        .where(TaskStatus.name == name)
    ).first()
    if status_obj:
        raise HTTPException(status.HTTP_409_CONFLICT, "Status already exists in the group")

    if not re.fullmatch(r"#[0-9a-fA-F]{6}", data.color):
        # Assign a random hex color if not provided or invalid
        data.color = "#{:06x}".format(random.randint(0, 0xFFFFFF))

    # Create the new status
    status_obj = TaskStatus(group_id=data.group_id, name=name, color=data.color)
    session.add(status_obj)
    session.commit()
    session.refresh(status_obj)
    return status_obj