from fastapi import APIRouter
from api.auth import routes as auth


router = APIRouter(
    prefix="/api",
    tags=["API"],
    responses={404: {"description": "Not found"}},
)

router.include_router(auth.router)