"""
Research Gap Finder.
Analyzes a collection of papers and identifies patterns, common approaches,
and less-explored areas within the given set.

IMPORTANT: Results reflect the submitted paper collection only.
They are NOT claims about the entire field of research.
"""
import re
from typing import List, Dict, Any
from collections import Counter


ALGORITHM_TERMS = [
    'SVM', 'CNN', 'RNN', 'LSTM', 'GRU', 'Transformer', 'BERT', 'GPT',
    'ResNet', 'GAN', 'XGBoost', 'Random Forest', 'Decision Tree',
    'KNN', 'Naive Bayes', 'Autoencoder', 'Attention', 'Diffusion',
    'Reinforcement Learning', 'Federated Learning', 'Graph Neural Network',
    'YOLO', 'ViT', 'T5', 'LLM',
]

LIMITATION_PATTERNS = [
    r'limitation[s]?[:\s]+([^.]{20,150}\.)',
    r'drawback[s]?[:\s]+([^.]{20,150}\.)',
    r'(?:does not|cannot|fail[s]? to)[^.]{5,100}\.',
    r'(?:future work|future research)[:\s]+([^.]{20,200}\.)',
]


def extract_algorithms(text: str) -> List[str]:
    found = []
    for algo in ALGORITHM_TERMS:
        if re.search(r'\b' + re.escape(algo) + r'\b', text, re.IGNORECASE):
            found.append(algo)
    return found


def extract_limitations(text: str) -> List[str]:
    found = []
    for pattern in LIMITATION_PATTERNS:
        matches = re.findall(pattern, text, re.IGNORECASE)
        found.extend(m.strip() for m in matches[:2])
    return found[:5]


def find_gaps(papers: List[Dict]) -> Dict[str, Any]:
    all_algorithms = Counter()
    all_limitations = []
    all_keywords = Counter()
    years = []

    for paper in papers:
        text = f"{paper.get('title', '')} {paper.get('abstract', '')}"
        for algo in extract_algorithms(text):
            all_algorithms[algo] += 1
        for lim in extract_limitations(text):
            all_limitations.append(lim)
        for kw in paper.get('keywords', []):
            all_keywords[kw] += 1
        if paper.get('publicationYear'):
            years.append(paper['publicationYear'])

    # Common approaches (top algorithms)
    common_approaches = [
        {"algorithm": algo, "count": count, "percentage": round(count / len(papers) * 100)}
        for algo, count in all_algorithms.most_common(8)
    ] if papers else []

    # Less-used algorithms = mentioned in <= 1 paper
    underused = [algo for algo, cnt in all_algorithms.items() if cnt == 1]

    # Potential gaps based on what's NOT covered
    all_found = set(all_algorithms.keys())
    not_covered = [a for a in ALGORITHM_TERMS if a not in all_found][:5]

    year_range = f"{min(years)}–{max(years)}" if years else "unknown"
    avg_year = round(sum(years) / len(years)) if years else None

    # Suggested research directions (heuristic, based on limitations)
    suggestions = []
    if 'Federated Learning' not in all_found:
        suggestions.append("Privacy-preserving approaches (e.g. Federated Learning) appear underexplored in this collection.")
    if 'Explainability' not in ' '.join(all_keywords.keys()).lower() and 'XAI' not in all_found:
        suggestions.append("Model explainability and interpretability are not explicitly addressed by most papers in this set.")
    if avg_year and avg_year < 2021:
        suggestions.append("Many papers predate 2021. Replication or adaptation with modern architectures (e.g. large Transformers) may add value.")
    if all_limitations:
        suggestions.append(f"Common limitation across papers: '{all_limitations[0]}'")

    return {
        "paperCount": len(papers),
        "yearRange": year_range,
        "commonApproaches": common_approaches,
        "frequentKeywords": [{"keyword": kw, "count": cnt} for kw, cnt in all_keywords.most_common(10)],
        "collectedLimitations": all_limitations[:8],
        "potentialGaps": suggestions,
        "underutilizedApproaches": underused[:5],
        "notCoveredAlgorithms": not_covered,
        "disclaimer": (
            "These findings are based solely on the submitted paper collection "
            "and reflect patterns within that set only. They are NOT evidence of gaps "
            "across the entire academic literature. Always conduct a thorough literature "
            "review before claiming a research gap."
        ),
    }
