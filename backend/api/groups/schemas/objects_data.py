from sqlmodel import SQLModel, Field

class Group(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    name: str = Field(index=True, unique=True)
    description: str | None = Field(default=None)
    idea_title: str = Field()
    idea_description: str = Field()
    created_at: str = Field()
    enrolled_count: int = Field(default=0)
    total_spots: int = Field()
    accepting_joins: bool = Field(default=True)
