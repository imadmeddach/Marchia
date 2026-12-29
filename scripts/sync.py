"""CLI runner: python scripts/sync.py --source <code|all> --pages <N>."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from src.connectors.registry import CONNECTORS  # noqa: E402
from src.workers.sync_runner import run_sync  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description="Idempotent portal sync into Neon PostgreSQL")
    parser.add_argument(
        "--source",
        default="all",
        help=f"Source code or 'all'. Available: {', '.join(sorted(CONNECTORS))}",
    )
    parser.add_argument("--pages", type=int, default=1, help="Max listing pages per portal")
    parser.add_argument("--details", action="store_true", help="Fetch detail pages for enrichment")
    parser.add_argument("--results", action="store_true", help="Also fetch award results / PVs")
    args = parser.parse_args()

    results = run_sync(
        source=args.source,
        pages=args.pages,
        fetch_details=args.details,
        include_results=args.results,
    )
    for st in results:
        print(
            f"[{st.source_code}] fetched={st.fetched} inserted={st.inserted} "
            f"updated={st.updated} dedup_linked={st.dedup_linked} "
            f"versions_added={st.versions_added} unchanged={st.unchanged}"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
