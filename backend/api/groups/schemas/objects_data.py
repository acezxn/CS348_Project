from sqlalchemy import UniqueConstraint, Index
from sqlmodel import SQLModel, Field

class Group(SQLModel, table=True):
    __table_args__ = (
        Index("ix_created_at", "created_at", mysql_using="btree"),
        Index("ix_enrolled_count", "enrolled_count", mysql_using="btree"),
        Index("ix_total_spots", "total_spots", mysql_using="btree"),
    )
    
    id: int | None = Field(default=None, primary_key=True)
    name: str = Field(index=True, unique=True)
    description: str | None = Field(default=None)
    idea_title: str = Field()
    idea_description: str = Field()
    owner_user_id: int = Field(foreign_key="user.id")
    created_at: str = Field()
    enrolled_count: int = Field(default=0)
    total_spots: int = Field()
    accepting_joins: bool = Field(default=True)

class JoinRequests(SQLModel, table=True):
    __table_args__ = (
        Index(
            "ix_group_user",
            "group_id",
            "user_id",
            unique=True
        ),
    )
    id: int | None = Field(default=None, primary_key=True)
    group_id: int = Field(foreign_key="group.id")
    user_id: int = Field(foreign_key="user.id")

class GroupMembership(SQLModel, table=True):
    __table_args__ = (
        Index(
            "ix_group_user",
            "group_id",
            "user_id",
            unique=True
        ),
    )

    id: int | None = Field(default=None, primary_key=True)
    group_id: int = Field(foreign_key="group.id")
    user_id: int = Field(foreign_key="user.id")
    
class GroupCategory(SQLModel, table=True):
    __table_args__ = (UniqueConstraint("group_id", "tag_id"),)
    
    id: int | None = Field(default=None, primary_key=True)
    group_id: int = Field(foreign_key="group.id")
    tag_id: int = Field(foreign_key="tag.id")