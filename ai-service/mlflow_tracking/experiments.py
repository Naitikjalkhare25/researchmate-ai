"""
MLflow experiment tracking for ResearchMate AI.
Logs recommendation runs: parameters, metrics, and dataset info.
"""
import mlflow
import os
from typing import Dict, Any, Optional

TRACKING_URI = os.getenv("MLFLOW_TRACKING_URI", "http://localhost:5001")
EXPERIMENT_NAME = "researchmate-recommendations"

mlflow.set_tracking_uri(TRACKING_URI)


def _get_or_create_experiment() -> str:
    try:
        exp = mlflow.get_experiment_by_name(EXPERIMENT_NAME)
        if exp is None:
            exp_id = mlflow.create_experiment(EXPERIMENT_NAME)
            return exp_id
        return exp.experiment_id
    except Exception:
        return "0"


def log_recommendation_run(
    objective: str,
    num_candidates: int,
    num_results: int,
    weights: Dict[str, float],
    duration_ms: float,
    precision_at_5: Optional[float] = None,
    mrr: Optional[float] = None,
):
    """Log a recommendation experiment run to MLflow."""
    try:
        exp_id = _get_or_create_experiment()
        with mlflow.start_run(experiment_id=exp_id):
            # Parameters
            mlflow.log_params({
                "model": "all-MiniLM-L6-v2",
                "weight_semantic": weights.get("semantic", 0.7),
                "weight_keyword": weights.get("keyword", 0.2),
                "weight_recency": weights.get("recency", 0.1),
                "num_candidates": num_candidates,
                "objective_length": len(objective),
            })

            # Metrics
            mlflow.log_metrics({
                "num_results": num_results,
                "latency_ms": round(duration_ms, 2),
                "candidates_per_result": round(num_candidates / max(num_results, 1), 2),
            })

            if precision_at_5 is not None:
                mlflow.log_metric("precision_at_5", precision_at_5)
            if mrr is not None:
                mlflow.log_metric("mrr", mrr)

            mlflow.set_tags({
                "source": "api",
                "objective_preview": objective[:100],
            })
    except Exception as e:
        # MLflow failure must never crash the application
        pass


def log_evaluation_run(
    dataset_version: str,
    num_queries: int,
    precision_at_5: float,
    recall_at_10: float,
    mrr: float,
    weights: Dict[str, float],
):
    """Log a full offline evaluation run."""
    try:
        exp_id = _get_or_create_experiment()
        with mlflow.start_run(experiment_id=exp_id, run_name="offline-eval"):
            mlflow.log_params({
                "model": "all-MiniLM-L6-v2",
                "dataset_version": dataset_version,
                "num_queries": num_queries,
                "weight_semantic": weights.get("semantic", 0.7),
                "weight_keyword": weights.get("keyword", 0.2),
                "weight_recency": weights.get("recency", 0.1),
            })
            mlflow.log_metrics({
                "precision_at_5": precision_at_5,
                "recall_at_10": recall_at_10,
                "mrr": mrr,
            })
            mlflow.set_tag("run_type", "evaluation")
    except Exception:
        pass
