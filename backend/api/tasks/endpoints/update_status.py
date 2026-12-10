from api.tasks.schemas.objects_data import TaskStatus
from fastapi import APIRouter, status, Depends, HTTPException
from sqlmodel import Session, select
from api.tasks.schemas.requests_data import UpdateStatusRequest
from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.groups.schemas.objects_data import GroupMembership, Group
from db.engine import get_session
import re

router = APIRouter(
    prefix="/status/update",
    tags=["Update"],
    responses={404: {"description": "Not found"}},
)

@router.patch("/", status_code=status.HTTP_200_OK)
def update_status(
    data: UpdateStatusRequest,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    # Check if the status exists
    status_obj = session.exec(
        select(TaskStatus).where(TaskStatus.id == data.status_id)
    ).first()
    if not status_obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Status not found")

    name = data.name.strip()
    if not name:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Status name cannot be empty")

    # An empty color keeps the current one
    if data.color and not re.fullmatch(r"#[0-9a-fA-F]{6}", data.color):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Color must be a hex value like #1a2b3c")

    # Check if the group exists
    group = session.get(Group, status_obj.group_id)
    if group is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Group not found")

    # Check if the user is a member of the group
    membership = session.exec(
        select(GroupMembership)
        .where(GroupMembership.group_id == status_obj.group_id)
        .where(GroupMembership.user_id == current_user.id)
    ).first()
    if group.owner_user_id != current_user.id and not membership:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "User is not a member of the group")

    # Check if the status already exists
    duplicate = session.exec(
        select(TaskStatus)
        .where(TaskStatus.group_id == status_obj.group_id)
        .where(TaskStatus.name == name)
        .where(TaskStatus.id != data.status_id)
    ).first()
    if duplicate:
        raise HTTPException(status.HTTP_409_CONFLICT, "Status already exists in the group")

    # Update the status
    status_obj.name = name
    if data.color:
        status_obj.color = data.color
    session.add(status_obj)
    session.commit()
    session.refresh(status_obj)
    return status_obj