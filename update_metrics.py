# scripts/update_scholar_metrics.py

import json
import os
import sys
from pathlib import Path
import datetime

import requests

# ---- CONFIGURATION ----
# Google Scholar author ID
AUTHOR_ID = "uMwPCy0AAAAJ"

# Location to store the JSON inside the repo
OUTPUT_PATH = Path("metrics.json")
# ------------------------


def fetch_scholar_metrics(author_id: str):
    """Fetch total citations, h-index, and i10-index for a Scholar author."""
    from scholarly import scholarly

    author = scholarly.search_author_id(author_id)
    author = scholarly.fill(author)  # populate full data

    cites = author.get("citedby", None)
    indices = author.get("hindex", None)
    i10 = author.get("i10index", None)

    metrics = {
        "citations": cites,
        "hIndex": indices,
        "i10Index": i10,
    }
    return metrics


def fetch_scholar_metrics_via_serpapi(author_id: str, api_key: str):
    """Fetch metrics through SerpAPI when a key is configured."""
    response = requests.get(
        "https://serpapi.com/search.json",
        params={
            "engine": "google_scholar_author",
            "author_id": author_id,
            "api_key": api_key,
        },
        timeout=60,
    )
    response.raise_for_status()
    data = response.json()
    if "error" in data:
        raise RuntimeError(f"SerpAPI error: {data['error']}")

    cited_by = data.get("cited_by", {})
    table = cited_by.get("table", []) if isinstance(cited_by, dict) else []

    if table:
        # SerpAPI commonly returns one summary row keyed by citations,
        # h_index, and i10_index. Older/name-based responses are supported too.
        row = table[0]
        if isinstance(row, dict):
            values = {
                "citations": row.get("citations", {}).get("all"),
                "hIndex": row.get("h_index", {}).get("all"),
                "i10Index": row.get("i10_index", {}).get("all"),
            }
            if all(value is not None for value in values.values()):
                return values

            values = {}
            for named_row in table:
                name = str(named_row.get("name", "")).lower().replace(" ", "")
                if name == "citations":
                    values["citations"] = named_row.get("citations", {}).get("all")
                elif name in ("h-index", "h_index"):
                    values["hIndex"] = (
                        named_row.get("h_index", named_row.get("h-index", {})).get("all")
                    )
                elif name in ("i10-index", "i10_index"):
                    values["i10Index"] = (
                        named_row.get("i10_index", named_row.get("i10-index", {})).get("all")
                    )
            return values

    raise RuntimeError("SerpAPI response did not contain a recognized cited_by table")


def require_metrics(metrics):
    required = ("citations", "hIndex", "i10Index")
    missing = [key for key in required if metrics.get(key) is None]
    if missing:
        raise RuntimeError(f"Could not read required Scholar metrics: {', '.join(missing)}")


def main():
    serpapi_key = os.getenv("SCHOLAR_SERPAPI_KEY")
    try:
        if serpapi_key:
            metrics = fetch_scholar_metrics_via_serpapi(AUTHOR_ID, serpapi_key)
        else:
            metrics = fetch_scholar_metrics(AUTHOR_ID)
        require_metrics(metrics)
    except Exception as exc:
        print(f"ERROR: Google Scholar metrics update failed: {exc}", file=sys.stderr)
        raise

    # Add updatedAt field in ISO format (UTC)
    metrics["updatedAt"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")

    # Ensure parent directory exists
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)

    with OUTPUT_PATH.open("w", encoding="utf-8") as f:
        json.dump(metrics, f, ensure_ascii=False, indent=2)

    print(f"Wrote metrics to {OUTPUT_PATH.resolve()}:")
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()