"""
Real request/latency/error metrics collector.
Stored in-memory. Reset on service restart.
For production: swap with Prometheus or a time-series DB.
"""
import time
from collections import defaultdict, deque
from typing import Dict, Any

_metrics = {
    "start_time": time.time(),
    "requests": {"total": 0, "success": 0, "failed": 0},
    "endpoints": defaultdict(lambda: {"total": 0, "success": 0, "failed": 0, "total_ms": 0}),
    "latencies": deque(maxlen=500),  # last 500 request durations
    "input_lengths": deque(maxlen=200),  # for drift detection
    "model_version": "all-MiniLM-L6-v2",
}


def record(endpoint: str, success: bool, duration_ms: float, input_length: int = 0):
    _metrics["requests"]["total"] += 1
    if success:
        _metrics["requests"]["success"] += 1
    else:
        _metrics["requests"]["failed"] += 1

    ep = _metrics["endpoints"][endpoint]
    ep["total"] += 1
    if success:
        ep["success"] += 1
    else:
        ep["failed"] += 1
    ep["total_ms"] += duration_ms

    _metrics["latencies"].append(duration_ms)
    if input_length > 0:
        _metrics["input_lengths"].append(input_length)


def get_metrics() -> Dict[str, Any]:
    latencies = list(_metrics["latencies"])
    input_lengths = list(_metrics["input_lengths"])
    uptime = time.time() - _metrics["start_time"]

    avg_latency = round(sum(latencies) / len(latencies), 2) if latencies else 0
    sorted_lat = sorted(latencies)
    p95 = sorted_lat[int(len(sorted_lat) * 0.95)] if sorted_lat else 0
    p99 = sorted_lat[int(len(sorted_lat) * 0.99)] if sorted_lat else 0

    avg_input = round(sum(input_lengths) / len(input_lengths), 1) if input_lengths else 0

    endpoints_summary = {}
    for ep_name, ep_data in _metrics["endpoints"].items():
        avg_ep_ms = round(ep_data["total_ms"] / ep_data["total"], 1) if ep_data["total"] > 0 else 0
        endpoints_summary[ep_name] = {
            "total": ep_data["total"],
            "success": ep_data["success"],
            "failed": ep_data["failed"],
            "avg_ms": avg_ep_ms,
        }

    return {
        "uptime_seconds": round(uptime, 1),
        "requests": dict(_metrics["requests"]),
        "latency": {
            "avg_ms": avg_latency,
            "p95_ms": round(p95, 2),
            "p99_ms": round(p99, 2),
        },
        "data_drift": {
            "avg_input_length": avg_input,
            "sample_count": len(input_lengths),
            "note": "Significant change in avg_input_length over time may indicate distribution shift",
        },
        "endpoints": endpoints_summary,
        "model_version": _metrics["model_version"],
    }
