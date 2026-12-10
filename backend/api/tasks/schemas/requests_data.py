from pydantic import BaseModel, Field
from typing import Literal

class CreateTaskRequest(BaseModel):
    group_id: int = Field()
    title: str = Field()
    description: str = Field()
    started_at: str = Field()
    due_at: str = Field()
    status: str | None = Field(default=None)
    prerequisite_task_ids: list[int] = Field(default_factory=list)
    
class DeleteTaskRequest(BaseModel):
    task_id: int = Field()

class ListTaskRequest(BaseModel):
    group_id: int = Field()
    max_results: int = Field(gt=0, le=100, default=10)
    pagination: int = Field(gt=0, default=1)
    order_by: Literal["started_at", "due_at"] | None = Field(default="started_at")
    order_direction: Literal["asc", "desc"] | None = Field(default="asc")
    filter_by: Literal["title", "description"] | None = Field(default=None)
    filter_value: str | None = Field(default=None)
    
class UpdateTaskRequest(BaseModel):
    task_id: int = Field()
    title: str = Field()
    description: str = Field()
    started_at: str = Field()
    due_at: str = Field()
    status: str = Field(default="")
    prerequisite_task_ids: list[int] = Field(default_factory=list)
    
class CreateStatusRequest(BaseModel):
    group_id: int = Field()
    name: str = Field()
    color: str = Field(default="")
    
class UpdateStatusRequest(BaseModel):
    status_id: int = Field()
    name: str = Field()
    color: str = Field(default="")
    
class DeleteStatusRequest(BaseModel):
    status_id: int = Field()
    
class ListStatusRequest(BaseModel):
    group_id: int = Field()