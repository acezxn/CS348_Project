from fastapi import APIRouter
from api.auth import routes as auth
from api.groups import routes as groups


router = APIRouter(
    prefix="/api",
    tags=["API"],
    responses={404: {"description": "Not found"}},
)

router.include_router(auth.router)
router.include_router(groups.router)