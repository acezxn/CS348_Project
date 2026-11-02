from datetime import datetime, timezone

from fastapi import APIRouter, Depends, status
from sqlmodel import Session, select

from api.groups.schemas.objects_data import Group
from api.groups.schemas.requests_data import ListGroupsRequest
from db.engine import get_session

router = APIRouter(
    prefix="/list",
    tags=["List"],
    responses={404: {"description": "Not found"}},
)

@router.get("/", status_code=status.HTTP_200_OK)
def list_groups(
    request: ListGroupsRequest = Depends(),
    session: Session = Depends(get_session),
):
    query = select(Group)
    
    if request.filter_by and request.filter_value:
        filter_column = getattr(Group, request.filter_by)
        query = query.where(filter_column.contains(request.filter_value))
            
    if request.order_by:
        order_column = getattr(Group, request.order_by)
        if request.order_direction == "desc":
            order_column = order_column.desc()
        query = query.order_by(order_column)
    groups = session.exec(query.offset((request.pagination - 1) * request.max_results).limit(request.max_results)).all()
    return groups

@router.get("/pages", status_code=status.HTTP_200_OK)
def list_group_pages(
    request: ListGroupsRequest = Depends(),
    session: Session = Depends(get_session),
):
    query = select(Group)
    if request.filter_by and request.filter_value:
        filter_column = getattr(Group, request.filter_by)
        query = query.where(filter_column.contains(request.filter_value))

    total_groups = session.exec(query).all()
    total_groups = len(total_groups)
    total_pages = (total_groups + request.max_results - 1) // request.max_results
    return {"total_pages": total_pages}