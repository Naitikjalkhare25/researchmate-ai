"""
Data Ingestion Pipeline — Stage 1
Fetches academic paper metadata from arXiv and OpenAlex,
validates records, and saves a raw dataset CSV.

Run: python pipelines/ingest.py --query "machine learning" --max 100
"""
import argparse
import asyncio
import json
import csv
import os
import sys
import re
import time
from datetime import datetime
from typing import List, Dict, Any

import httpx

RAW_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "dataset", "raw")
os.makedirs(RAW_DIR, exist_ok=True)

import xml.etree.ElementTree as ET


def clean_text(text: str) -> str:
    if not text:
        return ""
    text = re.sub(r'\s+', ' ', text)
    return text.strip()[:2000]


def fetch_arxiv(query: str, max_results: int = 50) -> List[Dict]:
    """Fetch papers from arXiv API."""
    url = "https://export.arxiv.org/api/query"
    params = f"search_query=all:{query}&start=0&max_results={max_results}&sortBy=relevance"
    papers = []
    try:
        resp = httpx.get(f"{url}?{params}", timeout=20, headers={"User-Agent": "ResearchMate-AI/1.0"})
        resp.raise_for_status()
        root = ET.fromstring(resp.text)
        ns = {"atom": "http://www.w3.org/2005/Atom"}
        for entry in root.findall("atom:entry", ns):
            arxiv_id = entry.find("atom:id", ns).text.split("/abs/")[-1]
            title = clean_text(entry.find("atom:title", ns).text or "")
            abstract = clean_text(entry.find("atom:summary", ns).text or "")
            authors = [a.find("atom:name", ns).text for a in entry.findall("atom:author", ns)]
            published = entry.find("atom:published", ns).text or ""
            year = int(published[:4]) if published else None

            if not title or len(abstract) < 20:
                continue

            papers.append({
                "paper_id": f"arxiv-{arxiv_id}",
                "source": "arxiv",
                "title": title,
                "abstract": abstract,
                "authors": "|".join(authors[:5]),
                "year": year,
                "doi": None,
                "url": f"https://arxiv.org/abs/{arxiv_id}",
                "citation_count": 0,
                "fetched_at": datetime.utcnow().isoformat(),
            })
    except Exception as e:
        print(f"[arXiv] Error: {e}")
    return papers


def fetch_openalex(query: str, max_results: int = 50) -> List[Dict]:
    """Fetch papers from OpenAlex API."""
    url = "https://api.openalex.org/works"
    params = {
        "search": query,
        "per_page": min(max_results, 50),
        "select": "id,title,abstract_inverted_index,authorships,publication_year,doi,cited_by_count",
    }
    papers = []
    try:
        resp = httpx.get(url, params=params, timeout=20,
                         headers={"User-Agent": "ResearchMate-AI/1.0 (mailto:research@example.com)"})
        resp.raise_for_status()
        for work in resp.json().get("results", []):
            # Reconstruct abstract from inverted index
            inv = work.get("abstract_inverted_index") or {}
            abstract = ""
            if inv:
                pairs = []
                for word, positions in inv.items():
                    for pos in positions:
                        pairs.append((pos, word))
                pairs.sort()
                abstract = clean_text(" ".join(w for _, w in pairs))

            title = clean_text(work.get("title") or work.get("display_name") or "")
            if not title or len(abstract) < 20:
                continue

            openalex_id = (work.get("id") or "").split("/")[-1]
            authors = [a.get("author", {}).get("display_name", "") for a in work.get("authorships", [])[:5]]
            doi = (work.get("doi") or "").replace("https://doi.org/", "")

            papers.append({
                "paper_id": f"openalex-{openalex_id}",
                "source": "openalex",
                "title": title,
                "abstract": abstract,
                "authors": "|".join(a for a in authors if a),
                "year": work.get("publication_year"),
                "doi": doi or None,
                "url": f"https://openalex.org/{openalex_id}",
                "citation_count": work.get("cited_by_count", 0),
                "fetched_at": datetime.utcnow().isoformat(),
            })
    except Exception as e:
        print(f"[OpenAlex] Error: {e}")
    return papers


def validate_records(papers: List[Dict]) -> List[Dict]:
    """Remove records missing required fields."""
    valid = []
    for p in papers:
        if not p.get("title") or not p.get("abstract"):
            continue
        if len(p["title"]) < 5 or len(p["abstract"]) < 20:
            continue
        valid.append(p)
    return valid


def deduplicate(papers: List[Dict]) -> List[Dict]:
    """Remove duplicates by DOI and normalized title."""
    seen = {}
    for p in papers:
        key = p["doi"] if p.get("doi") else f"title:{p['title'].lower()[:60]}"
        if key not in seen:
            seen[key] = p
    return list(seen.values())


def save_csv(papers: List[Dict], filename: str):
    if not papers:
        print("No papers to save.")
        return
    filepath = os.path.join(RAW_DIR, filename)
    fieldnames = ["paper_id", "source", "title", "abstract", "authors", "year", "doi", "url", "citation_count", "fetched_at"]
    with open(filepath, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(papers)
    print(f"Saved {len(papers)} papers to {filepath}")


def run_ingestion(query: str, max_results: int):
    print(f"\n=== Data Ingestion Pipeline ===")
    print(f"Query: '{query}' | Max per source: {max_results}")

    arxiv = fetch_arxiv(query, max_results)
    print(f"arXiv: {len(arxiv)} papers")
    time.sleep(1)

    openalex = fetch_openalex(query, max_results)
    print(f"OpenAlex: {len(openalex)} papers")

    combined = arxiv + openalex
    validated = validate_records(combined)
    deduped = deduplicate(validated)

    print(f"After validation & dedup: {len(deduped)} papers")

    timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
    filename = f"papers_raw_{timestamp}.csv"
    save_csv(deduped, filename)

    # Also save a metadata JSON
    meta = {
        "query": query,
        "timestamp": timestamp,
        "arxiv_count": len(arxiv),
        "openalex_count": len(openalex),
        "total_after_dedup": len(deduped),
        "filename": filename,
    }
    with open(os.path.join(RAW_DIR, f"meta_{timestamp}.json"), "w") as f:
        json.dump(meta, f, indent=2)

    print(f"\nIngestion complete. {len(deduped)} papers saved.")
    return filename


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Ingest academic papers from arXiv and OpenAlex")
    parser.add_argument("--query", default="machine learning", help="Search query")
    parser.add_argument("--max", type=int, default=50, help="Max results per source")
    args = parser.parse_args()
    run_ingestion(args.query, args.max)
