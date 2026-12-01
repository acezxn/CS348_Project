from sqlalchemy import Index
from sqlmodel import SQLModel, Field

class Forum(SQLModel, table=True):
    __table_args__ = (
        Index("ix_created_at", "created_at", mysql_using="btree"),
    )
    
    id: int | None = Field(default=None, primary_key=True)
    group_id: int = Field(foreign_key="group.id")
    title: str = Field(index=True, unique=True)
    description: str | None = Field(default=None)
    author_user_id: int = Field(foreign_key="user.id")
    created_at: str = Field()

class ForumComment(SQLModel, table=True):
    __table_args__ = (
        Index("ix_created_at", "created_at", mysql_using="btree"),
    )
    
    id: int | None = Field(default=None, primary_key=True)
    message: str | None = Field(default=None)
    forum_id: int = Field(foreign_key="forum.id")
    author_user_id: int = Field(foreign_key="user.id")
    created_at: str = Field()