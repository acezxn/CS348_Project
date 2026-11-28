import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy.engine import URL
from sqlmodel import Session, create_engine

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

database_url = URL.create(
	drivername="mysql+pymysql",
	username=os.getenv("MYSQL_USER", "root"),
	password=os.getenv("MYSQL_PASSWORD", ""),
	host=os.getenv("MYSQL_HOST", "localhost"),
	port=int(os.getenv("MYSQL_PORT", "3306")),
	database=os.getenv("MYSQL_DATABASE", "cs348_project"),
)

engine = create_engine(
    database_url,
    pool_pre_ping=True,
	isolation_level="READ COMMITTED"
)

def get_session():
	with Session(engine) as session:
		yield session
