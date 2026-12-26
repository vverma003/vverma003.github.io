import datetime
import json
import os
import sys
import time
from pathlib import Path

import requests
from scholarly import scholarly

# ---- CONFIGURATION ----
# Google Scholar author ID
AUTHOR_ID = "uMwPCy0AAAAJ"

# Location to store the JSON inside the repo
OUTPUT_PATH = Path("metrics.json")

# Retry settings for direct Scholar scraping
MAX_RETRIES = 3
RETRY_DELAY_SECONDS = 15
# ------------------------


def is_valid_metrics(metrics: dict) -> bool:
    """Return True only when all required metrics are non-negative integers."""
    keys = ("citations", "hIndex", "i10Index")
    return all(isinstance(metrics.get(k), int) and metrics[k] >= 0 for k in keys)


def fetch_via_serpapi(author_id: str, api_key: str) -> dict:
    """Fetch Google Scholar metrics via SerpApi (reliable, avoids CAPTCHAs)."""
    resp = requests.get(
        "https://serpapi.com/search.json",
        params={
            "engine": "google_scholar_author",
            "author_id": author_id,
            "api_key": api_key,
        },
        timeout=30,
    )
    resp.raise_for_status()
    data = resp.json()

    table = data.get("cited_by", {}).get("table", [])
    extracted = {}
    for row in table:
        if "citations" in row:
            extracted["citations"] = row["citations"].get("all")
        elif "h_index" in row:
            extracted["hIndex"] = row["h_index"].get("all")
        elif "i10_index" in row:
            extracted["i10Index"] = row["i10_index"].get("all")

    return extracted


def fetch_via_scholarly(author_id: str) -> dict:
    """Fetch only basics & indices to minimize requests and rate-limit risk."""
    author = scholarly.search_author_id(author_id)
    author = scholarly.fill(author, sections=["basics", "indices"])

    return {
        "citations": author.get("citedby"),
        "hIndex": author.get("hindex"),
        "i10Index": author.get("i10index"),
    }


def fetch_scholar_metrics(author_id: str) -> dict:
    """Try SerpApi if configured, otherwise retry direct scholarly scraping."""
    serpapi_key = os.environ.get("SERPAPI_KEY", "").strip()
    if serpapi_key:
        try:
            metrics = fetch_via_serpapi(author_id, serpapi_key)
            if is_valid_metrics(metrics):
                print("Fetched metrics via SerpApi.")
                return metrics
            print(f"SerpApi returned incomplete metrics: {metrics}")
        except Exception as exc:
            print(f"SerpApi fetch failed: {exc}; falling back to scholarly.")

    last_error = None
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            print(f"Attempt {attempt}/{MAX_RETRIES}: fetching via scholarly...")
            metrics = fetch_via_scholarly(author_id)
            if is_valid_metrics(metrics):
                return metrics
            last_error = ValueError(f"Incomplete metrics returned: {metrics}")
        except Exception as exc:
            last_error = exc

        print(f"Attempt {attempt} failed: {last_error}")
        if attempt < MAX_RETRIES:
            wait = RETRY_DELAY_SECONDS * attempt
            print(f"Retrying in {wait}s...")
            time.sleep(wait)

    raise RuntimeError(f"All attempts to fetch Scholar metrics failed: {last_error}")


def main():
    try:
        metrics = fetch_scholar_metrics(AUTHOR_ID)
    except Exception as exc:
        print(f"WARNING: {exc}", file=sys.stderr)
        print("Keeping existing metrics.json unchanged.", file=sys.stderr)
        sys.exit(0 if OUTPUT_PATH.exists() else 1)

    metrics["updatedAt"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT_PATH.open("w", encoding="utf-8") as f:
        json.dump(metrics, f, ensure_ascii=False, indent=2)
        f.write("\n")

    print(f"Wrote metrics to {OUTPUT_PATH.resolve()}:")
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
