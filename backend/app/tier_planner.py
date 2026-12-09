from __future__ import annotations

from typing import Any, Dict, List, Optional

TIER_1_KEYWORDS = (
    "python", "sql", "git", "math", "statistic", "numpy", "pandas",
    "cleaning", "feature engineering", "classical ml", "regression",
    "classification", "evaluation", "metric", "pytorch", "attention",
    "transformer", "llm api", "prompt", "rag", "fastapi", "docker",
    "aws", "testing", "project", "interview", "entropy", "kl divergence",
    "statistical significance", "a/b testing", "gradient clipping",
    "loss-curve", "reproducibility", "etl", "elt", "data validation",
    "data quality", "error analysis", "ablation", "business metric",
    "token usage", "guardrail", "structured output", "recall@k",
    "faithfulness", "hallucination", "ats resume", "linkedin", "github",
    "referral", "application tracking", "salary negotiation",
)

TIER_2_KEYWORDS = (
    "transformer from scratch", "from scratch", "nanogpt", "self-attention manually",
    "advanced rag", "hybrid search", "rerank", "langchain", "langgraph",
    "agent", "mcp", "fine-tuning", "lora", "computer vision", "cnn", "yolo",
    "opencv", "mlflow", "dvc", "drift", "airflow", "spark", "warehouse",
    "data lake", "batch and streaming", "pipeline monitoring",
    "mixed-precision", "gpu memory", "offline versus online", "fairness",
    "bias evaluation", "retraining", "rollback", "version comparison",
    "llm latency", "system design case", "kaggle", "open-source",
)

TIER_3_KEYWORDS = (
    "kubernetes", "kafka", "distributed", "reinforcement learning",
    "quantization", "distillation", "cluster", "vllm", "model serving",
    "research paper reproduction", "custom kernel",
)


def classify_priority_tier(title: str, explicit_tier: Optional[int] = None) -> int:
    if explicit_tier in (1, 2, 3):
        return int(explicit_tier)
    t = (title or "").lower()
    if any(k in t for k in TIER_3_KEYWORDS):
        return 3
    if "scratch" in t or "nanogpt" in t:
        return 2
    if any(k in t for k in TIER_2_KEYWORDS) and "basic" not in t and "conceptual" not in t:
        return 2
    if any(k in t for k in TIER_1_KEYWORDS):
        return 1
    return 1


def compute_study_capacity(
    weekday_study_hours: Optional[float],
    weekend_study_hours: Optional[float],
) -> Dict[str, Optional[float]]:
    if weekday_study_hours is None and weekend_study_hours is None:
        return {
            "weekday_study_hours": None,
            "weekend_study_hours": None,
            "weekly_study_hours": None,
            "estimated_monthly_study_hours": None,
        }
    wd = float(weekday_study_hours or 0.0)
    we = float(weekend_study_hours or 0.0)
    weekly = round(wd * 5.0 + we * 2.0, 2)
    monthly = round(weekly * (52.0 / 12.0), 2)
    return {
        "weekday_study_hours": wd,
        "weekend_study_hours": we,
        "weekly_study_hours": weekly,
        "estimated_monthly_study_hours": monthly,
    }


def adjust_workload_by_tier(
    items: List[Dict[str, Any]],
    monthly_capacity_hours: Optional[float],
    graduation_date: str = "2027-08-27",
) -> Dict[str, Any]:
    preserved_tier1: List[Dict[str, Any]] = []
    deferred_tier2: List[Dict[str, Any]] = []
    post_graduation_tier3: List[Dict[str, Any]] = []

    used_hours = 0.0
    for item in items:
        tier = classify_priority_tier(item.get("title", ""), item.get("priority_tier"))
        est = float(item.get("estimated_hours") or 0.0)
        enriched = {**item, "priority_tier": tier}

        if tier == 3:
            enriched["scheduled_window"] = f"after_graduation_{graduation_date}"
            post_graduation_tier3.append(enriched)
            continue

        if tier == 1:
            enriched["scheduled_window"] = "active_essential"
            preserved_tier1.append(enriched)
            used_hours += est
            continue

        if monthly_capacity_hours is not None and (used_hours + est) > monthly_capacity_hours:
            enriched["scheduled_window"] = "next_available_period"
            deferred_tier2.append(enriched)
        else:
            enriched["scheduled_window"] = "active_secondary"
            preserved_tier1.append(enriched)
            used_hours += est

    return {
        "graduation_date": graduation_date,
        "monthly_capacity_hours": monthly_capacity_hours,
        "allocated_hours": round(used_hours, 2),
        "active_items": preserved_tier1,
        "deferred_tier2_items": deferred_tier2,
        "post_graduation_tier3_items": post_graduation_tier3,
    }
