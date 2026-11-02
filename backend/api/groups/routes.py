from fastapi import APIRouter
from api.groups.endpoints import create_group, list_group

router = APIRouter(
    prefix="/groups",
    tags=["Groups"],
    responses={404: {"description": "Not found"}},
)

router.include_router(create_group.router)
router.include_router(list_group.router)