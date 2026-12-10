"""
Data Preprocessing Pipeline — Stage 2
Reads raw CSV, cleans and normalizes text, adds category labels,
and saves a processed dataset ready for embedding.

Run: python pipelines/preprocess.py --input dataset/raw/papers_raw_<ts>.csv
"""
import argparse
import csv
import os
import re
import json
from datetime import datetime
from typing import List, Dict

RAW_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "dataset", "raw")
PROCESSED_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "dataset", "processed")
os.makedirs(PROCESSED_DIR, exist_ok=True)

CATEGORY_RULES = [
    (["mlops", "model deployment", "model serving", "pipeline", "continuous integration", "ci/cd"], "MLOps"),
    (["deep learning", "neural network", "cnn", "rnn", "lstm", "transformer", "bert", "gpt", "attention"], "Deep Learning"),
    (["machine learning", "classification", "regression", "random forest", "svm", "gradient boosting", "xgboost"], "Machine Learning"),
    (["reinforcement learning", "reward", "policy", "agent", "q-learning", "markov"], "Artificial Intelligence"),
    (["artificial intelligence", "knowledge graph", "reasoning", "planning", "expert system"], "Artificial Intelligence"),
    (["security", "attack", "malware", "cryptograph", "vulnerability", "intrusion detection", "privacy"], "Cybersecurity"),
    (["cloud", "kubernetes", "docker", "microservice", "serverless", "distributed computing", "edge computing"], "Cloud Computing"),
    (["data science", "analytics", "data mining", "visualization", "statistics", "exploratory"], "Data Science"),
    (["software engineering", "code generation", "testing", "refactoring", "devops", "agile"], "Software Engineering"),
]


def normalize_text(text: str) -> str:
    """Lowercase, collapse whitespace, remove non-ASCII characters."""
    if not text:
        return ""
    text = text.lower()
    text = re.sub(r'[^\x00-\x7F]+', ' ', text)
    text = re.sub(r'\s+', ' ', text)
    return text.strip()


def assign_category(title: str, abstract: str) -> str:
    text = f"{title} {abstract}".lower()
    for keywords, category in CATEGORY_RULES:
        if any(kw in text for kw in keywords):
            return category
    return "Other"


def extract_keywords_simple(text: str, top_n: int = 8) -> str:
    """Simple frequency-based keyword extraction."""
    stop_words = {"the", "a", "an", "and", "or", "in", "on", "of", "to", "for", "with", "by", "is", "are", "was", "were", "this", "that"}
    words = re.findall(r'\b[a-z][a-z\-]{2,}\b', text.lower())
    words = [w for w in words if w not in stop_words]
    from collections import Counter
    counter = Counter(words)
    return "|".join(w for w, _ in counter.most_common(top_n))


def process_papers(raw_papers: List[Dict]) -> List[Dict]:
    processed = []
    for p in raw_papers:
        title_norm = normalize_text(p.get("title", ""))
        abstract_norm = normalize_text(p.get("abstract", ""))

        if not title_norm or not abstract_norm:
            continue

        category = assign_category(title_norm, abstract_norm)
        keywords = extract_keywords_simple(f"{title_norm} {abstract_norm}")

        # Normalize year
        year = p.get("year")
        try:
            year = int(year) if year else None
        except (ValueError, TypeError):
            year = None

        processed.append({
            "paper_id": p.get("paper_id", ""),
            "source": p.get("source", ""),
            "title": p.get("title", "").strip(),
            "title_normalized": title_norm,
            "abstract": p.get("abstract", "").strip(),
            "abstract_normalized": abstract_norm,
            "authors": p.get("authors", ""),
            "year": year,
            "doi": p.get("doi", ""),
            "url": p.get("url", ""),
            "citation_count": int(p.get("citation_count") or 0),
            "category": category,
            "keywords": keywords,
            "processed_at": datetime.utcnow().isoformat(),
        })
    return processed


def run_preprocessing(input_file: str):
    print(f"\n=== Preprocessing Pipeline ===")
    print(f"Input: {input_file}")

    with open(input_file, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        raw = list(reader)

    print(f"Loaded {len(raw)} raw records")
    processed = process_papers(raw)
    print(f"Processed: {len(processed)} valid records")

    # Category distribution
    from collections import Counter
    cats = Counter(p["category"] for p in processed)
    print("Category distribution:", dict(cats))

    timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
    out_filename = f"papers_processed_{timestamp}.csv"
    out_path = os.path.join(PROCESSED_DIR, out_filename)

    fieldnames = ["paper_id", "source", "title", "title_normalized", "abstract",
                  "abstract_normalized", "authors", "year", "doi", "url",
                  "citation_count", "category", "keywords", "processed_at"]

    with open(out_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(processed)

    print(f"Saved to {out_path}")

    # Save preprocessing metadata
    meta = {
        "input_file": os.path.basename(input_file),
        "output_file": out_filename,
        "input_count": len(raw),
        "output_count": len(processed),
        "categories": dict(cats),
        "timestamp": timestamp,
    }
    with open(os.path.join(PROCESSED_DIR, f"meta_{timestamp}.json"), "w") as f:
        json.dump(meta, f, indent=2)

    return out_path


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, help="Path to raw CSV file")
    args = parser.parse_args()
    run_preprocessing(args.input)
