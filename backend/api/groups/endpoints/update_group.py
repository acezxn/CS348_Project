from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user, get_optional_current_user
from api.groups.schemas.objects_data import Group, GroupCategory, GroupMembership, JoinRequests
from api.groups.schemas.requests_data import UpdateGroupRequest
from api.shared_objects_data import Tag
from db.engine import get_session

router = APIRouter(tags=["Group details"])

@router.patch("/{group_id}")
def update_group(
    group_id: int,
    data: UpdateGroupRequest,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    group = session.get(Group, group_id)
    if group is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Group not found")
    if group.owner_user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the group owner can edit settings")

    updates = data.model_dump(exclude_unset=True)
    
    # Check if any of the required fields are null
    non_nullable_fields = {"name", "idea_title", "idea_description", "total_spots", "accepting_joins"}
    if any(field in updates and updates[field] is None for field in non_nullable_fields):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Required group settings cannot be null",
        )
        
    # Check whether name is already taken
    if "name" in updates:
        existing_group = session.exec(
            select(Group).where(Group.name == updates["name"], Group.id != group_id)
        ).first()
        if existing_group is not None:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Group name is already taken")
    
    # Check if the updated total spot is less than enrolled count
    if "total_spots" in updates and updates["total_spots"] < group.enrolled_count:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Total spots cannot be less than the current enrolled count",
        )

    # Load tag names if provided
    category_names = None
    if "tags" in updates:
        category_names = {}
        for submitted_tag in updates.pop("tags") or []:
            tag_name = submitted_tag.strip()
            if tag_name:
                category_names.setdefault(tag_name.casefold(), tag_name)

    try:
        # Update field and value from read request
        for field, value in updates.items():
            setattr(group, field, value)

        if category_names is not None:
            # Deletes all existing links
            existing_links = session.exec(
                select(GroupCategory).where(GroupCategory.group_id == group_id)
            ).all()
            
            for link in existing_links:
                session.delete(link)
            session.flush()

            # Add new links for the provided tags
            for tag_name in category_names.values():
                tag = session.exec(
                    select(Tag).where(Tag.name == tag_name, Tag.type == "group_category")
                ).first()
                if tag is None:
                    tag = Tag(name=tag_name, type="group_category")
                    session.add(tag)
                    session.flush()
                session.add(GroupCategory(group_id=group_id, tag_id=tag.id))

            session.flush()
            
            # Delete orphaned tags that are no longer linked to any group categories
            orphaned_tags = session.exec(
                select(Tag)
                .where(Tag.type == "group_category")
                .where(~Tag.id.in_(select(GroupCategory.tag_id)))
            ).all()
            
            for tag in orphaned_tags:
                session.delete(tag)

        session.add(group)
        session.commit()
        session.refresh(group)
        return group
    except Exception:
        session.rollback()
        raise
