"""CLI runner for Marchia Telegram alert matching and dispatch."""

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

from src.workers.alerts_dispatcher import dispatch_telegram_alerts  # noqa: E402


def main() -> int:
    load_dotenv()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

    parser = argparse.ArgumentParser(description="Dispatch Marchia customizable Telegram alerts.")
    parser.add_argument("--hours", type=int, default=48, help="Lookback window in hours for new tenders & rectificatifs")
    parser.add_argument("--limit-per-user", type=int, default=10, help="Max Telegram alert cards per user per run")
    parser.add_argument("--dry-run", action="store_true", help="Match rules without sending Telegram messages or logging")
    args = parser.parse_args()

    bot_token = os.getenv("TELEGRAM_BOT_TOKEN", "").strip()
    if not bot_token and not args.dry_run:
        print("TELEGRAM_BOT_TOKEN is not set — skipping Telegram alert dispatch.")
        return 0

    db_url = os.getenv("DATABASE_URL", "").strip()
    if not db_url:
        print("ERROR: DATABASE_URL is not configured.", file=sys.stderr)
        return 1

    web_app_url = os.getenv("WEB_APP_URL", "https://marchia-web.aiberg-startup.workers.dev").strip()

    with psycopg.connect(db_url) as conn:
        stats = dispatch_telegram_alerts(
            conn,
            bot_token=bot_token or "dry-run-token",
            web_app_url=web_app_url,
            hours=max(1, args.hours),
            limit_per_user=max(1, args.limit_per_user),
            dry_run=args.dry_run,
        )

    print(
        f"Alert dispatch complete: rules={stats.rules_evaluated}, matched={stats.matched_events}, "
        f"sent={stats.telegram_sent}, capped={stats.telegram_capped}, "
        f"failed={stats.telegram_failed}, already_sent={stats.skipped_already_sent}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
