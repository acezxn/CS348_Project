from datetime import datetime, timezone

from api.shared_objects_data import Tag
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from api.auth.security import get_current_user
from api.auth.schemas.objects_data import User
from api.groups.schemas.objects_data import Group, GroupCategory, GroupMembership
from api.groups.schemas.requests_data import CreateGroupRequest
from db.engine import get_session

router = APIRouter(
    prefix="/new",
    tags=["New"],
    responses={404: {"description": "Not found"}},
)

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_group(
    data: CreateGroupRequest,
    session: Session = Depends(get_session),
    _current_user: User = Depends(get_current_user),
):
    existing_group = session.exec(select(Group).where(Group.name == data.name)).first()
    if existing_group:
        raise HTTPException(status.HTTP_409_CONFLICT, "Group name is already taken")

    # Retrieve tags from request
    categories = {}
    for submitted_tag in data.tags:
        tag_name = submitted_tag.strip()
        if tag_name:
            categories.setdefault(tag_name.casefold(), tag_name)

    group = Group(
        name=data.name,
        description=data.description,
        idea_title=data.idea_title,
        idea_description=data.idea_description,
        owner_user_id=_current_user.id,
        created_at=datetime.now(timezone.utc).isoformat(),
        total_spots=data.total_spots,
        accepting_joins=data.accepting_joins,
        enrolled_count=1,
    )

    try:
        session.add(group)
        session.flush()

        # Creates tags and link them to groups
        for tag_name in categories.values():
            tag = session.exec(
                select(Tag).where(Tag.name == tag_name, Tag.type == "group_category")
            ).first()
            if tag is None:
                tag = Tag(name=tag_name, type="group_category")
                session.add(tag)
                session.flush()

            session.add(GroupCategory(group_id=group.id, tag_id=tag.id))

        # Creates the owner's membership
        session.add(GroupMembership(group_id=group.id, user_id=_current_user.id))
        session.commit()
        session.refresh(group)
        return group
    except HTTPException:
        session.rollback()
        raise
    except IntegrityError as error:
        session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The group name or one of its categories conflicts with an existing record",
        ) from error