from pydantic import BaseModel, Field
from typing import Literal

class CreateGroupRequest(BaseModel):
    name: str = Field(min_length=3, max_length=64)
    description: str | None = Field(default=None)
    idea_title: str = Field(min_length=3, max_length=128)
    idea_description: str = Field(min_length=3, max_length=512)
    total_spots: int = Field(gt=0)
    accepting_joins: bool = Field(default=True)
    
class ListGroupsRequest(BaseModel):
    max_results: int = Field(gt=0, default=10)
    pagination: int = Field(gt=0, default=1)
    order_by: Literal["created_at", "enrolled_count"] | None = Field(default="enrolled_count")
    order_direction: Literal["asc", "desc"] | None = Field(default="asc")
    filter_by: Literal["name", "idea_title"] | None = Field(default=None)
    filter_value: str | None = Field(default=None)