from sqlalchemy import func
from api.shared_objects_data import Tag
from fastapi import APIRouter, Depends, status
from sqlmodel import Session, select

from api.groups.schemas.objects_data import Group, GroupCategory
from db.engine import get_session

router = APIRouter(
    prefix="/trending-categories",
    tags=["Groups"],
    responses={404: {"description": "Not found"}},
)

@router.get("/", status_code=status.HTTP_200_OK)
def trending_categories(
    session: Session = Depends(get_session),
):
    # Select all tags that are group categories
    # Join with GroupCategory and Group, aggregate by tag name, sum the enrolled counts
    categories = session.exec(
        select(Tag.name, func.sum(Group.enrolled_count).label("total_enrolled"))
        .join(GroupCategory, GroupCategory.tag_id == Tag.id)
        .join(Group, Group.id == GroupCategory.group_id)
        .where(Tag.type == "group_category")
        .group_by(Tag.name)
        .order_by(func.sum(Group.enrolled_count).desc(), Tag.name)
        .limit(20)
    ).all()
    
    return [{"category": name, "total_enrolled": total} for name, total in categories]
    