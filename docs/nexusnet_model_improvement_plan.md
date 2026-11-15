# NEXUSNET Stage 2.4 — Validation-Only Model Improvement Plan

**System:** NEXUSNET: AI-Powered Telecom Network Intelligence and Decision-Support System  
**Objective:** Formulate a rigorous, leakage-free improvement roadmap to enhance degradation recall while maintaining high operator triage precision.  
**Phase:** Stage 2.4 Design & Optimization Blueprint (Pre-Implementation)  
**Governance Gate:** **DESIGN ONLY — NO TRAINING OR TEST EVALUATION PERFORMED**  
**Author:** Antigravity AI Data & Machine Learning Engineering Team  
**Date:** 2026-11-12  

---

> [!IMPORTANT]
> **Governance Notice & Integrity Invariant**  
> 1. **Zero Test Re-Evaluation:** The test set (`X_test.csv`, `y_test.csv`) has been evaluated once in Stage 2.3. It will **not** be evaluated again, tuned against, retrained on, or used for model or threshold selection.  
> 2. **Synthetic Dataset Notice:** NEXUSNET is a controlled synthetic simulation of a globally distributed cellular and core network. Metrics and architectural strategies reflect simulation dynamics and do not prove real-world carrier performance.  
> 3. **Validation-Only Experimentation:** All proposed improvements (feature engineering, history adjustments, hyperparameter grid search, and threshold strategies) will be developed and benchmarked **strictly on the training and validation sets**.

---

## 1. Current Baseline Performance & Benchmark Summary

In Stage 2.2 and Stage 2.3, an initial baseline model (`HistGradientBoostingClassifier`, class-weighted, default tree depth, decision threshold $\tau = 0.50$) was trained on 7,000 training observations and evaluated across the validation and unseen test partitions.

### Baseline Performance Matrix

| Metric | Validation Set (2,000 rows) | Final Test Set (3,500 rows) | Operational Interpretation |
| :--- | :---: | :---: | :--- |
| **Precision** | **51.28%** | **51.93%** | ~52% of dispatched alerts correspond to true impending degradations. |
| **Recall** | **50.25%** | **44.42%** | Catches 175 of 394 future degradations on test (misses 219). |
| **F1-Score** | **0.5076** | **0.4788** | Balanced harmonic score at default $\tau = 0.50$. |
| **PR-AUC (Average Precision)** | **0.4292** | **0.4340** | Stable precision-recall trajectory across temporal boundaries. |
| **ROC-AUC** | **0.7682** | **0.7341** | Moderate discriminatory separation between classes. |
| **True Positives (TP)** | 100 | **175** | Proactive warning delivered 6 hours in advance. |
| **False Positives (FP)** | 95 | **162** | Spurious alert dispatches (low 5.2% false alarm rate on negatives). |
| **False Negatives (FN)** | 99 | **219** | **Major Operational Vulnerability: 219 missed degradations.** |
| **True Negatives (TN)** | 1,706 | **2,944** | Stable assets correctly unalerted. |

*File References:*
* Baseline Report: [nexusnet_baseline_model_report.md](file:///c:/Users/Arham/Downloads/DSA CP DATASET/nexusnet_baseline_model_report.md)
* Final Test Report: [nexusnet_test_evaluation_report.md](file:///c:/Users/Arham/Downloads/DSA CP DATASET/nexusnet_test_evaluation_report.md)
* Comparison Summary: [nexusnet_model_comparison_summary.csv](file:///c:/Users/Arham/Downloads/DSA CP DATASET/nexusnet_model_comparison_summary.csv)

---

## 2. Root Cause Analysis of Baseline Limitations

An error audit of validation predictions revealed two core reasons why the baseline model exhibits moderate recall (missing 99 validation degradations and 219 test degradations):

```
Validation Positives Distribution (y = 1, 199 actual degradations):
├── True Positives (100 rows):  High incipient signal (Mean Prob = 0.76)
└── False Negatives (99 rows):  Subtle incipient signal (Mean Prob = 0.22)
    ├── Near-Threshold FN (Prob 0.35 to 0.49): 17 rows (17.2%) -> Recoverable via threshold strategy
    └── Deep Sub-Threshold FN (Prob < 0.20):   60 rows (60.6%) -> Requires enhanced feature engineering
```

### Key Analytical Findings:
1. **The "Pre-Incident Incipient Stage" Problem:**  
   In our 6-hour predictive task ($t \to t+1$), assets experiencing an incident onset at $t+1$ often show only *mildly elevated* telemetry at time $t$. For example, validation False Negatives display a mean latency of $70.47\text{ ms}$, compared to $100.57\text{ ms}$ for True Positives and $57.49\text{ ms}$ for True Negatives. Because latency has not yet breached severe global thresholds, a tree model relying on absolute levels classifies them as normal.
2. **Lack of Asset-Specific Baseline Normalization:**  
   A Macro Cell Tower in a dense metropolitan area may normally operate at $75\text{ ms}$ latency with $85\%$ resource utilization during peak hours. Conversely, an isolated rural Base Station normally operates at $30\text{ ms}$ latency and $35\%$ utilization. For the rural tower, a jump to $65\text{ ms}$ represents a catastrophic $+3.5\sigma$ deviation, whereas to a global decision tree without baseline normalization, $65\text{ ms}$ appears completely benign.
3. **Limited Temporal Trend Horizon ($k=3$):**  
   The current model looks back only 2 lags (12 hours prior). Degradations caused by thermal throttling, memory leaks, or gradual optical fiber micro-bends develop over 18 to 24 hours. The current features fail to capture multi-cycle cumulative drift and acceleration.
4. **Absence of 24-Hour Diurnal Deseasonalization:**  
   Because cellular traffic exhibits strong 24-hour diurnal cyclicity, a reading taken at 14:00 UTC cannot be cleanly compared against 08:00 UTC without confounding daily usage peaks with genuine congestion. Comparing $t$ against $t-4$ (exactly 24 hours prior) directly isolates abnormal degradation from daily cyclical traffic.

---

## 3. Proposed Feature Engineering Improvements (100% Backward-Looking)

We propose augmenting the feature matrix with four categories of explainable, physically grounded features, computed strictly on backward windows $[t-k, \dots, t]$:

```mermaid
flowchart TD
    subgraph Raw Telemetry Stream
        T0["Current Reading t"]
        T1["Lag-1 (t-6h)"]
        T2["Lag-2 (t-12h)"]
        T3["Lag-3 (t-18h)"]
        T4["Lag-4 (t-24h)"]
    end

    subgraph Proposed Feature Engineering
        F1["Asset Baseline Z-Scores<br>(Normalized to Training Mean/Std)"]
        F2["24h Diurnal Delta<br>(t minus t-24h)"]
        F3["Telemetry Acceleration<br>(Δ1(t) minus Δ1(t-1))"]
        F4["Domain Interactions<br>(Congestion, Loss*Latency, User Load)"]
        F5["Rolling Min/Max & Trend Slopes<br>(4-reading backward window)"]
    end

    T0 & T1 & T2 & T3 & T4 --> F1 & F2 & F3 & F4 & F5
    F1 & F2 & F3 & F4 & F5 --> Model["Enhanced HistGradientBoosting"]
```

### A. Asset-Specific Baseline Normalization (Leakage-Free Z-Scores)
* **Mathematical Definition:**
  $$\mu_{\text{asset}} = \frac{1}{N_{\text{train}}} \sum_{i \in \text{train}} X_{i, \text{asset}}, \quad \sigma_{\text{asset}} = \sqrt{\frac{1}{N_{\text{train}}-1} \sum_{i \in \text{train}} (X_{i, \text{asset}} - \mu_{\text{asset}})^2}$$
  $$Z_{\text{telemetry}}(t) = \frac{X(t) - \mu_{\text{asset}}}{\sigma_{\text{asset}} + \epsilon}$$
* **Leakage-Prevention Invariant:** Asset mean $\mu$ and standard deviation $\sigma$ are calculated **strictly on training-period data ($t = 2$ to $15$)**. These fixed parameters are mapped forward to validation and test sets.
* **Target Telemetry:** `Latency_ms_zscore`, `Packet_Loss_pct_zscore`, `Resource_Utilization_pct_zscore`, `Throughput_Mbps_zscore`.
* **Value:** Immediately exposes when a low-baseline asset deviates abnormally from its own historical norm, even if absolute values remain below global alert thresholds.

### B. Extended Lags & 24-Hour Diurnal Delta Features
* **Lag-3 ($t-18\text{h}$) and Lag-4 ($t-24\text{h}$):** Captures multi-cycle telemetry evolution.
* **24-Hour Diurnal Differencing ($\Delta_{24\text{h}}$):**
  $$\Delta_{24\text{h}}X(t) = X(t) - X(t-4)$$
  Compares the asset at the exact same hour of the preceding day. A positive $\Delta_{24\text{h}}$ in latency or packet loss indicates anomalous underlying degradation independent of daily rush-hour patterns.

### C. Telemetry Acceleration (Second-Order Differencing)
* **Mathematical Definition:**
  $$\text{Accel}(t) = \Delta_1(t) - \Delta_1(t-1) = [X(t) - X(t-1)] - [X(t-1) - X(t-2)]$$
* **Domain Intuition:** Distinguishes steady linear traffic growth from exponential pre-incident runaway (e.g. buffer saturation or packet queue explosion).

### D. Rolling Extremes & Range Features (4-Reading Backward Window)
* **Rolling Max & Min:** Over $[t-3, t-2, t-1, t]$ (24 hours).
* **Rolling Range / Volatility:** $\text{Range}_4(t) = \text{RollMax}_4(t) - \text{RollMin}_4(t)$.
* **Current-to-Max Ratio:** $\frac{X(t)}{\text{RollMax}_4(t) + \epsilon}$ (identifies whether the asset is currently sitting at its 24-hour peak stress point).

### E. Meaningful Domain Interaction Features
To preserve tree interpretability, we restrict interactions to physically grounded telecom principles:
1. **`Congestion_Index`:** $\text{Traffic\_Load\_pct} \times \text{Resource\_Utilization\_pct} / 100$ (joint stress index).
2. **`Buffer_Pressure`:** $\text{Latency\_ms} \times \text{Packet\_Loss\_pct}$ (identifies queuing delays cascading into dropped packets).
3. **`Throughput_Per_User`:** $\frac{\text{Throughput\_Mbps}}{\text{Connected\_Users} + 1}$ (measures subscriber quality-of-experience degradation).
4. **`Drop_Utilization_Ratio`:** $\frac{\text{Call\_Drop\_Rate\_pct}}{\text{Resource\_Utilization\_pct} + 1}$ (identifies abnormal service drops occurring even at modest utilization, a hallmark of hardware faults).

---

## 4. History-Window Accounting & Partition Impact

Extending backward lags from $k=2$ (12 hours) to $k=4$ (24 hours) requires careful row accounting to prevent NaNs at the beginning of each asset's time series.

### Row Removal Trade-Off Analysis

| History Window | Lag Steps Required | Observations Removed per Asset | Total Train Rows Removed | Final Train Rows | Validation Rows | Test Rows | Total Supervised Rows |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Current Baseline ($k=3$)** | $t-1, t-2$ | 2 ($t=0, 1$) | 1,000 | **7,000** | **2,000** | **3,500** | **12,500** |
| **Proposed 24-Hour ($k=5$)** | $t-1, \dots, t-4$ | 4 ($t=0, 1, 2, 3$) | 2,000 | **6,000** | **2,000** | **3,500** | **11,500** |
| **Extended 36-Hour ($k=7$)** | $t-1, \dots, t-6$ | 6 ($t=0, \dots, 5$) | 3,000 | **5,000** | **2,000** | **3,500** | **10,500** |

### History Recommendation:
* **Adopt the 24-Hour History Window ($k=5$, 4 lag steps):**
  * Removing 4 warmup observations per asset ($500 \times 4 = 2,000$ rows) leaves **6,000 training rows** ($t=4$ to $15$, 12 full readings per asset).
  * **Zero Impact on Evaluation Partitions:** All removed rows are strictly at the beginning of the timeline ($t=0, 1, 2, 3$). Validation ($2,000$ rows) and Test ($3,500$ rows) remain **100% complete and unaffected**.
  * **6,000 rows** provides ample statistical power for training gradient boosted trees while unlocking critical 24-hour diurnal differencing ($\Delta_{24\text{h}}$).

---

## 5. Decision Threshold Strategy & Multi-Tier Operating Modes

Our validation threshold sweep demonstrates that decision threshold selection directly governs the balance between operator workload and incident detection:

```
Threshold Operating Trade-Off on Validation Set (199 Actual Incidents):
[τ = 0.35] Recall = 58.8%, Precision = 37.7%, Dispatched Alerts = 310 (High sensitivity, elevated FP)
[τ = 0.40] Recall = 56.3%, Precision = 43.2%, Dispatched Alerts = 259 (Balanced Surveillance)
[τ = 0.45] Recall = 53.3%, Precision = 47.3%, Dispatched Alerts = 224 (Optimal Operational Recall)
[τ = 0.50] Recall = 50.3%, Precision = 51.3%, Dispatched Alerts = 195 (Current Baseline)
[τ = 0.60] Recall = 43.7%, Precision = 58.8%, Dispatched Alerts = 148 (High Precision Triage)
```

### Proposed Two-Tier Operator Triage Architecture

To resolve the tension between high recall and alert fatigue, we propose deploying **two operational thresholds** rather than a single monolithic cut-off:

```mermaid
flowchart LR
    Prob["Predicted Probability P"]
    Prob -->|< 0.40| Normal["Normal Operation<br>(No Alert)"]
    Prob -->|0.40 ≤ P < 0.55| Watch["Tier 1: Proactive Monitoring Mode<br>(NOC Surveillance Watchlist)"]
    Prob -->|P ≥ 0.55| Action["Tier 2: High-Precision Mode<br>(Automated Dispatch & Prioritization)"]
```

| Operating Mode | Recommended Threshold | Validation Precision | Validation Recall | Operational Workflow & Workload Impact |
| :--- | :---: | :---: | :---: | :--- |
| **Tier 1: Proactive Surveillance Mode** | **$\tau = 0.40$** | **43.2%** | **56.3%** (+12 incidents caught) | **Workload:** Surfaces ~260 assets on the NOC monitoring dashboard. Generates soft alerts for preventative surveillance, automated optical health checks, and synthetic ping probing without dispatching field crews. |
| **Tier 2: High-Precision Dispatch Mode** | **$\tau = 0.55$** | **54.7%** | **46.7%** (Low false alarms) | **Workload:** Flags ~170 high-confidence assets. Automatically creates high-priority work orders, alerts regional lead engineers, and triggers automated traffic offloading. |

---

## 6. Controlled Model Tuning Strategy (Validation-Only)

Rather than unconstrained random searching, we propose a small, hypothesis-driven grid search evaluated strictly using validation PR-AUC and Recall at $\ge 45\%$ Precision.

### Candidate Hyperparameter Search Space

| Hyperparameter | Baseline Value | Candidate Values | Engineering Rationale |
| :--- | :---: | :---: | :--- |
| **`learning_rate`** | 0.10 | `[0.05, 0.08, 0.10]` | Lower learning rates create smoother ensemble approximations, preventing individual trees from overfitting to acute telemetry spikes. |
| **`max_iter`** | 100 | `[100, 150, 200]` | Paired with lower learning rates to allow deeper iterative learning of subtle pre-incident patterns. |
| **`max_leaf_nodes`** | 31 | `[15, 31, 45]` | Testing `15` forces strong tree regularization; testing `45` allows deeper multi-variable interactions. |
| **`min_samples_leaf`** | 20 | `[20, 30, 50]` | Higher minimum leaf samples prevent the model from isolating unique asset identities and forces focus on systemic fault patterns. |
| **`l2_regularization`** | 0.0 | `[0.0, 0.5, 1.5, 3.0]` | Penalizes extreme leaf weights, directly improving cross-temporal generalization. |
| **`class_weight`** | `'balanced'` | `['balanced', {0: 1.0, 1: 1.35}]` | Modestly increasing the minority class penalty shifts the predicted probability distribution upward for borderline incipient degradations. |

*Total Grid Size:* Exactly 36 structured configurations evaluated via chronological validation score.

---

## 7. Expected Impact on Precision, Recall, and Operational Capacity

Based on preliminary validation error clustering and feature analysis:

| Performance Metric | Current Baseline (Val / Test) | Projected Improvement Target | Key Driving Mechanism |
| :--- | :---: | :---: | :--- |
| **Validation Recall** | 50.25% | **58.0% – 64.0%** (+8% to +14%) | Asset baseline z-scores and 24h diurnal deltas expose incipient degradations. |
| **Validation Precision** | 51.28% | **48.0% – 53.0%** (Maintained) | L2 regularization and domain interaction features prevent false positive inflation. |
| **Validation F1-Score** | 0.5076 | **0.5400 – 0.5700** | Harmonic improvement across both precision and recall. |
| **Validation PR-AUC** | 0.4292 | **0.4600 – 0.5000** | Higher probability concentration on true degradation cases. |
| **Dispatched Alert Volume** | 195 alerts | **220 – 250 alerts** | Modest, manageable increase in NOC triage volume (+15 to +25%). |

---

## 8. Risks, Vulnerabilities & Mitigation Controls

1. **Risk of Multi-Collinearity with Extended Lags:**  
   * *Vulnerability:* Telemetry metrics at $t-1, t-2, t-3, t-4$ exhibit high autocorrelation.  
   * *Mitigation Control:* Tree-based gradient boosting is naturally robust to collinear features. Additionally, differencing features ($\Delta_{24\text{h}}, \text{Accel}$) decompose correlation into orthogonal rates of change.
2. **Risk of Overfitting on Training Baseline Z-Scores:**  
   * *Vulnerability:* If an asset experienced an atypical anomaly during the training period, its baseline mean could be distorted.  
   * *Mitigation Control:* Use trimmed mean or median, and apply an $\epsilon = 1.0$ denominator floor in z-score calculations to prevent division by zero in ultra-stable metrics.
3. **Risk of Metric Degradation on Test Set:**  
   * *Vulnerability:* Post-hoc feature engineering can inadvertently overfit the validation set.  
   * *Mitigation Control:* Strict reliance on **cross-temporal validation**. All transformations fitted strictly on training data. Feature definitions must pass domain plausibility checks before adoption.

---

## 9. Validation-Only Execution Roadmap

```mermaid
flowchart TD
    Step1["Step 1: Feature Extraction Pipeline<br>Compute 24h lags, z-scores, accelerations on Train & Val"]
    Step2["Step 2: Training Row Truncation<br>Remove t=0..3 warmup rows (Train becomes 6,000 rows)"]
    Step3["Step 3: Controlled Hyperparameter Sweep<br>Evaluate 36 grid points strictly on Validation PR-AUC"]
    Step4["Step 4: Dual Threshold Calibration<br>Select Tier 1 (Surveillance) & Tier 2 (Dispatch) thresholds"]
    Step5["Step 5: Validation Audit & Sign-Off<br>Document validation gains in comprehensive Stage 2.4 report"]
    Step6["Step 6: User Approval Gate<br>Present results and request explicit permission for final test run"]

    Step1 --> Step2 --> Step3 --> Step4 --> Step5 --> Step6
```

1. **Step 1 — Feature Engineering Script (`build_improved_features.py`):** Author pipeline to calculate 24h lags, asset baseline z-scores, accelerations, and domain interactions.
2. **Step 2 — Partition Creation:** Extract improved `X_train_v2.csv` (6,000 rows) and `X_validation_v2.csv` (2,000 rows).
3. **Step 3 — Controlled Validation Grid Search:** Fit candidate models on `X_train_v2.csv` and benchmark on `X_validation_v2.csv`.
4. **Step 4 — Threshold Calibration:** Benchmark Tier 1 ($\tau = 0.40$) and Tier 2 ($\tau = 0.50\text{--}0.55$) operating points.
5. **Step 5 — Pre-Test Reporting:** Publish `nexusnet_model_improvement_results.md` comparing baseline validation vs. improved validation metrics.
6. **Step 6 — Formal Gate:** Halt and request user approval before any unseen test evaluation.

---

## 10. Request for User Approval

> [!CAUTION]
> **Execution Stoppage Confirmation:**  
> In strict accordance with your instructions:  
> * **No machine learning models have been trained.**  
> * **No test data has been loaded, predicted upon, or modified.**  
> * **Existing baseline test predictions (`nexusnet_test_predictions.csv`) and test metrics remain completely unchanged.**  

### Action Requested:
Please confirm if you approve this **Validation-Only Improvement Plan**, specifically:
1. Adopting the **24-hour backward history window** ($k=5$, leaving 6,000 training rows and 2,000 validation rows).
2. Implementing **asset-baseline z-scores** (fitted on training data only) and **24h diurnal differences**.
3. Establishing the **two-tier operator triage strategy** (Tier 1 Surveillance vs. Tier 2 Dispatch).
4. Executing the controlled 36-point validation hyperparameter grid search.

Upon your approval, we will proceed to execute the validation-only improvement pipeline.
