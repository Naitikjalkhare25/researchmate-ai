"""
Singleton embedding service using sentence-transformers all-MiniLM-L6-v2.
Model is loaded once at startup and reused. ~90 MB RAM.
"""
from sentence_transformers import SentenceTransformer
import numpy as np
from typing import List
import logging

logger = logging.getLogger(__name__)

_model: SentenceTransformer = None
MODEL_NAME = "all-MiniLM-L6-v2"


def load_model():
    global _model
    if _model is None:
        logger.info(f"Loading embedding model: {MODEL_NAME}")
        _model = SentenceTransformer(MODEL_NAME)
        logger.info("Embedding model loaded successfully.")
    return _model


def get_model() -> SentenceTransformer:
    if _model is None:
        return load_model()
    return _model


def encode(texts: List[str]) -> np.ndarray:
    """Encode a list of texts into embeddings."""
    model = get_model()
    if not texts:
        return np.array([])
    return model.encode(texts, convert_to_numpy=True, show_progress_bar=False, batch_size=32)


def cosine_similarity_matrix(query_emb: np.ndarray, doc_embs: np.ndarray) -> np.ndarray:
    """Compute cosine similarity between one query and many documents."""
    if doc_embs.ndim == 1:
        doc_embs = doc_embs.reshape(1, -1)
    query_norm = query_emb / (np.linalg.norm(query_emb) + 1e-9)
    doc_norms = doc_embs / (np.linalg.norm(doc_embs, axis=1, keepdims=True) + 1e-9)
    return doc_norms @ query_norm
