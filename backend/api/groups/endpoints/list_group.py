from fastapi import APIRouter, Depends, Query, status
from sqlmodel import Session, select

from api.groups.schemas.objects_data import Group, GroupCategory
from api.groups.schemas.requests_data import ListGroupsRequest
from api.shared_objects_data import Tag
from db.engine import get_session

router = APIRouter(
    prefix="/list",
    tags=["List"],
    responses={404: {"description": "Not found"}},
)

@router.get("/", status_code=status.HTTP_200_OK)
def list_groups(
    request: ListGroupsRequest = Depends(),
    tags: list[str] | None = Query(default=None),
    session: Session = Depends(get_session),
):
    query = select(Group)
    
    # Apply the filter rule (whether name or idea title contains a substring)
    if request.filter_by and request.filter_value:
        filter_column = getattr(Group, request.filter_by)
        query = query.where(filter_column.contains(request.filter_value))
            
    # Apply the ordering rule
    if request.order_by:
        order_column = getattr(Group, request.order_by)
        if request.order_direction == "desc":
            order_column = order_column.desc()
        query = query.order_by(order_column)
        
    # Apply the tags filter if provided
    if tags:
        query = query.join(GroupCategory, GroupCategory.group_id == Group.id)
        query = query.join(Tag, Tag.id == GroupCategory.tag_id)
        query = query.where(Tag.name.in_(tags))
        query = query.where(Tag.type == "group_category")
        query = query.distinct()

    # Apply pagination and execute the query
    groups = session.exec(query.offset((request.pagination - 1) * request.max_results).limit(request.max_results)).all()
    group_ids = [group.id for group in groups]
    
    # Retrieve categories per group
    categories_by_group = {group_id: [] for group_id in group_ids}
    if group_ids:
        category_rows = session.exec(
            select(GroupCategory.group_id, Tag.name)
            .join(Tag, Tag.id == GroupCategory.tag_id)
            .where(GroupCategory.group_id.in_(group_ids))
            .where(Tag.type == "group_category")
        ).all()
        for group_id, tag_name in category_rows:
            categories_by_group[group_id].append(tag_name)

    return [
        {**group.model_dump(), "categories": categories_by_group[group.id]}
        for group in groups
    ]

@router.get("/pages", status_code=status.HTTP_200_OK)
def list_group_pages(
    request: ListGroupsRequest = Depends(),
    tags: list[str] | None = Query(default=None),
    session: Session = Depends(get_session),
):
    query = select(Group)
    if request.filter_by and request.filter_value:
        filter_column = getattr(Group, request.filter_by)
        query = query.where(filter_column.contains(request.filter_value))

    if tags:
        query = query.join(GroupCategory, GroupCategory.group_id == Group.id)
        query = query.join(Tag, Tag.id == GroupCategory.tag_id)
        query = query.where(Tag.name.in_(tags))
        query = query.where(Tag.type == "group_category")
        query = query.distinct()

    total_groups = session.exec(query).all()
    total_groups = len(total_groups)
    total_pages = (total_groups + request.max_results - 1) // request.max_results
    return {"total_pages": total_pages}