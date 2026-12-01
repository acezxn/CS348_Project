from fastapi import HTTPException, status
from sqlmodel import Session, select

from api.auth.schemas.objects_data import User
from api.groups.schemas.objects_data import Group, GroupMembership


def require_group_member(session: Session, current_user: User, group_id: int) -> Group:
    group = session.get(Group, group_id)
    if group is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Group not found")

    is_owner = group.owner_user_id == current_user.id
    if not is_owner:
        membership = session.exec(
            select(GroupMembership).where(
                GroupMembership.group_id == group_id,
                GroupMembership.user_id == current_user.id,
            )
        ).first()
        if membership is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not in group",
            )

    return group
