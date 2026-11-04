from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from api.auth.schemas.objects_data import User
from api.auth.security import get_optional_current_user
from api.groups.schemas.objects_data import Group, GroupCategory, GroupMembership, JoinRequests
from api.shared_objects_data import Tag
from db.engine import get_session

router = APIRouter(tags=["Group details"])


@router.get("/{group_id}")
def get_group_detail(
    group_id: int,
    session: Session = Depends(get_session),
    current_user: User | None = Depends(get_optional_current_user),
):
    group = session.get(Group, group_id)
    if group is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Group not found")

    member_ids = set(session.exec(
        select(GroupMembership.user_id).where(GroupMembership.group_id == group_id)
    ).all())
    member_ids.add(group.owner_user_id)
    members = []
    for member_id in member_ids:
        user = session.get(User, member_id)
        if user is not None:
            members.append({
                "id": user.id,
                "username": user.username,
                "is_owner": user.id == group.owner_user_id,
            })

    is_member = current_user is not None and current_user.id in member_ids
    has_pending_request = False
    if current_user is not None and not is_member:
        has_pending_request = session.exec(
            select(JoinRequests).where(
                JoinRequests.group_id == group_id,
                JoinRequests.user_id == current_user.id,
            )
        ).first() is not None

    group_categories = session.exec(
        select(Tag)
        .join(GroupCategory)
        .where(GroupCategory.tag_id == Tag.id)
        .where(GroupCategory.group_id == group_id)
        .where(Tag.type == "group_category")
    ).all()

    return {
        "id": group.id,
        "name": group.name,
        "description": group.description,
        "idea_title": group.idea_title,
        "idea_description": group.idea_description,
        "created_at": group.created_at,
        "total_spots": group.total_spots,
        "enrolled_count": group.enrolled_count,
        "accepting_joins": group.accepting_joins,
        "owner_user_id": group.owner_user_id,
        "is_owner": current_user is not None and current_user.id == group.owner_user_id,
        "members": members,
        "is_member": is_member,
        "has_pending_request": has_pending_request,
        "categories": [tag.name for tag in group_categories]
    }