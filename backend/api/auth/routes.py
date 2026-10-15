from fastapi import APIRouter
from api.auth.endpoints import login, signup

router = APIRouter(
    prefix="/auth",
    tags=["Auth"],
    responses={404: {"description": "Not found"}},
)

router.include_router(login.router)
router.include_router(signup.router)