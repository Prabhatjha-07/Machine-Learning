from __future__ import annotations

import calendar
from datetime import date, datetime
from typing import Any, Dict, List, Optional

TIER_1_KEYWORDS = (
    "supervised", "unsupervised", "python", "sql", "git", "math", "statistic",
    "numpy", "pandas", "cleaning", "feature engineering", "feature selection",
    "classical ml", "regression", "classification", "evaluation", "metric",
    "pytorch", "attention", "transformer", "llm api", "prompt", "basic rag",
    "rag evaluation", "recall@k", "faithfulness", "llm-as-judge",
    "hallucination", "fastapi", "docker", "aws", "testing", "unit and integration",
    "project", "interview", "entropy", "kl divergence", "statistical significance",
    "a/b testing", "gradient clipping", "loss-curve", "reproducibility",
    "etl", "elt", "data validation", "data quality", "error analysis",
    "ablation", "business metric", "token usage", "guardrail", "structured output",
    "caching and streaming", "api authentication", "monitoring api errors",
    "deployment rollback", "readme", "public deployment", "measurable project",
    "ats resume", "linkedin", "github", "referral", "application tracking",
    "salary negotiation",
)

TIER_2_KEYWORDS = (
    "clustering", "k-means", "dbscan", "transformer from scratch", "from scratch",
    "nanogpt", "self-attention manually", "advanced rag", "hybrid search",
    "rerank", "langchain", "langgraph", "agent", "mcp", "fine-tuning", "lora",
    "computer vision", "cnn", "yolo", "opencv", "dvc", "data versioning",
    "registry", "drift", "airflow", "spark", "warehouse", "data lake",
    "batch and streaming", "pipeline monitoring", "mixed-precision", "gpu memory",
    "offline versus online", "fairness", "bias evaluation", "retraining",
    "rollback", "version comparison", "llm latency", "load testing",
    "time-series", "recommendation", "system design case", "kaggle", "open-source",
)

TIER_3_KEYWORDS = (
    "kubernetes", "kafka", "distributed", "reinforcement learning",
    "quantization", "distillation", "gpu cluster", "compute cluster",
    "vllm", "model serving", "research paper reproduction", "custom kernel",
)


def classify_priority_tier(title: str, explicit_tier: Optional[int] = None) -> int:
    if explicit_tier in (1, 2, 3):
        return int(explicit_tier)
    t = (title or "").lower()

    if "quantization" in t or "vllm" in t:
        return 3
    if "supervised" in t or "unsupervised" in t:
        return 1
    if "clustering" in t or "k-means" in t or "dbscan" in t:
        return 2
    if "mlflow" in t or "experiment tracking" in t:
        if any(k in t for k in ("registry", "dvc", "promotion", "platform")):
            return 2
        return 1
    if "dvc" in t or "data versioning" in t or "registry" in t:
        return 2
    if "rag" in t and any(k in t for k in ("eval", "recall@k", "faithfulness", "judge", "hallucination")):
        return 1
    if "transformer" in t and ("scratch" in t or "nanogpt" in t or "self-attention manually" in t):
        return 2

    if any(k in t for k in TIER_3_KEYWORDS):
        return 3
    if any(k in t for k in TIER_2_KEYWORDS) and "basic" not in t and "conceptual" not in t:
        return 2
    if any(k in t for k in TIER_1_KEYWORDS):
        return 1
    return 1


def resolve_graduation_month(graduation_date: Optional[str] = None, graduation_month: Optional[str] = None) -> Dict[str, Any]:
    raw = (graduation_month or graduation_date or "2027-08-27").strip()
    if len(raw) == 7 and "-" in raw:
        year, month = map(int, raw.split("-"))
        last_day = calendar.monthrange(year, month)[1]
        grad_dt = date(year, month, last_day)
        grad_month = f"{year:04d}-{month:02d}"
    else:
        grad_dt = datetime.strptime(raw[:10], "%Y-%m-%d").date()
        grad_month = f"{grad_dt.year:04d}-{grad_dt.month:02d}"

    today = date.today()
    months_remaining = max(1, (grad_dt.year - today.year) * 12 + (grad_dt.month - today.month) + 1)
    return {
        "graduation_date": grad_dt.isoformat(),
        "graduation_month": grad_month,
        "months_until_graduation": months_remaining,
    }


def compute_study_capacity(
    weekday_study_hours: Optional[float],
    weekend_study_hours: Optional[float],
    graduation_date: Optional[str] = "2027-08-27",
    graduation_month: Optional[str] = None,
) -> Dict[str, Any]:
    grad_info = resolve_graduation_month(graduation_date=graduation_date, graduation_month=graduation_month)
    if weekday_study_hours is None and weekend_study_hours is None:
        return {
            **grad_info,
            "weekday_study_hours": None,
            "weekend_study_hours": None,
            "weekly_study_hours": None,
            "estimated_monthly_study_hours": None,
            "total_available_hours_until_graduation": None,
        }
    wd = float(weekday_study_hours or 0.0)
    we = float(weekend_study_hours or 0.0)
    weekly = round(wd * 5.0 + we * 2.0, 2)
    monthly = round(weekly * (52.0 / 12.0), 2)
    total_until_grad = round(monthly * grad_info["months_until_graduation"], 2)
    return {
        **grad_info,
        "weekday_study_hours": wd,
        "weekend_study_hours": we,
        "weekly_study_hours": weekly,
        "estimated_monthly_study_hours": monthly,
        "total_available_hours_until_graduation": total_until_grad,
    }


def adjust_workload_by_tier(
    items: List[Dict[str, Any]],
    monthly_capacity_hours: Optional[float],
    graduation_date: str = "2027-08-27",
    graduation_month: Optional[str] = None,
    months_until_graduation: Optional[int] = None,
) -> Dict[str, Any]:
    grad_info = resolve_graduation_month(graduation_date=graduation_date, graduation_month=graduation_month)
    months = months_until_graduation or grad_info["months_until_graduation"]
    total_budget = (
        round(float(monthly_capacity_hours) * months, 2)
        if monthly_capacity_hours is not None
        else None
    )

    preserved_tier1: List[Dict[str, Any]] = []
    scheduled_tier2: List[Dict[str, Any]] = []
    deferred_tier2: List[Dict[str, Any]] = []
    post_graduation_tier3: List[Dict[str, Any]] = []

    tier1_hours = 0.0
    tier2_hours = 0.0
    tier3_hours = 0.0

    normalized: List[Dict[str, Any]] = []
    for item in items:
        tier = classify_priority_tier(item.get("title", ""), item.get("priority_tier"))
        est = float(item.get("estimated_hours") or 0.0)
        enriched = {**item, "priority_tier": tier, "estimated_hours": est}
        normalized.append(enriched)
        if tier == 1:
            tier1_hours += est
        elif tier == 2:
            tier2_hours += est
        else:
            tier3_hours += est

    used_hours = 0.0
    for item in normalized:
        if item["priority_tier"] == 1:
            item["scheduled_window"] = "pre_graduation_tier1_essential"
            preserved_tier1.append(item)
            used_hours += item["estimated_hours"]

    for item in normalized:
        if item["priority_tier"] == 2:
            if total_budget is not None and (used_hours + item["estimated_hours"]) > total_budget:
                item["scheduled_window"] = f"deferred_overflow_after_{grad_info['graduation_month']}"
                deferred_tier2.append(item)
            else:
                item["scheduled_window"] = "pre_graduation_tier2_included"
                scheduled_tier2.append(item)
                used_hours += item["estimated_hours"]

    for item in normalized:
        if item["priority_tier"] == 3:
            item["scheduled_window"] = f"post_graduation_{grad_info['graduation_month']}"
            post_graduation_tier3.append(item)

    overloaded = total_budget is not None and (tier1_hours + tier2_hours) > total_budget

    return {
        **grad_info,
        "monthly_capacity_hours": monthly_capacity_hours,
        "total_available_hours_until_graduation": total_budget,
        "tier_hours_summary": {
            "tier1_essential_hours": round(tier1_hours, 2),
            "tier2_secondary_hours": round(tier2_hours, 2),
            "tier3_stretch_hours": round(tier3_hours, 2),
            "total_curriculum_hours": round(tier1_hours + tier2_hours + tier3_hours, 2),
        },
        "schedule_overloaded": overloaded,
        "allocated_pre_graduation_hours": round(used_hours, 2),
        "active_items": preserved_tier1 + scheduled_tier2,
        "preserved_tier1_items": preserved_tier1,
        "scheduled_tier2_items": scheduled_tier2,
        "deferred_tier2_items": deferred_tier2,
        "post_graduation_tier3_items": post_graduation_tier3,
    }
