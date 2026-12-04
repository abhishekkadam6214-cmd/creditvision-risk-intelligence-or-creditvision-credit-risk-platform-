"""
CreditVision AI — Python Data Processing & Portfolio Risk Pipeline
Compatible with Pandas >= 2.0 and NumPy >= 1.24

This module implements the exact mathematical formulas used across the CreditVision AI
application for CSV validation, customer segmentation, repayment & delinquency KPIs,
rule-based risk categorization, and vectorized 5-factor logistic credit scoring.
"""

from typing import Dict, Any, Tuple
import numpy as np
import pandas as pd


REQUIRED_COLUMNS = [
    "loan_id",
    "customer_id",
    "borrower_name",
    "loan_type",
    "principal_amount",
    "interest_rate",
    "tenure_months",
    "total_scheduled_to_date",
    "repaid_amount",
    "outstanding_balance",
    "overdue_amount",
    "days_past_due",
    "credit_score",
    "debt_to_income",
    "credit_utilization",
    "collateral_value",
]


def validate_and_clean_portfolio_df(df: pd.DataFrame) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    """
    Validates schema, deduplicates loan_id records, imputes missing numeric values
    with portfolio medians, and clamps out-of-range values.
    """
    missing_cols = [c for c in REQUIRED_COLUMNS if c not in df.columns]
    if missing_cols:
        raise ValueError(f"Missing required columns: {missing_cols}")

    initial_rows = len(df)
    duplicate_count = int(df.duplicated(subset=["loan_id"]).sum())
    cleaned = df.drop_duplicates(subset=["loan_id"], keep="first").copy()

    numeric_bounds = {
        "principal_amount": (1000.0, 10_000_000.0, 65000.0),
        "interest_rate": (1.0, 36.0, 8.5),
        "tenure_months": (6.0, 360.0, 36.0),
        "total_scheduled_to_date": (0.0, 20_000_000.0, 25000.0),
        "repaid_amount": (0.0, 20_000_000.0, 23000.0),
        "outstanding_balance": (0.0, 20_000_000.0, 42000.0),
        "overdue_amount": (0.0, 10_000_000.0, 0.0),
        "days_past_due": (0.0, 720.0, 0.0),
        "credit_score": (300.0, 850.0, 680.0),
        "debt_to_income": (1.0, 99.0, 32.5),
        "credit_utilization": (0.0, 100.0, 45.0),
        "collateral_value": (0.0, 50_000_000.0, 50000.0),
    }

    missing_values_fixed = 0
    for col, (low, high, fallback) in numeric_bounds.items():
        coerced = pd.to_numeric(cleaned[col], errors="coerce")
        na_count = int(coerced.isna().sum())
        missing_values_fixed += na_count
        cleaned[col] = coerced.fillna(fallback).clip(lower=low, upper=high)

    cleaned["repayment_rate"] = np.where(
        cleaned["total_scheduled_to_date"] > 0,
        np.round((cleaned["repaid_amount"] / cleaned["total_scheduled_to_date"]) * 100.0, 2),
        100.0,
    )

    audit = {
        "initial_rows": initial_rows,
        "cleaned_rows": len(cleaned),
        "duplicate_ids_removed": duplicate_count,
        "missing_or_invalid_cells_imputed": missing_values_fixed,
    }
    return cleaned, audit


def assign_customer_segments(df: pd.DataFrame) -> pd.Series:
    """
    Applies transparent, mutually exclusive customer segmentation rules.
    """
    is_commercial = df["loan_type"].isin(
        ["SME Working Capital", "Commercial Real Estate", "Equipment Lease"]
    )

    conditions = [
        (df["credit_score"] < 600)
        | ((df["debt_to_income"] >= 48) & (df["credit_utilization"] >= 78)),
        (df["debt_to_income"] >= 41) | (df["credit_utilization"] >= 68),
        is_commercial & (df["credit_score"] >= 640),
        (df["credit_score"] >= 735)
        & (df["debt_to_income"] < 33)
        & (df["credit_utilization"] < 45),
    ]

    choices = [
        "Subprime & Distressed Watchlist",
        "High-Utilization Leveraged",
        "SME & Commercial Growth",
        "Prime Institutional & Salaried",
    ]

    return pd.Series(
        np.select(conditions, choices, default="Core Near-Prime Borrowers"),
        index=df.index,
    )


def compute_dual_risk_indicators(df: pd.DataFrame) -> pd.DataFrame:
    """
    Computes both:
      1. Deterministic Rule-Based Risk Scores & Categories
      2. Vectorized 5-Factor Logistic Regression Probability of Default (PD) & Expected Loss
    """
    out = df.copy()

    # 1. Rule-Based Risk Score (0 - 100)
    dpd_pts = np.select(
        [
            out["days_past_due"] >= 90,
            out["days_past_due"] >= 60,
            out["days_past_due"] >= 30,
            out["days_past_due"] > 0,
        ],
        [50, 38, 25, 12],
        default=0,
    )
    repay_pts = np.select(
        [out["repayment_rate"] < 75, out["repayment_rate"] < 90, out["repayment_rate"] < 97],
        [20, 12, 5],
        default=0,
    )
    score_pts = np.select(
        [out["credit_score"] < 580, out["credit_score"] < 650, out["credit_score"] < 710],
        [15, 9, 4],
        default=0,
    )
    lev_pts = np.select(
        [
            (out["debt_to_income"] >= 45) | (out["credit_utilization"] >= 80),
            (out["debt_to_income"] >= 38) | (out["credit_utilization"] >= 65),
        ],
        [15, 8],
        default=0,
    )

    out["rule_risk_score"] = np.minimum(100, dpd_pts + repay_pts + score_pts + lev_pts)
    out["rule_risk_category"] = np.select(
        [
            (out["rule_risk_score"] >= 62) | (out["days_past_due"] >= 90),
            (out["rule_risk_score"] >= 36) | (out["days_past_due"] >= 30),
            (out["rule_risk_score"] >= 16) | (out["days_past_due"] > 0),
        ],
        ["Critical Risk", "Elevated Risk", "Moderate Risk"],
        default="Low Risk",
    )

    # 2. Vectorized 5-Factor Logistic Credit Scoring Model
    z_dpd = (out["days_past_due"] - 18.0) / 32.0
    z_score = (680.0 - out["credit_score"]) / 65.0
    z_dti = (out["debt_to_income"] - 34.0) / 10.0
    z_repay = (94.0 - out["repayment_rate"]) / 12.0
    z_util = (out["credit_utilization"] - 48.0) / 22.0

    logit = (
        -2.35
        + 1.42 * z_dpd
        + 0.78 * z_score
        + 0.64 * z_dti
        + 0.88 * z_repay
        + 0.55 * z_util
    )
    out["logistic_pd"] = np.clip(1.0 / (1.0 + np.exp(-logit)), 0.004, 0.985).round(4)

    base_lgd_map = {
        "Commercial Real Estate": 0.28,
        "Equipment Lease": 0.38,
        "Consumer Auto": 0.44,
        "SME Working Capital": 0.58,
        "Personal Unsecured": 0.78,
    }
    base_lgd = out["loan_type"].map(base_lgd_map).fillna(0.55)
    collateral_ratio = np.where(
        out["outstanding_balance"] > 0,
        np.minimum(1.5, out["collateral_value"] / out["outstanding_balance"]),
        1.0,
    )
    out["loss_given_default"] = np.clip(base_lgd * (1.0 - 0.25 * collateral_ratio), 0.15, 0.88).round(3)
    out["expected_loss"] = np.round(
        out["outstanding_balance"] * out["logistic_pd"] * out["loss_given_default"]
    )

    return out


def compute_portfolio_summary(df: pd.DataFrame) -> Dict[str, Any]:
    """
    Aggregates Executive Dashboard KPIs from the processed DataFrame.
    """
    total_loans = len(df)
    total_principal = float(df["principal_amount"].sum())
    total_balance = float(df["outstanding_balance"].sum())
    total_scheduled = float(df["total_scheduled_to_date"].sum())
    total_repaid = float(df["repaid_amount"].sum())
    total_overdue = float(df["overdue_amount"].sum())
    delinquent_mask = df["days_past_due"] >= 30
    par30_balance = float(df.loc[delinquent_mask, "outstanding_balance"].sum())

    return {
        "total_loans": total_loans,
        "total_principal_amount": round(total_principal, 2),
        "total_outstanding_balance": round(total_balance, 2),
        "overall_repayment_rate_pct": round((total_repaid / max(total_scheduled, 1.0)) * 100.0, 2),
        "delinquent_account_count": int(delinquent_mask.sum()),
        "total_overdue_amount": round(total_overdue, 2),
        "par30_rate_pct": round((par30_balance / max(total_balance, 1.0)) * 100.0, 2),
        "total_expected_loss": round(float(df["expected_loss"].sum()), 2),
    }
