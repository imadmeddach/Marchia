"""Apply Marchia PostgreSQL schema to Neon using DATABASE_URL from .env."""

from pathlib import Path
import os
import psycopg
from dotenv import load_dotenv


def apply_schema() -> list[str]:
    """Execute schema.sql against Neon and return created public table names."""
    load_dotenv()
    dsn = os.environ.get("DATABASE_URL")
    if not dsn:
        raise RuntimeError("DATABASE_URL is not set in environment or .env")

    schema_path = Path(__file__).with_name("schema.sql")
    sql = schema_path.read_text(encoding="utf-8")

    with psycopg.connect(dsn, autocommit=True) as conn:
        with conn.cursor() as cur:
            cur.execute(sql)
            cur.execute(
                """
                SELECT tablename
                FROM pg_tables
                WHERE schemaname = 'public'
                ORDER BY tablename
                """
            )
            return [row[0] for row in cur.fetchall()]


if __name__ == "__main__":
    tables = apply_schema()
    print(f"Schema applied. Public tables ({len(tables)}):", ", ".join(tables))
