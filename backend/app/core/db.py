from contextlib import contextmanager
from typing import Generator
from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import Connection
from app.core.config import settings
from app.tables import metadata

_engine = None


def get_engine():
    global _engine
    if _engine is None:
        db_path = settings.accountable_db
        _engine = create_engine(
            f"sqlite:///{db_path}",
            connect_args={"check_same_thread": False},
        )

        @event.listens_for(_engine, "connect")
        def _enable_fk(dbapi_conn, _record):
            cursor = dbapi_conn.cursor()
            cursor.execute("PRAGMA foreign_keys = ON")
            cursor.close()

    return _engine


def create_tables() -> None:
    engine = get_engine()
    metadata.create_all(engine)


@contextmanager
def get_connection() -> Generator[Connection, None, None]:
    engine = get_engine()
    with engine.begin() as conn:
        yield conn
