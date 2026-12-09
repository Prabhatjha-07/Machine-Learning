import os
import shutil
from datetime import datetime
from sqlalchemy import create_engine, text, inspect
from sqlalchemy.orm import sessionmaker, declarative_base

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
BACKUP_DIR = os.path.join(BASE_DIR, "backups")
os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(BACKUP_DIR, exist_ok=True)

DB_PATH = os.path.join(DATA_DIR, "ml_journey.db")
RAW_DB_URL = os.getenv("DATABASE_URL", "").strip()

if RAW_DB_URL:
    if RAW_DB_URL.startswith("postgres://"):
        RAW_DB_URL = RAW_DB_URL.replace("postgres://", "postgresql+psycopg://", 1)
    elif RAW_DB_URL.startswith("postgresql://") and "+psycopg" not in RAW_DB_URL:
        RAW_DB_URL = RAW_DB_URL.replace("postgresql://", "postgresql+psycopg://", 1)
    SQLALCHEMY_DATABASE_URL = RAW_DB_URL
    engine = create_engine(SQLALCHEMY_DATABASE_URL, pool_pre_ping=True)
else:
    SQLALCHEMY_DATABASE_URL = f"sqlite:///{DB_PATH}"
    engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def run_schema_migrations():
    inspector = inspect(engine)
    if "users" not in inspector.get_table_names():
        return

    user_tables = [
        "subtopic_progress",
        "study_sessions",
        "project_records",
        "coding_practice",
        "learner_settings",
    ]
    with engine.begin() as conn:
        for table in user_tables:
            if table in inspector.get_table_names():
                cols = {c["name"] for c in inspector.get_columns(table)}
                if "user_id" not in cols:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN user_id INTEGER"))
        if "learner_settings" in inspector.get_table_names():
            ls_cols = {c["name"] for c in inspector.get_columns("learner_settings")}
            if "graduation_date" not in ls_cols:
                conn.execute(text("ALTER TABLE learner_settings ADD COLUMN graduation_date VARCHAR(32) DEFAULT '2027-08-27'"))
            if "weekday_study_hours" not in ls_cols:
                conn.execute(text("ALTER TABLE learner_settings ADD COLUMN weekday_study_hours FLOAT"))
            if "weekend_study_hours" not in ls_cols:
                conn.execute(text("ALTER TABLE learner_settings ADD COLUMN weekend_study_hours FLOAT"))


def create_automatic_backup(tag: str = "auto") -> str | None:
    if RAW_DB_URL or not os.path.exists(DB_PATH):
        return None
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_file = os.path.join(BACKUP_DIR, f"ml_journey_{tag}_{timestamp}.db")
    shutil.copy2(DB_PATH, backup_file)
    backups = sorted(
        [os.path.join(BACKUP_DIR, f) for f in os.listdir(BACKUP_DIR) if f.endswith(".db")],
        key=os.path.getmtime,
    )
    for old_file in backups[:-25]:
        try:
            os.remove(old_file)
        except OSError:
            pass
    return os.path.basename(backup_file)
