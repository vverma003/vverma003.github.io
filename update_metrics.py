# scripts/update_scholar_metrics.py

import datetime
import json
import re
import sys
import time
from pathlib import Path

import requests
from bs4 import BeautifulSoup

AUTHOR_ID = "uMwPCy0AAAAJ"
OUTPUT_PATH = Path("metrics.json")


def fetch_scholar_profile(author_id):
    url = f"https://scholar.google.com/citations?user={author_id}&hl=en"
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/124.0 Safari/537.36"
        )
    }
    response = requests.get(url, headers=headers, timeout=60)
    response.raise_for_status()

    soup = BeautifulSoup(response.text, "html.parser")
    values = [
        int(re.sub(r"[^\d]", "", node.get_text(" ", strip=True)))
        for node in soup.select("td.gsc_rsb_std")
        if re.search(r"\d", node.get_text(" ", strip=True))
    ]
    if len(values) < 6:
        raise RuntimeError("Google Scholar profile response did not contain metrics")

    # Google displays All and Since columns. The All values are first.
    return {
        "citations": values[0],
        "hIndex": values[2],
        "i10Index": values[4],
    }


def fetch_scholarly(author_id):
    from scholarly import scholarly

    author = scholarly.search_author_id(author_id)
    author = scholarly.fill(author)
    metrics = {
        "citations": author.get("citedby"),
        "hIndex": author.get("hindex"),
        "i10Index": author.get("i10index"),
    }
    require_metrics(metrics)
    return metrics


def require_metrics(metrics):
    required = ("citations", "hIndex", "i10Index")
    missing = [key for key in required if metrics.get(key) is None]
    if missing:
        raise RuntimeError(f"Could not read required Scholar metrics: {', '.join(missing)}")


def main():
    methods = (
        ("direct profile", lambda: fetch_scholar_profile(AUTHOR_ID)),
        ("scholarly", lambda: fetch_scholarly(AUTHOR_ID)),
    )

    for name, method in methods:
        try:
            metrics = method()
            require_metrics(metrics)
            metrics["updatedAt"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
            OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
            with OUTPUT_PATH.open("w", encoding="utf-8") as f:
                json.dump(metrics, f, ensure_ascii=False, indent=2)
            print(f"Wrote metrics using {name}:")
            print(json.dumps(metrics, indent=2))
            return 0
        except Exception as exc:
            print(f"WARNING: {name} metrics update failed: {exc}", file=sys.stderr)
            time.sleep(2)

    print(
        "WARNING: Google Scholar blocked or unavailable; existing metrics.json was preserved.",
        file=sys.stderr,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
