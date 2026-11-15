# NEXUSNET Stage 2.1 — Feature Audit and Model-Ready Feature Selection Report

- **Document Title:** NEXUSNET Feature Audit, Categorization, and Selection Plan
- **Audit Timestamp:** 2026-11-12 14:05:00 UTC
- **Audited Dataset:** `processed_data/nexusnet_modeling_ready_dataset.csv` (13,500 rows, 103 columns)
- **Audited Full Feature Dataset:** `processed_data/nexusnet_feature_engineered_dataset.csv` (14,000 rows, 103 columns)
- **Random Seed Reference:** `42`
- **Status:** AUDIT COMPLETE — Awaiting User Approval before dataset partition generation or model training.

> [!IMPORTANT]
> **Zero-Execution Confirmation:** No machine learning model has been trained, fitted, or evaluated. No feature scalers, encoders, or imputers have been fitted. No split modeling CSV files (`X_train.csv`, `y_train.csv`, etc.) have been generated. No original or processed datasets have been modified or overwritten. This document represents a formal pre-modeling feature governance and selection audit only.

---

## 1. Executive Summary & Audit Overview

The NEXUSNET Stage 2.1 Feature Audit evaluated all **103 columns** in `processed_data/nexusnet_modeling_ready_dataset.csv` across structural completeness, missing value topology, temporal causality, and data leakage risks. Every column was systematically assigned to one of seven formal governance categories:

| Category | Column Count | Included in First Model | Governance Definition |
|---|:---:|:---:|---|
| `ALLOWED_MODEL_INPUT` | **69** | **Yes (69)** | Legitimate backward-looking telemetry, lags, deltas, rolling statistics, cyclical time, and encoded static features available at observation time $t$. |
| `FORBIDDEN_LEAKAGE_FEATURE` | **14** | **No (0)** | Encodes ground-truth incident state, severity, cause, generator scenario, priority scores, or future episode resolution. Fatal leakage risk. |
| `DASHBOARD_ONLY_METADATA` | **7** | **No (0)** | High-cardinality spatial/geographic context (`City`, `Country`, `Latitude`, `Longitude`, `Local_Timezone`, `Local_Date`) or partition label (`Split`) needed for operator dashboard GIS mapping and filtering. |
| `REDUNDANT_OR_UNSAFE_FEATURE` | **7** | **No (0)** | Raw string categorical columns redundant with one-hot dummies, or raw linear hours (`UTC_Hour`, `Local_Hour`) causing boundary discontinuity, or metadata `Peak_Hour`. |
| `TARGET_COLUMN` | **3** | **No (0)** | Supervised targets (`GT_Degradation_Next_6h`, `GT_Incident_Next_6h`) and anomaly evaluation ground truth (`GT_Novel_Anomaly`). Kept in target vector $y$, never in $X$. |
| `IDENTIFIER_OR_TIMESTAMP` | **2** | **No (0)** | Primary compound key (`Asset_ID`, `Timestamp`). Essential for windowing, indexing, and joins; excluded from $X$ to prevent identity memorization. |
| `NEEDS_REVIEW` | **1** | **No (0)** | `Asset_Type_Network Gateway` (perfectly collinear with `Is_Network_Gateway`, $r=1.0$). Excluded from baseline feature list to prevent multi-collinearity. |
| **Total Audited Columns** | **103** | **69 Included / 34 Excluded** | Full inventory accounted for with zero omissions. |

### Key Audit Verifications
1. **Target Confirmation:** The primary supervised prediction target is strictly confirmed as `GT_Degradation_Next_6h`. It contains exactly two valid binary classes: `0` (11,992 rows, 88.83%) and `1` (1,508 rows, 11.17%), with zero missing or unexpected values.
2. **Boundary Truncation:** Exactly 500 final observation rows ($t=27$, 2026-11-08 20:00:00 UTC) have been excluded from the modeling-ready dataset due to null future horizons, leaving exactly **13,500 modeling-ready observations**.
3. **Zero Future/Ground-Truth Contamination:** Zero `GT_` columns, zero incident metadata fields, zero decision-support recommendations, and zero future resolution outcomes are present in the proposed model-input feature list.
4. **Identity Isolation:** Neither `Asset_ID` nor raw `Timestamp` is permitted as a direct model input feature.

---

## 2. Complete Column-by-Column Classification (All 103 Columns)

The table below presents the exhaustive audit and classification of all 103 columns present in `processed_data/nexusnet_modeling_ready_dataset.csv`:

| # | Column Name | Category | Included in First Model | Leakage Risk | Missing Count (%) | Audit Rationale & Notes |
|---|---|---|:---:|---|---|---|
| 1 | `Asset_ID` | `IDENTIFIER_OR_TIMESTAMP` | **No** | No (Identity/Overfit Risk) | 0 (0.0%) | Primary key identifier / raw UTC timestamp string. Used for indexing, temporal sorting, and windowing only. |
| 2 | `Asset_Type` | `REDUNDANT_OR_UNSAFE_FEATURE` | **No** | No | 0 (0.0%) | Raw string categorical or raw linear hour; redundant with one-hot dummies or cyclical sine/cosine. Excluded to avoid multi-collinearity and linear hour boundary distortion. |
| 3 | `Continent` | `REDUNDANT_OR_UNSAFE_FEATURE` | **No** | No | 0 (0.0%) | Raw string categorical or raw linear hour; redundant with one-hot dummies or cyclical sine/cosine. Excluded to avoid multi-collinearity and linear hour boundary distortion. |
| 4 | `Country` | `DASHBOARD_ONLY_METADATA` | **No** | No | 0 (0.0%) | High-cardinality spatial/calendar metadata or partition indicator for dashboard display. Retained for dashboard filtering and GIS maps; excluded from baseline tree/linear model. |
| 5 | `City` | `DASHBOARD_ONLY_METADATA` | **No** | No | 0 (0.0%) | High-cardinality spatial/calendar metadata or partition indicator for dashboard display. Retained for dashboard filtering and GIS maps; excluded from baseline tree/linear model. |
| 6 | `Region` | `REDUNDANT_OR_UNSAFE_FEATURE` | **No** | No | 0 (0.0%) | Raw string categorical or raw linear hour; redundant with one-hot dummies or cyclical sine/cosine. Excluded to avoid multi-collinearity and linear hour boundary distortion. |
| 7 | `Latitude` | `DASHBOARD_ONLY_METADATA` | **No** | No | 0 (0.0%) | High-cardinality spatial/calendar metadata or partition indicator for dashboard display. Retained for dashboard filtering and GIS maps; excluded from baseline tree/linear model. |
| 8 | `Longitude` | `DASHBOARD_ONLY_METADATA` | **No** | No | 0 (0.0%) | High-cardinality spatial/calendar metadata or partition indicator for dashboard display. Retained for dashboard filtering and GIS maps; excluded from baseline tree/linear model. |
| 9 | `Signal_Strength_dBm` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 1350 (10.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Intentional nulls on Network Gateway rows (10.0%) plus warmup nulls on lag/delta. |
| 10 | `Latency_ms` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 11 | `Packet_Loss_pct` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 12 | `Throughput_Mbps` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 13 | `Connected_Users` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 14 | `Traffic_Load_pct` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 15 | `Call_Drop_Rate_pct` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 16 | `Resource_Utilization_pct` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 17 | `Timestamp` | `IDENTIFIER_OR_TIMESTAMP` | **No** | No (Identity/Overfit Risk) | 0 (0.0%) | Primary key identifier / raw UTC timestamp string. Used for indexing, temporal sorting, and windowing only. |
| 18 | `Operating_Scenario` | `FORBIDDEN_LEAKAGE_FEATURE` | **No** | Yes (Direct/Future Leakage) | 0 (0.0%) | Encodes ground-truth incident state, severity, cause, scenario, priority, or future resolution. Strictly blacklisted from feature matrix X under zero-leakage protocol. |
| 19 | `Scenario_Description` | `FORBIDDEN_LEAKAGE_FEATURE` | **No** | Yes (Direct/Future Leakage) | 0 (0.0%) | Encodes ground-truth incident state, severity, cause, scenario, priority, or future resolution. Strictly blacklisted from feature matrix X under zero-leakage protocol. |
| 20 | `Technology` | `REDUNDANT_OR_UNSAFE_FEATURE` | **No** | No | 0 (0.0%) | Raw string categorical or raw linear hour; redundant with one-hot dummies or cyclical sine/cosine. Excluded to avoid multi-collinearity and linear hour boundary distortion. |
| 21 | `Local_Timezone` | `DASHBOARD_ONLY_METADATA` | **No** | No | 0 (0.0%) | High-cardinality spatial/calendar metadata or partition indicator for dashboard display. Retained for dashboard filtering and GIS maps; excluded from baseline tree/linear model. |
| 22 | `Incident_ID` | `FORBIDDEN_LEAKAGE_FEATURE` | **No** | Yes (Direct/Future Leakage) | 12035 (89.2%) | Encodes ground-truth incident state, severity, cause, scenario, priority, or future resolution. Strictly blacklisted from feature matrix X under zero-leakage protocol. |
| 23 | `Incident_Cause` | `FORBIDDEN_LEAKAGE_FEATURE` | **No** | Yes (Direct/Future Leakage) | 12035 (89.2%) | Encodes ground-truth incident state, severity, cause, scenario, priority, or future resolution. Strictly blacklisted from feature matrix X under zero-leakage protocol. |
| 24 | `Incident_Severity` | `FORBIDDEN_LEAKAGE_FEATURE` | **No** | Yes (Direct/Future Leakage) | 12035 (89.2%) | Encodes ground-truth incident state, severity, cause, scenario, priority, or future resolution. Strictly blacklisted from feature matrix X under zero-leakage protocol. |
| 25 | `Incident_Active` | `FORBIDDEN_LEAKAGE_FEATURE` | **No** | Yes (Direct/Future Leakage) | 0 (0.0%) | Encodes ground-truth incident state, severity, cause, scenario, priority, or future resolution. Strictly blacklisted from feature matrix X under zero-leakage protocol. |
| 26 | `GT_Incident_Next_6h` | `TARGET_COLUMN` | **No** | Yes (Target) | 0 (0.0%) | Secondary supervised/unsupervised evaluation target. Evaluated in secondary tasks; fatal target leakage if placed in X. |
| 27 | `GT_Degradation_Next_6h` | `TARGET_COLUMN` | **No** | Yes (Target) | 0 (0.0%) | Primary supervised prediction target for future 6h degradation risk. Must be in target vector y; fatal target leakage if placed in X. |
| 28 | `GT_Novel_Anomaly` | `TARGET_COLUMN` | **No** | Yes (Target) | 0 (0.0%) | Secondary supervised/unsupervised evaluation target. Evaluated in secondary tasks; fatal target leakage if placed in X. |
| 29 | `Novel_Anomaly_Type` | `FORBIDDEN_LEAKAGE_FEATURE` | **No** | Yes (Direct/Future Leakage) | 13117 (97.2%) | Encodes ground-truth incident state, severity, cause, scenario, priority, or future resolution. Strictly blacklisted from feature matrix X under zero-leakage protocol. |
| 30 | `Peak_Hour` | `REDUNDANT_OR_UNSAFE_FEATURE` | **No** | No | 0 (0.0%) | Raw string categorical or raw linear hour; redundant with one-hot dummies or cyclical sine/cosine. Excluded to avoid multi-collinearity and linear hour boundary distortion. |
| 31 | `Priority_Score` | `FORBIDDEN_LEAKAGE_FEATURE` | **No** | Yes (Direct/Future Leakage) | 0 (0.0%) | Encodes ground-truth incident state, severity, cause, scenario, priority, or future resolution. Strictly blacklisted from feature matrix X under zero-leakage protocol. |
| 32 | `Recommended_Action_Category` | `FORBIDDEN_LEAKAGE_FEATURE` | **No** | Yes (Direct/Future Leakage) | 0 (0.0%) | Encodes ground-truth incident state, severity, cause, scenario, priority, or future resolution. Strictly blacklisted from feature matrix X under zero-leakage protocol. |
| 33 | `Recommended_Action` | `FORBIDDEN_LEAKAGE_FEATURE` | **No** | Yes (Direct/Future Leakage) | 0 (0.0%) | Encodes ground-truth incident state, severity, cause, scenario, priority, or future resolution. Strictly blacklisted from feature matrix X under zero-leakage protocol. |
| 34 | `Recommended_Urgency` | `FORBIDDEN_LEAKAGE_FEATURE` | **No** | Yes (Direct/Future Leakage) | 0 (0.0%) | Encodes ground-truth incident state, severity, cause, scenario, priority, or future resolution. Strictly blacklisted from feature matrix X under zero-leakage protocol. |
| 35 | `Resolution_Outcome` | `FORBIDDEN_LEAKAGE_FEATURE` | **No** | Yes (Direct/Future Leakage) | 12035 (89.2%) | Encodes ground-truth incident state, severity, cause, scenario, priority, or future resolution. Strictly blacklisted from feature matrix X under zero-leakage protocol. |
| 36 | `Resolution_Success` | `FORBIDDEN_LEAKAGE_FEATURE` | **No** | Yes (Direct/Future Leakage) | 12035 (89.2%) | Encodes ground-truth incident state, severity, cause, scenario, priority, or future resolution. Strictly blacklisted from feature matrix X under zero-leakage protocol. |
| 37 | `Time_To_Recovery_Readings` | `FORBIDDEN_LEAKAGE_FEATURE` | **No** | Yes (Direct/Future Leakage) | 12502 (92.6%) | Encodes ground-truth incident state, severity, cause, scenario, priority, or future resolution. Strictly blacklisted from feature matrix X under zero-leakage protocol. |
| 38 | `Is_Network_Gateway` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 39 | `UTC_Hour` | `REDUNDANT_OR_UNSAFE_FEATURE` | **No** | No | 0 (0.0%) | Raw string categorical or raw linear hour; redundant with one-hot dummies or cyclical sine/cosine. Excluded to avoid multi-collinearity and linear hour boundary distortion. |
| 40 | `UTC_Hour_Sin` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 41 | `UTC_Hour_Cos` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 42 | `Local_Hour` | `REDUNDANT_OR_UNSAFE_FEATURE` | **No** | No | 0 (0.0%) | Raw string categorical or raw linear hour; redundant with one-hot dummies or cyclical sine/cosine. Excluded to avoid multi-collinearity and linear hour boundary distortion. |
| 43 | `Local_Date` | `DASHBOARD_ONLY_METADATA` | **No** | No | 0 (0.0%) | High-cardinality spatial/calendar metadata or partition indicator for dashboard display. Retained for dashboard filtering and GIS maps; excluded from baseline tree/linear model. |
| 44 | `Local_Hour_Sin` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 45 | `Local_Hour_Cos` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 46 | `Is_Local_Peak_Hour` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 47 | `Day_Of_Week` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 48 | `Signal_Strength_dBm_lag_1` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 1800 (13.3%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Intentional nulls on Network Gateway rows (10.0%) plus warmup nulls on lag/delta. |
| 49 | `Signal_Strength_dBm_lag_2` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 2250 (16.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Intentional nulls on Network Gateway rows (10.0%) plus warmup nulls on lag/delta. |
| 50 | `Signal_Strength_dBm_delta_1` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 1800 (13.3%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Intentional nulls on Network Gateway rows (10.0%) plus warmup nulls on lag/delta. |
| 51 | `Latency_ms_lag_1` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 52 | `Latency_ms_lag_2` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 1000 (7.4%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 53 | `Latency_ms_delta_1` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 54 | `Packet_Loss_pct_lag_1` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 55 | `Packet_Loss_pct_lag_2` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 1000 (7.4%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 56 | `Packet_Loss_pct_delta_1` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 57 | `Throughput_Mbps_lag_1` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 58 | `Throughput_Mbps_lag_2` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 1000 (7.4%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 59 | `Throughput_Mbps_delta_1` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 60 | `Connected_Users_lag_1` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 61 | `Connected_Users_lag_2` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 1000 (7.4%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 62 | `Connected_Users_delta_1` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 63 | `Traffic_Load_pct_lag_1` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 64 | `Traffic_Load_pct_lag_2` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 1000 (7.4%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 65 | `Traffic_Load_pct_delta_1` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 66 | `Call_Drop_Rate_pct_lag_1` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 67 | `Call_Drop_Rate_pct_lag_2` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 1000 (7.4%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 68 | `Call_Drop_Rate_pct_delta_1` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 69 | `Resource_Utilization_pct_lag_1` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 70 | `Resource_Utilization_pct_lag_2` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 1000 (7.4%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 71 | `Resource_Utilization_pct_delta_1` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 72 | `Latency_ms_roll_mean_3` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 73 | `Latency_ms_roll_std_3` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 1000 (7.4%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 74 | `Packet_Loss_pct_roll_mean_3` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 75 | `Packet_Loss_pct_roll_std_3` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 1000 (7.4%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 76 | `Throughput_Mbps_roll_mean_3` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 77 | `Throughput_Mbps_roll_std_3` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 1000 (7.4%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 78 | `Connected_Users_roll_mean_3` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 79 | `Connected_Users_roll_std_3` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 1000 (7.4%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 80 | `Traffic_Load_pct_roll_mean_3` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 81 | `Traffic_Load_pct_roll_std_3` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 1000 (7.4%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 82 | `Call_Drop_Rate_pct_roll_mean_3` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 83 | `Call_Drop_Rate_pct_roll_std_3` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 1000 (7.4%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 84 | `Resource_Utilization_pct_roll_mean_3` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 500 (3.7%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 85 | `Resource_Utilization_pct_roll_std_3` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 1000 (7.4%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Backward-only dynamic feature; contains warmup nulls at t=0 or t=1. |
| 86 | `Asset_Type_Base Station` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 87 | `Asset_Type_Macro Cell Tower` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 88 | `Asset_Type_Network Gateway` | `NEEDS_REVIEW` | **No** | No | 0 (0.0%) | One-hot dummy for Network Gateway; perfectly collinear with Is_Network_Gateway (r=1.0). Recommend using Is_Network_Gateway as standard architectural feature and dropping this duplicate. |
| 89 | `Asset_Type_Small Cell` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 90 | `Technology_4G LTE` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 91 | `Technology_5G NR` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 92 | `Continent_Africa` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 93 | `Continent_Asia` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 94 | `Continent_Europe` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 95 | `Continent_North America` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 96 | `Continent_Oceania` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 97 | `Continent_South America` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 98 | `Region_APAC` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 99 | `Region_EMEA` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 100 | `Region_LATAM` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 101 | `Region_NA` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 102 | `Region_OCEANIA` | `ALLOWED_MODEL_INPUT` | **Yes** | No | 0 (0.0%) | Valid backward-looking telemetry, lag, delta, rolling statistic, cyclical time, or static dummy. Complete feature across all 13,500 modeling-ready rows. |
| 103 | `Split` | `DASHBOARD_ONLY_METADATA` | **No** | Yes (Partition boundary) | 0 (0.0%) | High-cardinality spatial/calendar metadata or partition indicator for dashboard display. Retained for dashboard filtering and GIS maps; excluded from baseline tree/linear model. |

---

## 3. Proposed Model-Input Feature Set (69 Features across 11 Groups)

The 69 approved features are organized into 11 coherent operational groups. All features are strictly backward-looking or static, with zero dependence on future time steps:

### 1. Current Telemetry Features (8)
| Feature Name | Description & Temporal Scope |
|---|---|
| `Signal_Strength_dBm` | Continuous radio signal strength (dBm). Intentionally NaN on Network Gateways. |
| `Latency_ms` | Continuous transport packet round-trip time in milliseconds. |
| `Packet_Loss_pct` | Continuous transport packet loss percentage (0-100%). |
| `Throughput_Mbps` | Continuous data transport throughput in Mbps. |
| `Connected_Users` | Integer active user connection load (0 for Gateways). |
| `Traffic_Load_pct` | Continuous capacity utilization percentage (0-100%). |
| `Call_Drop_Rate_pct` | Continuous cellular connection failure rate (0% for Gateways). |
| `Resource_Utilization_pct` | Continuous CPU/memory hardware utilization percentage (0-100%). |

### 2. Lag-1 Telemetry Features (8)
| Feature Name | Description & Temporal Scope |
|---|---|
| `Signal_Strength_dBm_lag_1` | Signal strength at previous observation (t-1, 6 hours prior). |
| `Latency_ms_lag_1` | Transport latency at previous observation (t-1). |
| `Packet_Loss_pct_lag_1` | Packet loss percentage at previous observation (t-1). |
| `Throughput_Mbps_lag_1` | Throughput at previous observation (t-1). |
| `Connected_Users_lag_1` | Connected users at previous observation (t-1). |
| `Traffic_Load_pct_lag_1` | Traffic load percentage at previous observation (t-1). |
| `Call_Drop_Rate_pct_lag_1` | Call drop rate at previous observation (t-1). |
| `Resource_Utilization_pct_lag_1` | Resource utilization percentage at previous observation (t-1). |

### 3. Lag-2 Telemetry Features (8)
| Feature Name | Description & Temporal Scope |
|---|---|
| `Signal_Strength_dBm_lag_2` | Signal strength 2 observations prior (t-2, 12 hours prior). |
| `Latency_ms_lag_2` | Transport latency 2 observations prior (t-2). |
| `Packet_Loss_pct_lag_2` | Packet loss percentage 2 observations prior (t-2). |
| `Throughput_Mbps_lag_2` | Throughput 2 observations prior (t-2). |
| `Connected_Users_lag_2` | Connected users 2 observations prior (t-2). |
| `Traffic_Load_pct_lag_2` | Traffic load percentage 2 observations prior (t-2). |
| `Call_Drop_Rate_pct_lag_2` | Call drop rate 2 observations prior (t-2). |
| `Resource_Utilization_pct_lag_2` | Resource utilization percentage 2 observations prior (t-2). |

### 4. Delta-1 Dynamics Features (8)
| Feature Name | Description & Temporal Scope |
|---|---|
| `Signal_Strength_dBm_delta_1` | 6-hour rate of change: Signal(t) - Signal(t-1). |
| `Latency_ms_delta_1` | 6-hour rate of change: Latency(t) - Latency(t-1). |
| `Packet_Loss_pct_delta_1` | 6-hour rate of change: Loss(t) - Loss(t-1). |
| `Throughput_Mbps_delta_1` | 6-hour rate of change: Throughput(t) - Throughput(t-1). |
| `Connected_Users_delta_1` | 6-hour rate of change: Users(t) - Users(t-1). |
| `Traffic_Load_pct_delta_1` | 6-hour rate of change: Load(t) - Load(t-1). |
| `Call_Drop_Rate_pct_delta_1` | 6-hour rate of change: DropRate(t) - DropRate(t-1). |
| `Resource_Utilization_pct_delta_1` | 6-hour rate of change: Utilization(t) - Utilization(t-1). |

### 5. Rolling Mean Features (7)
| Feature Name | Description & Temporal Scope |
|---|---|
| `Latency_ms_roll_mean_3` | 3-reading backward rolling mean over [t-2, t-1, t]. |
| `Packet_Loss_pct_roll_mean_3` | 3-reading backward rolling mean of packet loss. |
| `Throughput_Mbps_roll_mean_3` | 3-reading backward rolling mean of throughput. |
| `Connected_Users_roll_mean_3` | 3-reading backward rolling mean of connected users. |
| `Traffic_Load_pct_roll_mean_3` | 3-reading backward rolling mean of traffic load. |
| `Call_Drop_Rate_pct_roll_mean_3` | 3-reading backward rolling mean of call drop rate. |
| `Resource_Utilization_pct_roll_mean_3` | 3-reading backward rolling mean of resource utilization. |

### 6. Rolling Standard Deviation Features (7)
| Feature Name | Description & Temporal Scope |
|---|---|
| `Latency_ms_roll_std_3` | 3-reading backward rolling volatility/jitter of latency. |
| `Packet_Loss_pct_roll_std_3` | 3-reading backward rolling standard deviation of packet loss. |
| `Throughput_Mbps_roll_std_3` | 3-reading backward rolling standard deviation of throughput. |
| `Connected_Users_roll_std_3` | 3-reading backward rolling standard deviation of user load. |
| `Traffic_Load_pct_roll_std_3` | 3-reading backward rolling standard deviation of traffic load. |
| `Call_Drop_Rate_pct_roll_std_3` | 3-reading backward rolling standard deviation of call drop rate. |
| `Resource_Utilization_pct_roll_std_3` | 3-reading backward rolling standard deviation of resource utilization. |

### 7. Asset Context Features (3)
| Feature Name | Description & Temporal Scope |
|---|---|
| `Asset_Type_Base Station` | Binary one-hot dummy for Base Station site. |
| `Asset_Type_Macro Cell Tower` | Binary one-hot dummy for Macro Cell Tower site. |
| `Asset_Type_Small Cell` | Binary one-hot dummy for Small Cell site. (Note: Asset_Type_Network Gateway dropped to prevent collinearity with Is_Network_Gateway). |

### 8. Technology Context Features (2)
| Feature Name | Description & Temporal Scope |
|---|---|
| `Technology_4G LTE` | Binary one-hot dummy for 4G LTE deployment. |
| `Technology_5G NR` | Binary one-hot dummy for 5G NR deployment. |

### 9. Geographic Context Features (11)
| Feature Name | Description & Temporal Scope |
|---|---|
| `Continent_Africa` | Binary one-hot dummy for African continent. |
| `Continent_Asia` | Binary one-hot dummy for Asian continent. |
| `Continent_Europe` | Binary one-hot dummy for European continent. |
| `Continent_North America` | Binary one-hot dummy for North American continent. |
| `Continent_Oceania` | Binary one-hot dummy for Oceania continent. |
| `Continent_South America` | Binary one-hot dummy for South American continent. |
| `Region_APAC` | Binary one-hot dummy for Asia-Pacific business region. |
| `Region_EMEA` | Binary one-hot dummy for Europe, Middle East, and Africa region. |
| `Region_LATAM` | Binary one-hot dummy for Latin America region. |
| `Region_NA` | Binary one-hot dummy for North America region. |
| `Region_OCEANIA` | Binary one-hot dummy for Oceania region. |

### 10. Local-Time & Temporal Dynamics Features (6)
| Feature Name | Description & Temporal Scope |
|---|---|
| `Local_Hour_Sin` | Cyclical sine transformation of asset local solar hour: sin(2π · Local_Hour / 24). |
| `Local_Hour_Cos` | Cyclical cosine transformation of asset local solar hour: cos(2π · Local_Hour / 24). |
| `Is_Local_Peak_Hour` | Binary indicator (1 if local demand multiplier >= 1.15, 0 otherwise). |
| `UTC_Hour_Sin` | Cyclical sine transformation of scheduled UTC observation hour. |
| `UTC_Hour_Cos` | Cyclical cosine transformation of scheduled UTC observation hour. |
| `Day_Of_Week` | Integer day of week (0=Monday to 6=Sunday) capturing weekly traffic cycles. |

### 11. Gateway Indicator Feature (1)
| Feature Name | Description & Temporal Scope |
|---|---|
| `Is_Network_Gateway` | Binary indicator (1 if Network Gateway, 0 otherwise). Critical architectural indicator distinguishing transport routing nodes from cellular radio antennas. |

---

## 4. Final Forbidden Feature List (14 Features)

The following 14 columns from `processed_data/nexusnet_modeling_ready_dataset.csv` are strictly forbidden from appearing in any model feature matrix $X$:

| Column Name | Category | Leakage Risk Level | Fatal Leakage Description |
|---|---|:---:|---|
| `Incident_Active` | `FORBIDDEN_LEAKAGE_FEATURE` | **FATAL** | Directly encodes whether an asset is incident-active at observation time t. Feeding this feature trivially reveals current incident state, completely bypassing the degradation dynamics the model is intended to learn. |
| `Incident_ID` | `FORBIDDEN_LEAKAGE_FEATURE` | **FATAL** | Synthetic episode boundary identifier (e.g. INC-00001). Null for all non-incident observations; non-null values directly identify active incidents. |
| `Incident_Cause` | `FORBIDDEN_LEAKAGE_FEATURE` | **FATAL** | Ground-truth simulated incident cause. In Stage 2 Task 4, this is evaluated as a target on incident-active rows, but must never be used as an input feature for degradation prediction. |
| `Incident_Severity` | `FORBIDDEN_LEAKAGE_FEATURE` | **FATAL** | Direct generator-assigned severity category (Minor, Major, Critical). Exposes ground-truth incident magnitude and presence. |
| `Priority_Score` | `FORBIDDEN_LEAKAGE_FEATURE` | **FATAL** | Composite triage score calculated using ground-truth severity (0.45 * Severity_Score + ...). Direct mathematical leak of incident severity. |
| `Recommended_Action_Category` | `FORBIDDEN_LEAKAGE_FEATURE` | **FATAL** | Prescriptive action category derived directly from ground-truth cause and incident state (e.g. Capacity_Investigation, Backhaul_Investigation). |
| `Recommended_Action` | `FORBIDDEN_LEAKAGE_FEATURE` | **FATAL** | Prescriptive recommendation text generated from ground-truth simulation events. |
| `Recommended_Urgency` | `FORBIDDEN_LEAKAGE_FEATURE` | **FATAL** | Triage urgency rating (Low, Medium, High, Critical) derived from ground-truth severity and priority score. |
| `Resolution_Outcome` | `FORBIDDEN_LEAKAGE_FEATURE` | **FATAL (Future)** | Lifecycle resolution outcome (e.g. Resolved_After_Investigation, Auto_Recovered, Unresolved_Within_Observation_Window). Encodes future lifecycle events that happen after time t. |
| `Resolution_Success` | `FORBIDDEN_LEAKAGE_FEATURE` | **FATAL (Future)** | Binary indicator of whether simulated resolution criteria were met across the episode. Encodes future lifecycle information. |
| `Time_To_Recovery_Readings` | `FORBIDDEN_LEAKAGE_FEATURE` | **FATAL (Future)** | Counts observations until full recovery. Strictly future information unavailable at observation time t. |
| `Novel_Anomaly_Type` | `FORBIDDEN_LEAKAGE_FEATURE` | **FATAL** | Ground-truth synthetic anomaly category. Evaluated as target in secondary unsupervised tasks; must never be in X. |
| `Operating_Scenario` | `FORBIDDEN_LEAKAGE_FEATURE` | **HIGH** | Generator-assigned scenario label (Normal_Operation, High_Demand, Low_Demand, Traffic_Surge, Incident_Recovery, Maintenance_Window). Direct proxy for incident and traffic state. |
| `Scenario_Description` | `FORBIDDEN_LEAKAGE_FEATURE` | **HIGH** | Text description of the synthetic generator operating scenario. |

---

## 5. Dashboard-Only Metadata Feature List

The following columns provide vital context for operator user interfaces, map visualizations, and temporal indexing, but must be excluded from model training inputs:

| Metadata Field | Purpose on Operator Dashboard | Reason for Exclusion from Model Input Feature Matrix |
|---|---|---|
| `Asset_ID` | Primary asset key for search, drill-down, and ticket linking. | High-cardinality discrete identifier (500 distinct values). Including in tree/linear models causes identity memorization rather than generalized learning. |
| `Timestamp` | Chronological axis for time-series charts and event logging. | Raw datetime string. Cannot be used directly; cyclical hour and day-of-week features properly represent time dynamics. |
| `Latitude` | Plotting cell towers and gateways on GIS maps. | 500 continuous spatial coordinates. Decision trees split on raw coordinates, memorizing geographical bounding boxes rather than telemetry patterns. |
| `Longitude` | Plotting cell towers and gateways on GIS maps. | 499 continuous spatial coordinates. Same spatial memorization risk as Latitude. Regional one-hot dummies capture macro location. |
| `City` | Regional filtering and metropolitan site grouping. | High cardinality (43 distinct cities). Adding 43 sparse one-hot columns causes sparse-split overfitting with few assets per city. |
| `Country` | National filtering and regulatory grouping. | High cardinality (34 distinct countries). Sparse per country; redundant with regional and continental features. |
| `Local_Timezone` | Displaying local operational time on operator console. | 39 distinct IANA timezone strings. Local human activity cycle is already captured by `Local_Hour_Sin`, `Local_Hour_Cos`, and `Is_Local_Peak_Hour`. |
| `Local_Date` | Displaying calendar date in asset local timezone. | High-cardinality discrete date string. Redundant with `Day_Of_Week` and partition logic. |
| `Split` | Partition routing for Train, Validation, and Test sets. | Data partition label. Never permitted as a feature. |
| `Asset_Type` | Human-readable asset classification on dashboard. | Raw categorical string. Redundant with one-hot encoded binary dummies (`Asset_Type_*`). |
| `Technology` | Displaying 4G/5G deployment on dashboard. | Raw categorical string. Redundant with `Technology_4G LTE` and `Technology_5G NR`. |
| `Continent` | Global continental filter on dashboard. | Raw categorical string. Redundant with `Continent_*` dummies. |
| `Region` | Global telecom region filter on dashboard. | Raw categorical string. Redundant with `Region_*` dummies. |

---

## 6. Missing-Value & Incomplete-History Analysis

### 6.1 Missing Value Topology in Modeling-Ready Dataset (13,500 Rows)

Missing values in `processed_data/nexusnet_modeling_ready_dataset.csv` originate from exactly three distinct, well-defined mechanisms:

1. **Intentional Domain Missingness (Network Gateway Signal Strength):**
   - `Signal_Strength_dBm`: Exactly **1,350 nulls (10.00%)**.
   - All 1,350 nulls occur exclusively on Network Gateways ($50\text{ assets} \times 27\text{ modeling rows} = 1,350$).
   - Gateways are pure packet routing and transport aggregation nodes without radio antennas. This missingness is an architectural physical fact, not data loss.

2. **Lag-1 Warmup Missingness ($t=0$):**
   - Occurs on the very first scheduled observation (`2026-11-02 02:00:00 UTC`) across all 500 assets.
   - Exactly **500 nulls (3.70%)** on: all `_lag_1` columns, all `_delta_1` columns, and all `_roll_mean_3` columns.
   - On `Signal_Strength_dBm_lag_1` and `Signal_Strength_dBm_delta_1`, null count is $1,350 \text{ (gateway)} + 500 \text{ (t=0)} - 50 \text{ (gateway at t=0)} = \mathbf{1,800} \text{ (13.33%)}$.

3. **Lag-2 & Rolling Standard Deviation Warmup Missingness ($t=0, t=1$):**
   - Occurs on observation $t=0$ and observation $t=1$ (`2026-11-02 08:00:00 UTC`) across all 500 assets.
   - Exactly **1,000 nulls (7.41%)** on: all `_lag_2` columns and all `_roll_std_3` columns (rolling std requires at least 2 historical samples; at $t=1$, only 1 prior observation exists, yielding null std).
   - On `Signal_Strength_dBm_lag_2`, null count is $1,350 \text{ (gateway)} + 1,000 \text{ (t=0,1)} - 100 \text{ (gateway at t=0,1)} = \mathbf{2,250} \text{ (16.67%)}$.

4. **Zero Missing Values on Non-Lag/Non-Gateway Telemetry:**
   - All current telemetry columns (`Latency_ms`, `Packet_Loss_pct`, `Throughput_Mbps`, `Connected_Users`, `Traffic_Load_pct`, `Call_Drop_Rate_pct`, `Resource_Utilization_pct`), all cyclical time features, and all one-hot encoded static dummies have **0 missing values (0.00%)** across all 13,500 rows.

### 6.2 Incomplete-History Row Accounting

| Observation Index | Scheduled UTC Timestamp | Asset Count | Cumulative Rows | Available Historical Window | Missing Features |
|---|---|:---:|:---:|---|---|
| $t=0$ | `2026-11-02 02:00:00 UTC` | 500 | 500 | Zero prior readings | No Lag-1, Lag-2, Delta-1, Roll-Mean, Roll-Std |
| $t=1$ | `2026-11-02 08:00:00 UTC` | 500 | 1,000 | Exactly 1 prior reading | Has Lag-1, Delta-1, Roll-Mean. No Lag-2, Roll-Std |
| $t \ge 2$ | `2026-11-02 14:00:00 UTC` onwards | 500 | 12,500 | Full 3-reading window | **100% complete historical dynamics** |
| **Total Modeling Dataset** | Full Window ($t=0$ to $26$) | **500** | **13,500** | — | — |

If incomplete-history rows ($t=0, t=1$) are excluded:
- Rows dropped: Exactly **1,000 rows** (all located in the Training Split; zero validation or test rows affected).
- Remaining modeling rows: Exactly **12,500 rows**.
- Clean Split breakdown after incomplete-history filtering:
  - **Training Split ($t=2$ to $15$):** 7,000 rows (down from 8,000)
  - **Validation Split ($t=16$ to $19$):** 2,000 rows (100% complete)
  - **Test Split ($t=20$ to $26$):** 3,500 rows (100% complete)

---

## 7. Strategic Engineering Proposals

### 7.1 Proposed Missing-Value Strategy

#### A. Network Gateway Signal Strength Handling
1. **Feature Retention:** Retain `Signal_Strength_dBm` as a continuous model input feature and `Is_Network_Gateway` as a binary architectural feature.
2. **Algorithm-Specific Execution:**
   - **`HistGradientBoostingClassifier`:** Retain `Signal_Strength_dBm = NaN` natively. Scikit-learn's histogram gradient boosting builds dedicated missing-value split paths during tree construction, routing NaNs to whichever branch minimizes log-loss. Combined with `Is_Network_Gateway = 1`, the tree cleanly isolates gateway backhaul routing dynamics from cellular radio fades.
   - **`LogisticRegression`:** Impute missing `Signal_Strength_dBm` on gateway rows using the **median of non-gateway assets computed strictly on the Training split**:
     $$\text{Signal\_Imputed} = \text{Median}(\{ \text{Signal}_{i,t} \mid \text{Asset\_Type}_i \neq \text{'Network Gateway'}, t \in \text{Train} \})$$
     Paired with `Is_Network_Gateway`, the linear model learns an offset coefficient specifically for gateways while preventing synthetic constant distortion (e.g. avoiding arbitrary values like -125 dBm).

#### B. Incomplete-History Tradeoff & Strategy Selection

| Strategy | Methodology | Advantages | Disadvantages | Recommendation |
|---|---|---|---|:---:|
| **Strategy 1: Complete-Case Filtering** | Drop the 1,000 warmup rows ($t=0, t=1$) from the training set, training only on rows with full 3-reading history (12,500 rows total; 7,000 train). | • 100% genuine historical telemetry.<br>• Zero artificial imputation distortion.<br>• Cleanest baseline comparison between linear and tree models. | • Cannot predict on the first 12 hours of a brand-new asset without a warmup policy. | **RECOMMENDED FOR FIRST MODEL** |
| **Strategy 2: Native Tree NaN / Warmup Imputation** | Retain all 13,500 rows. Use native NaN handling in `HistGradientBoostingClassifier` or backward-fill $t=0$ lags with $t=0$ values ($\Delta = 0$). | • Maximizes sample size (13,500 rows).<br>• Allows immediate prediction on day-1 deployment. | • Artificially forces $\Delta=0$ and zero rolling variance during warmup, teaching model false stability. | Feasible for production inference warmup |

> [!TIP]
> **Recommendation for First NEXUSNET Model:** Adopt **Strategy 1 (Complete-Case Filtering)** for the initial baseline and tree model comparison. Because all 1,000 incomplete-history rows reside strictly in the Training partition, dropping them guarantees that models train only on valid 3-reading dynamics. The Validation set (2,000 rows) and Test set (3,500 rows) remain 100% intact and complete.

### 7.2 Proposed Categorical-Encoding Strategy

1. **One-Hot Encoded Categories (Approved for First Model):**
   - `Asset_Type`: Encoded into 3 active binary columns (`Asset_Type_Base Station`, `Asset_Type_Macro Cell Tower`, `Asset_Type_Small Cell`). Note: `Asset_Type_Network Gateway` is dropped as an input feature because it is collinear ($r=1.0$) with `Is_Network_Gateway`.
   - `Technology`: Encoded into 2 binary columns (`Technology_4G LTE`, `Technology_5G NR`).
   - `Continent`: Encoded into 6 binary columns (`Continent_Africa`, `Continent_Asia`, `Continent_Europe`, `Continent_North America`, `Continent_Oceania`, `Continent_South America`).
   - `Region`: Encoded into 5 binary columns (`Region_APAC`, `Region_EMEA`, `Region_LATAM`, `Region_NA`, `Region_OCEANIA`).

2. **Omission of City and Country in First Model:**
   - `City` (43 categories) and `Country` (34 categories) are **retained as `DASHBOARD_ONLY_METADATA`** and excluded from model inputs.
   - *Technical Justification:* Expanding City and Country would inject 77 high-cardinality sparse dummy columns. In a dataset of 500 assets, some cities contain only 5 or 7 sites. Including city-level dummies encourages tree models to split on specific city names (memorizing local noise) rather than learning generalized telemetry degradation dynamics. Macro-geography is already represented by Region and Continent.

### 7.3 Proposed Scaling Strategy

1. **Models Requiring Feature Scaling:**
   - `LogisticRegression` (Baseline): **Mandatory.** Regularized logistic regression solves an $L_2$-penalized optimization problem. Features operate on drastically different physical scales (e.g. `Latency_ms` up to 800 ms vs `Packet_Loss_pct` 0-100% vs `Connected_Users` up to 13,000 vs binary dummies 0/1). Without standardization, large-magnitude features dominate the penalty.
2. **Models Invariant to Feature Scaling:**
   - `HistGradientBoostingClassifier` and `RandomForestClassifier`: **Not Required.** Decision trees split on single-feature rank order and are invariant to monotonic transformations.
3. **Strict Transductive Leakage Rule:**
   - `StandardScaler` must be fitted **strictly on the Training Sub-Split** ($t \in [0, 15]$ or $[2, 15]$).
   - Validation and Test partitions must be transformed using the training-fitted mean and standard deviation. Zero validation or test data may enter the scaler.

### 7.4 Proposed Chronological Split Strategy

1. **Partition Timeline:**
   - **Training Set:** `2026-11-02 02:00:00` to `2026-11-05 20:00:00 UTC` (Observations $t=0$ to $15$, 8,000 rows; 7,000 rows if warmup rows filtered).
   - **Validation Set:** `2026-11-06 02:00:00` to `2026-11-06 20:00:00 UTC` (Observations $t=16$ to $19$, exactly 2,000 rows).
   - **Test Set:** `2026-11-07 02:00:00` to `2026-11-08 14:00:00 UTC` (Observations $t=20$ to $26$, exactly 3,500 rows).
2. **Strict Protocol Safeguards:**
   - Zero time-shuffling. All splits are strictly chronological.
   - The same asset's future readings are never seen during training.
   - Final observation boundary nulls ($t=27$, 500 rows) are excluded from supervised evaluation.
   - **Generalization Caveat:** The test set evaluates temporal generalization on known assets over future time, not cross-asset generalization to unobserved cell sites.

---

## 8. Leakage Audit Checklist (18 Items)

The 18-point leakage checklist was verified against the proposed feature selection plan:

| Check # | Leakage Audit Verification Item | Audit Result | Status |
|---|---|---|:---:|
| LC-01 | No GT_ column in model inputs | GT_Degradation_Next_6h is strictly in y; GT_Incident_Next_6h and GT_Novel_Anomaly are excluded from X. | `PASS` |
| LC-02 | No Incident_Active in model inputs | Incident_Active is classified as FORBIDDEN_LEAKAGE_FEATURE and completely excluded. | `PASS` |
| LC-03 | No Incident_ID in model inputs | Incident_ID is classified as FORBIDDEN_LEAKAGE_FEATURE and completely excluded. | `PASS` |
| LC-04 | No Incident_Cause in model inputs | Incident_Cause is classified as FORBIDDEN_LEAKAGE_FEATURE and completely excluded from degradation X. | `PASS` |
| LC-05 | No Incident_Severity in model inputs | Incident_Severity is classified as FORBIDDEN_LEAKAGE_FEATURE and completely excluded. | `PASS` |
| LC-06 | No Priority_Score in model inputs | Priority_Score is classified as FORBIDDEN_LEAKAGE_FEATURE and completely excluded. | `PASS` |
| LC-07 | No recommendation field in model inputs | Recommended_Action, Category, and Urgency are all classified as FORBIDDEN and excluded. | `PASS` |
| LC-08 | No resolution field in model inputs | Resolution_Outcome, Success, and Time_To_Recovery are classified as FORBIDDEN and excluded. | `PASS` |
| LC-09 | No scenario field in model inputs | Operating_Scenario and Scenario_Description are classified as FORBIDDEN and excluded. | `PASS` |
| LC-10 | No local timezone in model inputs | Local_Timezone string is classified as DASHBOARD_ONLY_METADATA and excluded. | `PASS` |
| LC-11 | No future-derived feature in model inputs | All 69 allowed features are strictly backward-looking (lags, deltas, rolling past readings). | `PASS` |
| LC-12 | No raw Timestamp in model inputs | Raw Timestamp is classified as IDENTIFIER_OR_TIMESTAMP and excluded. | `PASS` |
| LC-13 | No Asset_ID in model inputs | Asset_ID is classified as IDENTIFIER_OR_TIMESTAMP and excluded. | `PASS` |
| LC-14 | No centered rolling window | All rolling mean/std features use strictly backward-looking shift(1) rolling windows [t-2, t-1, t]. | `PASS` |
| LC-15 | No future-based lag feature | All lag features are strictly backward (t-1, t-2). Zero future lead features exist. | `PASS` |
| LC-16 | No scaler fitted on validation or test data | Scalers and imputers are specified to fit strictly on the Training sub-split. | `PASS` |
| LC-17 | No threshold selected using test labels | Probability decision thresholds are specified to be selected strictly on Validation data. | `PASS` |
| LC-18 | No model hyperparameter tuned using test labels | Hyperparameter tuning and candidate model selection are restricted strictly to Validation data. | `PASS` |

---

## 9. Assumptions Requiring User Approval

The following engineering assumptions are documented for explicit user sign-off prior to generating modeling partitions and training models:

1. **Incomplete-History Warmup Policy:** We propose dropping the 1,000 warmup rows ($t=0, t=1$) from the training set so the first model trains purely on valid 3-reading dynamics (7,000 train rows, 2,000 validation rows, 3,500 test rows).
2. **Gateway Dummy Collinearity Resolution:** We propose dropping `Asset_Type_Network Gateway` from the candidate input list in favor of `Is_Network_Gateway` to eliminate exact collinearity ($r=1.0$).
3. **Omission of City & Country Dummies:** We propose excluding City (43) and Country (34) one-hot columns from the baseline feature set to avoid sparse overfitting, relying on Region (5) and Continent (6).
4. **Imputation Policy for Logistic Regression:** We propose imputing missing `Signal_Strength_dBm` for linear models using the training non-gateway median paired with `Is_Network_Gateway`, while retaining NaNs natively for `HistGradientBoostingClassifier`.

---

## 10. Audit Governance Sign-Off & Next Steps

- **Audit Deliverables Produced:**
  1. [nexusnet_feature_audit_report.md](file:///c:/Users/Arham/Downloads/DSA%20CP%20DATASET/nexusnet_feature_audit_report.md) (this comprehensive report)
  2. [nexusnet_feature_audit_summary.csv](file:///c:/Users/Arham/Downloads/DSA%20CP%20DATASET/nexusnet_feature_audit_summary.csv) (103-row machine-readable summary table)
- **Strict Holdout Status:** Execution has stopped. No split files (`X_train.csv`, `y_train.csv`) have been written, and no models have been trained. We await your explicit approval to proceed to dataset partition generation and model training.
