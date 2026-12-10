from fastapi import APIRouter, HTTPException
from app.schemas.models import CompareRequest, GapsRequest
from app.services.gap_finder import find_gaps
from app.monitoring import metrics
import re
import time

router = APIRouter(tags=["compare"])


@router.post("/compare")
def compare_papers(req: CompareRequest):
    start = time.time()
    try:
        if len(req.papers) < 2:
            raise HTTPException(status_code=400, detail="Provide at least 2 papers to compare.")

        papers = [p.model_dump() for p in req.papers]

        comparison = []
        dimensions = ["title", "authors", "publicationYear", "category", "abstract", "source", "citationCount"]

        for paper in papers:
            text = f"{paper.get('title', '')} {paper.get('abstract', '')}"

            # Extract algorithms
            algo_terms = re.findall(
                r'\b(SVM|Random Forest|CNN|RNN|LSTM|GRU|BERT|GPT|Transformer|ResNet|GAN|'
                r'XGBoost|LightGBM|KNN|Decision Tree|Autoencoder|Diffusion|'
                r'Reinforcement Learning|Federated Learning|Attention)\b',
                text, re.IGNORECASE
            )
            algos = list(dict.fromkeys(a.upper() for a in algo_terms))[:6]

            # Extract datasets
            ds_terms = re.findall(
                r'\b(MNIST|CIFAR|ImageNet|COCO|SQuAD|GLUE|UCI|Kaggle|LibriSpeech)\b', text
            )
            datasets = list(dict.fromkeys(ds_terms))[:4]

            comparison.append({
                "paperId": paper.get("paperId"),
                "title": paper.get("title"),
                "authors": paper.get("authors", []),
                "year": paper.get("publicationYear"),
                "category": paper.get("category"),
                "source": paper.get("source"),
                "citationCount": paper.get("citationCount", 0),
                "abstract_preview": (paper.get("abstract", "") or "")[:300],
                "identified_algorithms": algos or ["Not explicitly mentioned"],
                "identified_datasets": datasets or ["Not explicitly mentioned"],
                "keywords": paper.get("keywords", []),
            })

        metrics.record("/compare", True, (time.time() - start) * 1000)
        return {
            "papers": comparison,
            "paperCount": len(comparison),
            "note": "Algorithm and dataset identification is based on keyword matching in titles and abstracts.",
        }
    except HTTPException:
        raise
    except Exception as e:
        metrics.record("/compare", False, (time.time() - start) * 1000)
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/gaps")
def gaps(req: GapsRequest):
    start = time.time()
    try:
        papers = [p.model_dump() for p in req.papers]
        result = find_gaps(papers)
        metrics.record("/gaps", True, (time.time() - start) * 1000)
        return result
    except Exception as e:
        metrics.record("/gaps", False, (time.time() - start) * 1000)
        raise HTTPException(status_code=500, detail=str(e))
