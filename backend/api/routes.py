from fastapi import APIRouter
from api.auth import routes as auth
from api.forums import routes as forums
from api.groups import routes as groups
from api.tasks import routes as tasks


router = APIRouter(
    prefix="/api",
    tags=["API"],
    responses={404: {"description": "Not found"}},
)

router.include_router(auth.router)
router.include_router(forums.router)
router.include_router(groups.router)
router.include_router(tasks.router)