from fastapi import APIRouter
from api.groups.endpoints import create_group, group_detail, list_group, search_group_category, send_join_request, delete_group, update_group

router = APIRouter(
    prefix="/groups",
    tags=["Groups"],
    responses={404: {"description": "Not found"}},
)

router.include_router(create_group.router)
router.include_router(list_group.router)
router.include_router(search_group_category.router)
router.include_router(group_detail.router)
router.include_router(update_group.router)
router.include_router(delete_group.router)
router.include_router(send_join_request.router)