from sqlmodel import SQLModel, Field
from sqlalchemy import Index

class TaskStatus(SQLModel, table=True):
    __table_args__ = (
        Index("ix_group_name", "group_id", "name", unique=True),
    )
    
    id: int | None = Field(default=None, primary_key=True)
    group_id: int = Field(foreign_key="group.id")
    name: str
    color: str = Field(default="")

class Requirement(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    src_task_id: int = Field(foreign_key="task.id")
    dst_task_id: int = Field(foreign_key="task.id")
    
class Assignment(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    task_id: int = Field(foreign_key="task.id")
    user_id: int = Field(foreign_key="user.id")
    
class Task(SQLModel, table=True):
    __table_args__ = (
        Index("ix_group_title", "group_id", "title", unique=True),
        Index("ix_task_group_started_at", "group_id", "started_at"),
    )
    
    id: int | None = Field(default=None, primary_key=True)
    group_id: int = Field(foreign_key="group.id")
    title: str = Field(default="")
    description: str = Field(default="")
    started_at: str = Field(default="")
    due_at: str = Field(default="")
    status_id: int | None = Field(default=None, foreign_key="taskstatus.id")
