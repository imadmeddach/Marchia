"""CLI runner for Marchia DCE/Avis PDF & ZIP text/metadata extraction."""

from __future__ import annotations

import argparse
import logging
import os
import sys
from pathlib import Path

import psycopg
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from src.workers.dce_extractor import process_pending_documents  # noqa: E402


def main() -> int:
    load_dotenv()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

    parser = argparse.ArgumentParser(description="Extract text chunks and metadata from pending DCE/Avis documents.")
    parser.add_argument("--limit", type=int, default=25, help="Max pending documents to process per run")
    args = parser.parse_args()

    db_url = os.getenv("DATABASE_URL", "").strip()
    if not db_url:
        print("ERROR: DATABASE_URL is not configured.", file=sys.stderr)
        return 1

    with psycopg.connect(db_url) as conn:
        stats = process_pending_documents(conn, limit=max(1, args.limit))

    print(
        f"DCE extraction complete: processed={stats['processed']}, "
        f"chunks={stats['chunks_written']}, metadata_updated={stats['metadata_updated']}, "
        f"skipped_empty={stats['skipped_empty']}, errors={stats['errors']}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
