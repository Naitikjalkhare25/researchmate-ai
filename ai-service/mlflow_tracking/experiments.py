"""
MLflow experiment tracking for ResearchMate AI.
Logs recommendation runs: parameters, metrics, and dataset info.
Silently does nothing if MLflow server is not running — never crashes the app.
"""
import os
from typing import Dict, Optional

TRACKING_URI = os.getenv("MLFLOW_TRACKING_URI", "http://localhost:5001")
EXPERIMENT_NAME = "researchmate-recommendations"

_mlflow_ok = False
try:
    import mlflow
    # Only enable MLflow if the server is actually reachable
    import urllib.request
    try:
        urllib.request.urlopen(TRACKING_URI + "/health", timeout=2)
        mlflow.set_tracking_uri(TRACKING_URI)
        _mlflow_ok = True
    except Exception:
        # MLflow server not running — log to local sqlite file instead
        local_uri = "sqlite:///mlruns.db"
        mlflow.set_tracking_uri(local_uri)
        _mlflow_ok = True
except Exception:
    pass


def _get_or_create_experiment() -> str:
    try:
        exp = mlflow.get_experiment_by_name(EXPERIMENT_NAME)
        if exp is None:
            return mlflow.create_experiment(EXPERIMENT_NAME)
        return exp.experiment_id
    except Exception:
        return "0"


def log_recommendation_run(
    objective: str,
    num_candidates: int,
    num_results: int,
    weights: Dict,
    duration_ms: float,
    precision_at_5: Optional[float] = None,
    mrr: Optional[float] = None,
):
    if not _mlflow_ok:
        return
    try:
        exp_id = _get_or_create_experiment()
        with mlflow.start_run(experiment_id=exp_id):
            mlflow.log_params({
                "model": "all-MiniLM-L6-v2",
                "weight_semantic": weights.get("semantic", 0.7),
                "weight_keyword": weights.get("keyword", 0.2),
                "weight_recency": weights.get("recency", 0.1),
                "num_candidates": num_candidates,
                "objective_length": len(objective),
            })
            mlflow.log_metrics({
                "num_results": num_results,
                "latency_ms": round(duration_ms, 2),
            })
            if precision_at_5 is not None:
                mlflow.log_metric("precision_at_5", precision_at_5)
            if mrr is not None:
                mlflow.log_metric("mrr", mrr)
            mlflow.set_tag("objective_preview", objective[:100])
    except Exception:
        pass


def log_evaluation_run(
    dataset_version: str,
    num_queries: int,
    precision_at_5: float,
    recall_at_10: float,
    mrr: float,
    weights: Dict,
):
    if not _mlflow_ok:
        return
    try:
        exp_id = _get_or_create_experiment()
        with mlflow.start_run(experiment_id=exp_id, run_name="offline-eval"):
            mlflow.log_params({
                "model": "all-MiniLM-L6-v2",
                "dataset_version": dataset_version,
                "num_queries": num_queries,
                **{f"weight_{k}": v for k, v in weights.items()},
            })
            mlflow.log_metrics({
                "precision_at_5": precision_at_5,
                "recall_at_10": recall_at_10,
                "mrr": mrr,
            })
    except Exception:
        pass
