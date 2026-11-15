# NEXUSNET Stage 2.2 — Baseline Model Training and Validation Report

**System:** NEXUSNET: AI-Powered Telecom Network Intelligence and Decision-Support System  
**Task:** Primary Binary Classification — Future Degradation Prediction (`GT_Degradation_Next_6h`)  
**Status:** Completed Validation & Model Selection — **Awaiting User Approval for Final Test Evaluation**  
**Audit Timestamp:** 2026-11-12 16:23:08 UTC  

---

> [!IMPORTANT]
> **Synthetic Simulation Notice & Non-Operational Disclaimer**  
> This dataset and baseline modeling pipeline represent a controlled synthetic simulation designed to evaluate predictive network telemetry intelligence. It is not derived from real-world mobile telecom subscriber or carrier traffic. High or low benchmark metrics do not establish actual production telecom reliability, and model predictions do not automatically remediate or repair physical cell tower or gateway faults.

---

## 1. Executive Summary & Model Selection

In Stage 2.2, two candidate baseline architectures were trained on the 7,000-row training set and rigorously evaluated on the 2,000-row validation set:
1. **HistGradientBoostingClassifier** (Tree-based ensemble with native NaN handling, unscaled).
2. **Logistic Regression** (Linear baseline with training-only non-gateway median imputation and standard scaling).

### Final Model Selection
* **Selected Model:** **`HistGradientBoostingClassifier`**
* **Selected Decision Threshold:** **`0.50`**
* **Validation PR-AUC (Average Precision):** **`0.4292`** (vs. Logistic Regression `0.2907`, a **+47.6% relative improvement**)
* **Validation ROC-AUC:** **`0.7682`** (vs. Logistic Regression `0.7541`)
* **Validation F1-Score at Selected Threshold:** **`0.5076`** (vs. Logistic Regression default `0.3065` and tuned `0.4237`)
* **Validation Precision / Recall:** **51.28% Precision** / **50.25% Recall** (100 True Positives, 95 False Positives, 99 False Negatives out of 199 actual degradations).
* **Operational Triage Rationale:** In an operator triage workflow, the balanced threshold of `0.50` flags **195 total assets** (extremely close to the ground truth count of 199), cutting false alarms down to 95—an **83.6% reduction in operator alert fatigue** compared to Logistic Regression at 0.50 (which triggered 580 false alarms).

---

## 2. Dataset Partitioning & Scope

The modeling pipeline utilized strictly the model-ready dataset files generated in Stage 2.1:

| Dataset File | Role | Date Range (UTC) | Rows | Columns | Link |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **`X_train.csv`** | Training Feature Matrix | 2026-11-02 14:00 to 2026-11-05 20:00 | 7,000 | 69 | [X_train.csv](file:///c:/Users/Arham/Downloads/DSA CP DATASET/X_train.csv) |
| **`y_train.csv`** | Training Target (`GT_Degradation_Next_6h`) | 2026-11-02 14:00 to 2026-11-05 20:00 | 7,000 | 1 | [y_train.csv](file:///c:/Users/Arham/Downloads/DSA CP DATASET/y_train.csv) |
| **`X_validation.csv`** | Validation Feature Matrix | 2026-11-06 02:00 to 2026-11-06 20:00 | 2,000 | 69 | [X_validation.csv](file:///c:/Users/Arham/Downloads/DSA CP DATASET/X_validation.csv) |
| **`y_validation.csv`** | Validation Target (`GT_Degradation_Next_6h`) | 2026-11-06 02:00 to 2026-11-06 20:00 | 2,000 | 1 | [y_validation.csv](file:///c:/Users/Arham/Downloads/DSA CP DATASET/y_validation.csv) |
| **`X_test.csv`** | Test Feature Matrix *(Untouched)* | 2026-11-07 02:00 to 2026-11-08 14:00 | 3,500 | 69 | [X_test.csv](file:///c:/Users/Arham/Downloads/DSA CP DATASET/X_test.csv) |
| **`y_test.csv`** | Test Target *(Untouched)* | 2026-11-07 02:00 to 2026-11-08 14:00 | 3,500 | 1 | [y_test.csv](file:///c:/Users/Arham/Downloads/DSA CP DATASET/y_test.csv) |

### Target Class Distribution Across Splits
The target is strictly binary (`1` = Incident-Active in next 6h, `0` = Stable/Normal):

* **Training Set:** 6,161 Negatives (88.01%), 839 Positives (11.99%), Total: 7,000
* **Validation Set:** 1,801 Negatives (90.05%), 199 Positives (9.95%), Total: 2,000
* **Test Set:** 3,106 Negatives (88.74%), 394 Positives (11.26%), Total: 3,500 *(Unseen, awaiting final evaluation)*

---

## 3. Feature Breakdown (69 Features)

All input matrices share an identical set of 69 features grouped into 11 functional categories:
1. **Current Telemetry (8):** `Signal_Strength_dBm`, `Latency_ms`, `Packet_Loss_pct`, `Throughput_Mbps`, `Connected_Users`, `Traffic_Load_pct`, `Call_Drop_Rate_pct`, `Resource_Utilization_pct`
2. **Lag-1 Telemetry (8):** Metrics lagged by 1 scheduled observation ($t-1$, 6h prior)
3. **Lag-2 Telemetry (8):** Metrics lagged by 2 scheduled observations ($t-2$, 12h prior)
4. **Delta-1 Telemetry (8):** 6-hour rate of change $\Delta(t) = Metric(t) - Metric(t-1)$
5. **Rolling Mean (7):** Backward rolling mean over $[t-2, t-1, t]$ for non-signal metrics
6. **Rolling Std (7):** Backward rolling standard deviation over $[t-2, t-1, t]$ for non-signal metrics
7. **Asset Context Dummies (3):** `Asset_Type_Base Station`, `Asset_Type_Macro Cell Tower`, `Asset_Type_Small Cell`
8. **Technology Context Dummies (2):** `Technology_4G LTE`, `Technology_5G NR`
9. **Geographic Macro Context Dummies (11):** 6 Continents (`Africa`, `Asia`, `Europe`, `North America`, `Oceania`, `South America`) + 5 Regions (`APAC`, `EMEA`, `LATAM`, `NA`, `OCEANIA`)
10. **Local & Temporal Diurnal Dynamics (6):** `Local_Hour_Sin`, `Local_Hour_Cos`, `Is_Local_Peak_Hour`, `UTC_Hour_Sin`, `UTC_Hour_Cos`, `Day_Of_Week`
11. **Gateway Architectural Indicator (1):** `Is_Network_Gateway`

---

## 4. Leakage-Free Preprocessing Strategy

### Feature Categorization
* **Binary / One-Hot Encoded (18 features):** Asset types, technologies, continents, regions, `Is_Local_Peak_Hour`, `Is_Network_Gateway`.
* **Continuous Numeric (51 features):** Current telemetry, lags, deltas, rolling statistics, cyclical diurnal sin/cos components, and day of week.

### Missing Value Audit & Handling
* **Missing Value Topology:** Exactly 4 features (`Signal_Strength_dBm`, `Signal_Strength_dBm_lag_1`, `Signal_Strength_dBm_lag_2`, `Signal_Strength_dBm_delta_1`) contain missing values.
* **Gateway Exclusivity:** Missing values occur **strictly and exclusively on Network Gateway rows** (700 rows in Train, 200 rows in Validation, 350 rows in Test). Network Gateways are core packet-routing nodes with optical backhaul and have no cellular RF antennas. All non-gateway rows have **0 missing values (100% complete)**.

### Model-Specific Preprocessing
1. **For HistGradientBoostingClassifier:**
   * **Imputation:** None. Raw `np.nan` values are retained natively. The decision tree builder learns optimal missing-value routing splits during training.
   * **Scaling:** None. Tree-based partitioning is invariant to monotonic feature scaling.
2. **For Logistic Regression:**
   * **Imputation:** Missing signal strength values are imputed using the **median of non-gateway training rows only**:
     * `Signal_Strength_dBm`: `-89.22 dBm`
     * `Signal_Strength_dBm_lag_1`: `-89.19 dBm`
     * `Signal_Strength_dBm_lag_2`: `-89.23 dBm`
     * `Signal_Strength_dBm_delta_1`: `-0.07 dBm`
   * **Scaling:** `StandardScaler` fitted strictly on the 51 numeric features of the training set (`X_train`), and applied to validation data. The 18 binary indicator features were passed through unscaled to preserve indicator interpretability.

---

## 5. Model Architecture & Hyperparameters

Both models were initialized with reproducible seeds and inverse-frequency class weighting to counteract the ~88:12 class imbalance:

```python
# Model 1: Linear Baseline
LogisticRegression(
    class_weight='balanced',
    max_iter=1000,
    random_state=42
)

# Model 2: Tree Ensemble Baseline
HistGradientBoostingClassifier(
    class_weight='balanced',
    random_state=42
)
```

---

## 6. Validation Performance & Model Comparison

Validation evaluation was conducted on the 2,000 validation records ($t = 16$ to $19$, November 6, 2026 UTC) containing 199 actual incident onsets/degradations.

### Model Comparison Table (Validation Set)

| Model Name | Preprocessing Pipeline | Threshold | Precision | Recall | F1-Score | PR-AUC | ROC-AUC | Pred. Pos | TP | FP | FN | TN | Status |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **HistGradientBoostingClassifier** | Native NaNs (Unscaled) | **0.50** | **0.5128** | **0.5025** | **0.5076** | **0.4292** | **0.7682** | **195** | **100** | **95** | **99** | **1706** | **SELECTED** |
| **Logistic Regression (Default)** | Non-GW Median + StandardScaler | 0.50 | 0.1956 | 0.7085 | 0.3065 | 0.2907 | 0.7541 | 721 | 141 | 580 | 58 | 1221 | Baseline |
| **Logistic Regression (Tuned)** | Non-GW Median + StandardScaler | 0.75 | 0.4839 | 0.3769 | 0.4237 | 0.2907 | 0.7541 | 155 | 75 | 80 | 124 | 1721 | Tuned Linear |

File Reference: [nexusnet_model_comparison_summary.csv](file:///c:/Users/Arham/Downloads/DSA CP DATASET/nexusnet_model_comparison_summary.csv)

---

## 7. Decision Threshold Analysis

To determine the optimal operating point for NOC operator triage, a systematic threshold sweep from $\tau = 0.10$ to $0.90$ (step 0.05) was conducted strictly on the validation set.

### HistGradientBoostingClassifier Threshold Sweep

| Threshold ($\tau$) | Precision | Recall | F1-Score | Predicted Positives | True Positives (TP) | False Positives (FP) | False Negatives (FN) | True Negatives (TN) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 0.10 | 0.1311 | 0.8241 | 0.2262 | 1,251 | 164 | 1,087 | 35 | 714 |
| 0.15 | 0.1687 | 0.7588 | 0.2761 | 895 | 151 | 744 | 48 | 1,057 |
| 0.20 | 0.2168 | 0.6985 | 0.3310 | 641 | 139 | 502 | 60 | 1,299 |
| 0.25 | 0.2587 | 0.6332 | 0.3673 | 487 | 126 | 361 | 73 | 1,440 |
| 0.30 | 0.3245 | 0.6131 | 0.4243 | 376 | 122 | 254 | 77 | 1,547 |
| 0.35 | 0.3774 | 0.5879 | 0.4597 | 310 | 117 | 193 | 82 | 1,608 |
| 0.40 | 0.4324 | 0.5628 | 0.4891 | 259 | 112 | 147 | 87 | 1,654 |
| 0.45 | 0.4732 | 0.5327 | 0.5012 | 224 | 106 | 118 | 93 | 1,683 |
| **0.50 (Selected)** | **0.5128** | **0.5025** | **0.5076** | **195** | **100** | **95** | **99** | **1,706** |
| 0.55 | 0.5471 | 0.4673 | 0.5041 | 170 | 93 | 77 | 106 | 1,724 |
| 0.60 | 0.5878 | 0.4372 | 0.5014 | 148 | 87 | 61 | 112 | 1,740 |
| 0.65 | 0.6107 | 0.4020 | 0.4848 | 131 | 80 | 51 | 119 | 1,750 |
| 0.70 | 0.6339 | 0.3568 | 0.4566 | 112 | 71 | 41 | 128 | 1,760 |
| 0.75 | 0.6598 | 0.3216 | 0.4324 | 97 | 64 | 33 | 135 | 1,768 |
| 0.80 | 0.6667 | 0.2814 | 0.3958 | 84 | 56 | 28 | 143 | 1,773 |
| 0.85 | 0.6522 | 0.2261 | 0.3358 | 69 | 45 | 24 | 154 | 1,777 |
| 0.90 | 0.6596 | 0.1558 | 0.2520 | 47 | 31 | 16 | 168 | 1,785 |

File Reference: [nexusnet_validation_threshold_analysis.csv](file:///c:/Users/Arham/Downloads/DSA CP DATASET/nexusnet_validation_threshold_analysis.csv)

### Operational Triage Analysis & Trade-Offs
1. **The Peak Harmonic Point ($\tau = 0.50$):**
   * Achieves the highest F1-score (**0.5076**).
   * Generates **195 alert dispatches**, matching the true operational fault volume (199 actual incidents) with minimal dispatch discrepancy.
   * Yields **51.28% Precision** (more than 1 in 2 dispatched alerts is a confirmed incident) and **50.25% Recall**.
2. **Early Warning / High Recall Alternative ($\tau = 0.45$):**
   * Yields **53.27% Recall** with **47.32% Precision** (F1 = 0.5012, 224 predicted positives, 118 FP, 93 FN).
   * Useful if NOC operators prioritize catching slightly more incidents at the cost of 23 additional false alarms.
3. **High-Confidence Triage Alternative ($\tau = 0.60$):**
   * Yields **58.78% Precision** with **43.72% Recall** (F1 = 0.5014, 148 predicted positives, 61 FP, 112 FN).
   * Reduces false alarms by 35.8% (from 95 to 61) for constrained field teams.
4. **Recommendation:** Threshold **`0.50`** provides the most defensible baseline for automated decision support, avoiding severe alert fatigue while capturing half of all upcoming network degradations 6 hours in advance.

---

## 8. Artifacts & Reproducibility Inventory

The following reproducible artifacts have been generated and serialized:

1. **`models/hist_gradient_boosting_model.joblib`**: Serialized trained tree ensemble baseline. [hist_gradient_boosting_model.joblib](file:///c:/Users/Arham/Downloads/DSA CP DATASET/models/hist_gradient_boosting_model.joblib)
2. **`models/logistic_regression_model.joblib`**: Serialized trained linear baseline model. [logistic_regression_model.joblib](file:///c:/Users/Arham/Downloads/DSA CP DATASET/models/logistic_regression_model.joblib)
3. **`models/logistic_preprocessor.joblib`**: Serialized dictionary containing training-set non-gateway medians, fitted `StandardScaler`, and column indices. [logistic_preprocessor.joblib](file:///c:/Users/Arham/Downloads/DSA CP DATASET/models/logistic_preprocessor.joblib)
4. **`models/baseline_metadata.json`**: Complete pipeline metadata, hyperparameter configuration, feature list, and validation metrics. [baseline_metadata.json](file:///c:/Users/Arham/Downloads/DSA CP DATASET/models/baseline_metadata.json)
5. **`nexusnet_validation_predictions.csv`**: Record-level validation predictions (2,000 rows) with Asset IDs, Timestamps, actual labels, and predicted probability scores from both models. [nexusnet_validation_predictions.csv](file:///c:/Users/Arham/Downloads/DSA CP DATASET/nexusnet_validation_predictions.csv)
6. **`nexusnet_validation_threshold_analysis.csv`**: Comprehensive 17-point threshold sweep table across both models. [nexusnet_validation_threshold_analysis.csv](file:///c:/Users/Arham/Downloads/DSA CP DATASET/nexusnet_validation_threshold_analysis.csv)
7. **`nexusnet_model_comparison_summary.csv`**: Side-by-side performance table. [nexusnet_model_comparison_summary.csv](file:///c:/Users/Arham/Downloads/DSA CP DATASET/nexusnet_model_comparison_summary.csv)

---

## 9. Baseline Limitations & Observations

1. **Baseline Model Simplicity:** Initial models were trained with default configurations without extensive hyperparameter optimization (e.g. tree depth, learning rate, minimum samples per leaf, regularizations).
2. **High Degradation Heterogeneity:** In the synthetic simulation, degradations stem from diverse simulated root causes (Hardware Failures, Optical Fiber Cuts, DDoS Floods, Software Bugs, Extreme Weather). A single universal tree ensemble must capture varied degradation signatures across 500 assets.
3. **Gateway Imputation Constraint for Linear Models:** Linear models require artificial geometric imputation for gateway signal strength, which distorts the parameter hyperplane and causes elevated false alarm rates. Tree ensembles overcome this constraint through native NaN branch routing.
4. **Class Imbalance:** Despite balanced class weighting, predicting rare 6-hour future inflections (10–12% base rate) remains challenging and naturally bounds the precision-recall envelope.

---

## 10. Strict Pre-Test Evaluation Gate

> [!CAUTION]
> **Statement of Zero Test Evaluation:**  
> In compliance with strict leakage prevention rules, **the test partition (`X_test.csv`, `y_test.csv`) has not been evaluated, predicted upon, or touched**. No test probability scores or test performance metrics have been computed or stored.  
>  
> Final test set evaluation will be performed exactly once upon user approval of the selected model (`HistGradientBoostingClassifier`) and threshold (`0.50`).
