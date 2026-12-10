from fastapi import APIRouter, status, Depends, HTTPException
from sqlmodel import Session, select
from api.tasks.schemas.objects_data import TaskStatus
from api.tasks.schemas.requests_data import ListStatusRequest
from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.groups.schemas.objects_data import GroupMembership, Group
from db.engine import get_session

router = APIRouter(
    prefix="/status/list",
    tags=["List"],
    responses={404: {"description": "Not found"}},
)

@router.get("/", status_code=status.HTTP_200_OK)
def list_status(
    data: ListStatusRequest = Depends(),
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> list[TaskStatus]:
    # Reject users who are not logged in
    if not current_user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Login required")

    group = session.get(Group, data.group_id)
    if group is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Group not found")

    member_match = session.exec(
        select(GroupMembership)
        .where(GroupMembership.group_id == data.group_id)
        .where(GroupMembership.user_id == current_user.id)
    ).first()

    if group.owner_user_id != current_user.id and not member_match:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not have permission to view statuses for this group")

    # Fetch and return all statuses for the group
    statuses = session.exec(
        select(TaskStatus).where(TaskStatus.group_id == data.group_id)
    ).all()
    return statuses