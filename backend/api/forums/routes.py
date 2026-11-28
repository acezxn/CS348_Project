from fastapi import APIRouter
from api.forums.endpoints import list_forums, get_forum, get_forum_comments, create_forum, create_forum_comment, delete_forum, delete_forum_comment, update_forum_comment, update_forum

router = APIRouter(
    prefix="/forums",
    tags=["Forums"],
    responses={404: {"description": "Not found"}},
)

router.include_router(list_forums.router)
router.include_router(get_forum.router)
router.include_router(get_forum_comments.router)
router.include_router(create_forum.router)
router.include_router(update_forum.router)
router.include_router(create_forum_comment.router)
router.include_router(delete_forum.router)
router.include_router(delete_forum_comment.router)
router.include_router(update_forum_comment.router)