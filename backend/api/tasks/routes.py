from api.tasks.endpoints import create_task, update_task, delete_task, list_tasks
from api.tasks.endpoints import create_status, delete_status, list_status, update_status

from fastapi import APIRouter

router = APIRouter(
    prefix="/tasks",
    tags=["Tasks"],
    responses={404: {"description": "Not found"}},
)

router.include_router(create_task.router)
router.include_router(update_task.router)
router.include_router(delete_task.router)
router.include_router(list_tasks.router)
router.include_router(create_status.router)
router.include_router(delete_status.router)
router.include_router(list_status.router)
router.include_router(update_status.router)
# router.include_router(create_group.router)
# router.include_router(list_group.router)
# router.include_router(search_group_category.router)
# router.include_router(trending_categories.router)
# router.include_router(group_detail.router)
# router.include_router(update_group.router)
# router.include_router(delete_group.router)
# router.include_router(send_join_request.router)
# router.include_router(list_join_requests.router)
# router.include_router(close_join_request.router)