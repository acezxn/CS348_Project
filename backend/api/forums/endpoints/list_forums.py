from fastapi import APIRouter, Depends, Query, status
from sqlmodel import Session, select
from sqlalchemy import or_

from api.forums.schemas.objects_data import Forum
from api.shared_objects_data import Tag
from db.engine import get_session

router = APIRouter(
    prefix="/list",
    tags=["List"],
    responses={404: {"description": "Not found"}},
)

@router.get("/", status_code=status.HTTP_200_OK)
def list_forums(
    session: Session = Depends(get_session),
    limit: int = Query(10, ge=1),
    offset: int = Query(0, ge=0),
    filter: str = Query(None)
):
    statement = select(Forum).limit(limit).offset(offset)
    
    if filter:
        statement = statement.where(
            or_(
                Forum.title.__contains__(filter),
                Forum.description.__contains__(filter)
            )
        )
    results = session.exec(statement).all()
    return [{"id": forum.id, "title": forum.title, "description": forum.description} for forum in results]