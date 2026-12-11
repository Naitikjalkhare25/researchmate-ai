"""
Singleton embedding service using all-MiniLM-L6-v2.

Primary backend: fastembed (ONNX runtime — ~300 MB RAM, fits free tiers).
Fallback: sentence-transformers (torch — used locally if installed).
Model is loaded once at startup and reused.
"""
import numpy as np
from typing import List
import logging

logger = logging.getLogger(__name__)

MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"

_backend = None  # "fastembed" or "st"
_model = None


def load_model():
    global _model, _backend
    if _model is not None:
        return _model
    try:
        from fastembed import TextEmbedding
        _model = TextEmbedding(MODEL_NAME)
        _backend = "fastembed"
        logger.info(f"Loaded embedding model (fastembed/ONNX): {MODEL_NAME}")
    except ImportError:
        from sentence_transformers import SentenceTransformer
        _model = SentenceTransformer("all-MiniLM-L6-v2")
        _backend = "st"
        logger.info(f"Loaded embedding model (sentence-transformers): {MODEL_NAME}")
    return _model


def get_model():
    if _model is None:
        return load_model()
    return _model


def encode(texts: List[str]) -> np.ndarray:
    """Encode a list of texts into embeddings (384-dim)."""
    model = get_model()
    if not texts:
        return np.array([])
    if _backend == "fastembed":
        embeddings = list(model.embed(texts))
        return np.array([np.array(e) for e in embeddings])
    else:
        return model.encode(texts, convert_to_numpy=True, show_progress_bar=False, batch_size=32)


def cosine_similarity_matrix(query_emb: np.ndarray, doc_embs: np.ndarray) -> np.ndarray:
    """Compute cosine similarity between one query and many documents."""
    if doc_embs.ndim == 1:
        doc_embs = doc_embs.reshape(1, -1)
    query_norm = query_emb / (np.linalg.norm(query_emb) + 1e-9)
    doc_norms = doc_embs / (np.linalg.norm(doc_embs, axis=1, keepdims=True) + 1e-9)
    return doc_norms @ query_norm


def get_backend() -> str:
    return _backend
