from datetime import datetime, timezone

from api.shared_objects_data import Tag
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from api.auth.security import get_current_user
from api.auth.schemas.objects_data import User
from api.groups.schemas.objects_data import Group, GroupCategory, GroupMembership
from api.groups.schemas.requests_data import CreateGroupRequest, CategorySearchRequest
from db.engine import get_session

router = APIRouter(
    prefix="/search",
    tags=["Search"],
    responses={404: {"description": "Not found"}},
)

@router.post("/", status_code=status.HTTP_200_OK)
def search_group_category(
    data: CategorySearchRequest,
    session: Session = Depends(get_session),
):
    categories = session.exec(
        select(Tag)
        .where(Tag.type == "group_category")
        .where(Tag.name.contains(data.keyword))
    ).all()
    
    return [category.name for category in categories]