from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.groups.schemas.objects_data import Group, GroupMembership, JoinRequests, GroupCategory
from api.shared_objects_data import Tag
from db.engine import get_session

router = APIRouter(tags=["Group details"])

@router.delete("/{group_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_group(
    group_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    group = session.get(Group, group_id)
    if group is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Group not found")
    if group.owner_user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the group owner can delete this group")

    for model in (GroupMembership, JoinRequests, GroupCategory):
        related_rows = session.exec(select(model).where(model.group_id == group_id)).all()
        for row in related_rows:
            session.delete(row)

    session.flush()
    session.delete(group)
    session.flush()

    orphaned_tags = session.exec(
        select(Tag).where(Tag.type == "group_category")
        .where(~Tag.id.in_(select(GroupCategory.tag_id)))
    ).all()
    for tag in orphaned_tags:
        session.delete(tag)
    session.commit()