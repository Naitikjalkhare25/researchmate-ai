"""
Semantic recommendation engine.
Relevance Score = 70% Semantic Similarity + 20% Keyword Relevance + 10% Recency Score
All components normalized to 0–100.
"""
import numpy as np
import re
from typing import List, Dict, Any
from datetime import datetime
from .embeddings import encode, cosine_similarity_matrix


CURRENT_YEAR = datetime.now().year


def keyword_score(objective: str, text: str) -> float:
    """Count objective keyword matches in paper text. Returns 0–1."""
    obj_words = set(re.findall(r'\b[a-zA-Z]{3,}\b', objective.lower()))
    paper_words = set(re.findall(r'\b[a-zA-Z]{3,}\b', text.lower()))
    if not obj_words:
        return 0.0
    matches = obj_words & paper_words
    return len(matches) / len(obj_words)


def recency_score(year: int) -> float:
    """
    Newer papers score higher. Papers from last 2 years = 1.0,
    papers older than 15 years = 0.0. Linear decay.
    """
    if not year or year <= 0:
        return 0.3
    age = max(0, CURRENT_YEAR - year)
    if age <= 2:
        return 1.0
    if age >= 15:
        return 0.0
    return 1.0 - (age - 2) / 13.0


def explain_recommendation(objective: str, paper: Dict, semantic_sim: float, matched_kw: List[str]) -> str:
    parts = []
    if semantic_sim >= 0.7:
        parts.append("highly semantically similar to your objective")
    elif semantic_sim >= 0.4:
        parts.append("moderately relevant to your research topic")
    else:
        parts.append("tangentially related to your area")

    if matched_kw:
        parts.append(f"shares keywords: {', '.join(matched_kw[:4])}")

    year = paper.get("publicationYear")
    if year and year >= CURRENT_YEAR - 2:
        parts.append("recently published")
    elif year and year >= CURRENT_YEAR - 5:
        parts.append("published in the last 5 years")

    if paper.get("citationCount", 0) > 50:
        parts.append(f"well-cited ({paper['citationCount']} citations)")

    return "This paper was recommended because it is " + "; ".join(parts) + "."


def recommend(objective: str, papers: List[Dict], weights: Dict[str, float] = None, top_k: int = 10) -> List[Dict]:
    if not papers:
        return []

    w = weights or {"semantic": 0.7, "keyword": 0.2, "recency": 0.1}
    w_sem = w.get("semantic", 0.7)
    w_key = w.get("keyword", 0.2)
    w_rec = w.get("recency", 0.1)

    # Build text corpus: title + abstract
    texts = [f"{p.get('title', '')} {p.get('abstract', '')}" for p in papers]
    obj_emb = encode([objective])[0]
    paper_embs = encode(texts)

    sim_scores = cosine_similarity_matrix(obj_emb, paper_embs)

    results = []
    obj_words = set(re.findall(r'\b[a-zA-Z]{3,}\b', objective.lower()))

    for i, paper in enumerate(papers):
        text = texts[i]
        sem = float(sim_scores[i])
        kw = keyword_score(objective, text)
        rec = recency_score(paper.get("publicationYear"))

        # Composite score (all components normalized 0–1 before weighting)
        composite = w_sem * sem + w_key * kw + w_rec * rec
        composite_pct = round(min(composite * 100, 100), 1)

        paper_words = set(re.findall(r'\b[a-zA-Z]{3,}\b', text.lower()))
        matched_kw = list(obj_words & paper_words)[:8]

        results.append({
            **paper,
            "relevanceScore": composite_pct,
            "semanticScore": round(sem * 100, 1),
            "keywordScore": round(kw * 100, 1),
            "recencyScore": round(rec * 100, 1),
            "explanation": explain_recommendation(objective, paper, sem, matched_kw),
            "matchedKeywords": matched_kw,
        })

    results.sort(key=lambda x: x["relevanceScore"], reverse=True)
    return results[:top_k]
