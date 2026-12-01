from fastapi import APIRouter, Depends, Query, status
from sqlmodel import Session, select
from sqlalchemy import or_

from api.auth.schemas.objects_data import User
from api.auth.security import get_current_user
from api.forums.access import require_group_member
from api.forums.schemas.objects_data import Forum
from db.engine import get_session

router = APIRouter(
    prefix="/list",
    tags=["List"],
    responses={404: {"description": "Not found"}},
)


@router.get("/", status_code=status.HTTP_200_OK)
def list_forums(
    session: Session = Depends(get_session),
    group_id: int = Query(..., gt=0),
    limit: int = Query(10, ge=1, le=100),
    offset: int = Query(0, ge=0),
    filter: str | None = Query(None),
    current_user: User = Depends(get_current_user),
):
    require_group_member(session, current_user, group_id)

    statement = select(Forum).where(Forum.group_id == group_id)
    if filter:
        search = f"%{filter.strip()}%"
        statement = statement.where(or_(Forum.title.ilike(search), Forum.description.ilike(search)))

    statement = statement.limit(limit).offset(offset)
    results = session.exec(statement).all()
    return [{"id": forum.id, "title": forum.title, "description": forum.description} for forum in results]