"""
Offline Evaluation Pipeline — Stage 3
Evaluates the recommendation engine on a small labeled test set.
Computes Precision@K, Recall@K, and MRR.
Logs results to MLflow.

Run: python pipelines/evaluate.py
"""
import os
import sys
import csv
import json

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.services.recommender import recommend
from mlflow_tracking.experiments import log_evaluation_run

# Small hand-labeled evaluation dataset
# Format: objective, expected_paper_ids (comma-separated partial IDs or keywords)
EVAL_SET = [
    {
        "objective": "deep learning for image classification using convolutional neural networks",
        "relevant_keywords": ["cnn", "convolutional", "image classification", "deep learning", "resnet"],
    },
    {
        "objective": "natural language processing with transformer models and attention mechanism",
        "relevant_keywords": ["transformer", "attention", "bert", "nlp", "language model"],
    },
    {
        "objective": "federated learning for privacy preserving machine learning",
        "relevant_keywords": ["federated", "privacy", "distributed", "decentralized"],
    },
    {
        "objective": "object detection using YOLO and real-time video processing",
        "relevant_keywords": ["yolo", "object detection", "real-time", "bounding box"],
    },
    {
        "objective": "reinforcement learning for robotics and autonomous agents",
        "relevant_keywords": ["reinforcement", "robot", "autonomous", "reward", "policy"],
    },
]


def precision_at_k(recommended: list, relevant_keywords: list, k: int) -> float:
    top_k = recommended[:k]
    hits = 0
    for rec in top_k:
        text = f"{rec.get('title', '')} {rec.get('abstract', '')}".lower()
        if any(kw in text for kw in relevant_keywords):
            hits += 1
    return hits / k if k > 0 else 0.0


def recall_at_k(recommended: list, relevant_keywords: list, k: int) -> float:
    top_k = recommended[:k]
    total_relevant = sum(
        1 for rec in recommended
        if any(kw in f"{rec.get('title', '')} {rec.get('abstract', '')}".lower() for kw in relevant_keywords)
    )
    if total_relevant == 0:
        return 0.0
    hits = sum(
        1 for rec in top_k
        if any(kw in f"{rec.get('title', '')} {rec.get('abstract', '')}".lower() for kw in relevant_keywords)
    )
    return hits / total_relevant


def mrr(recommended: list, relevant_keywords: list) -> float:
    for i, rec in enumerate(recommended, 1):
        text = f"{rec.get('title', '')} {rec.get('abstract', '')}".lower()
        if any(kw in text for kw in relevant_keywords):
            return 1.0 / i
    return 0.0


def load_processed_papers(limit: int = 200) -> list:
    """Load papers from the most recent processed dataset."""
    processed_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "dataset", "processed")
    csv_files = sorted([f for f in os.listdir(processed_dir) if f.endswith(".csv")])
    if not csv_files:
        print("No processed dataset found. Run ingest.py and preprocess.py first.")
        return []

    latest = os.path.join(processed_dir, csv_files[-1])
    papers = []
    with open(latest, "r", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            papers.append({
                "paperId": row["paper_id"],
                "title": row["title"],
                "abstract": row["abstract"],
                "authors": row["authors"].split("|") if row.get("authors") else [],
                "publicationYear": int(row["year"]) if row.get("year") else None,
                "source": row.get("source", ""),
                "category": row.get("category", ""),
                "keywords": row.get("keywords", "").split("|"),
                "citationCount": int(row.get("citation_count") or 0),
            })
    return papers[:limit]


def run_evaluation():
    print("\n=== Offline Evaluation Pipeline ===")
    papers = load_processed_papers()
    if not papers:
        print("No papers loaded. Exiting.")
        return

    print(f"Loaded {len(papers)} papers for evaluation.")

    all_p5, all_r10, all_mrr = [], [], []

    for item in EVAL_SET:
        objective = item["objective"]
        keywords = item["relevant_keywords"]
        recs = recommend(objective, papers, top_k=15)

        p5 = precision_at_k(recs, keywords, 5)
        r10 = recall_at_k(recs, keywords, 10)
        m = mrr(recs, keywords)

        all_p5.append(p5)
        all_r10.append(r10)
        all_mrr.append(m)
        print(f"  Objective: {objective[:60]}...")
        print(f"    P@5={p5:.3f}  R@10={r10:.3f}  MRR={m:.3f}")

    avg_p5 = sum(all_p5) / len(all_p5)
    avg_r10 = sum(all_r10) / len(all_r10)
    avg_mrr = sum(all_mrr) / len(all_mrr)

    print(f"\nAverage — P@5: {avg_p5:.3f} | R@10: {avg_r10:.3f} | MRR: {avg_mrr:.3f}")

    log_evaluation_run(
        dataset_version="latest",
        num_queries=len(EVAL_SET),
        precision_at_5=avg_p5,
        recall_at_10=avg_r10,
        mrr=avg_mrr,
        weights={"semantic": 0.7, "keyword": 0.2, "recency": 0.1},
    )
    print("Results logged to MLflow.")


if __name__ == "__main__":
    run_evaluation()
