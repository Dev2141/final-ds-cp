# NEXUSNET Stage 2.4 — Validation-Only Model Improvement Report

**System:** NEXUSNET: AI-Powered Telecom Network Intelligence and Decision-Support System  
**Task:** Primary Binary Classification — Future Degradation Prediction (`GT_Degradation_Next_6h`)  
**Phase:** Stage 2.4 Validation-Only Experimentation & Optimization Results  
**Evaluation Scope:** Strictly Validation Set (`X_validation.csv`, 2,000 rows, 199 Actual Incidents)  
**Governance Invariant:** **ZERO TEST EVALUATION PERFORMED — UNSEEN TEST ARTIFACTS FROZEN**  
**Audit Timestamp:** 2026-11-12 17:45:00 UTC  

---

> [!IMPORTANT]
> **Synthetic Simulation Notice & Non-Operational Disclaimer**  
> This dataset, pipeline, and evaluation represent a controlled synthetic simulation designed to investigate predictive network telemetry intelligence. It is not derived from real-world mobile telecom subscriber or carrier network data. Benchmarks achieved on this synthetic dataset do not demonstrate real-world telecom performance, and model predictions do not automatically remediate physical network infrastructure.
>
> **Strict Single-Pass Test Integrity Guarantee:**  
> In compliance with machine learning governance standards, the test partition (`X_test.csv`, `y_test.csv`) **has not been evaluated, predicted upon, retrained on, or modified**. All feature engineering, ablation experiments, hyperparameter tuning, and threshold selections presented in this report were conducted **strictly on the training and validation partitions**.

---

## 1. Executive Summary: Old vs. New Validation Performance

By introducing **24-hour diurnal deltas**, **second-order telemetry acceleration**, **domain stress interactions**, and **staged regularization tuning**, the validation performance improved significantly across both precision and recall envelopes:

| Performance Metric | Old Baseline (69 Features, Default HGB, $\tau = 0.50$) | New Improved Model (88 Features, Tuned HGB, $\tau = 0.50$) | New Dispatch Mode (Tuned HGB, $\tau = 0.55$) | New Surveillance Mode (Tuned HGB, $\tau = 0.35$) |
| :--- | :---: | :---: | :---: | :---: |
| **PR-AUC (Average Precision)** | **0.4292** | **0.4691 (+9.3%)** | **0.4691** | **0.4691** |
| **ROC-AUC** | **0.7682** | **0.7778 (+1.2%)** | **0.7778** | **0.7778** |
| **Precision** | **51.28%** | **57.22% (+5.9% pts)** | **58.99% (+7.7% pts)** | **45.56%** |
| **Recall** | **50.25%** | **53.77% (+3.5% pts)** | **52.76% (+2.5% pts)** | **56.78% (+6.5% pts)** |
| **F1-Score** | **0.5076** | **0.5544 (+9.2%)** | **0.5570 (+9.7%)** | **0.5056** |
| **True Positives (TP)** | 100 / 199 | **107 / 199** | **105 / 199** | **113 / 199** |
| **False Positives (FP)** | 95 | **80 (-15.8%)** | **73 (-23.2%)** | 135 |
| **False Negatives (FN)** | 99 | **92 (-7.1%)** | **94 (-5.1%)** | **86 (-13.1%)** |
| **Total Dispatched Alerts** | 195 | **187** | **178** | **248** |

---

## 2. Feature Engineering & Ablation Analysis

In accordance with instructions, we retained the exact three-reading / 12-hour history window, preserving all **7,000 training rows**, **2,000 validation rows**, and **3,500 test rows**.

### A. Systematic Feature Group Ablation Study

To evaluate each feature family's empirical contribution, we conducted an ablation benchmark on the validation set using `HistGradientBoostingClassifier`:

| Feature Configuration | Feature Count | Validation PR-AUC | Validation ROC-AUC | Validation F1-Score | Recall ($\tau=0.50$) | Precision ($\tau=0.50$) | Empirical Assessment |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **1. Original Baseline** | 69 | 0.4292 | 0.7682 | 0.5076 | 50.25% | 51.28% | Baseline benchmark |
| **2. Baseline + 24h Diurnal Deltas** | 77 | **0.4457** | **0.7785** | **0.5350** | **53.77%** | **53.23%** | **Major Gain** (+1.65% PR-AUC, +3.5% Recall) |
| **3. Baseline + Accel** | 77 | 0.4236 | 0.7806 | 0.5104 | 49.25% | 52.97% | Improves ROC-AUC & Precision |
| **4. Baseline + Interactions** | 72 | 0.4087 | 0.7687 | 0.5185 | 52.76% | 50.97% | Boosts recall; slight PR-AUC dilution |
| **5. Baseline + 24h Delta + Accel** | 85 | **0.4575** | 0.7678 | **0.5404** | **53.77%** | **54.31%** | Strong synergy across rate of change |
| **6. Baseline + 24h Delta + Accel + Interactions** | **88** | **0.4622** | **0.7685** | **0.5320** | **52.26%** | **54.17%** | **Optimal Feature Set (+3.30% PR-AUC)** |
| **7. Baseline + Asset Baseline Z-Scores** | 76 | 0.3302 | 0.7127 | 0.3776 | 32.16% | 45.71% | **Degraded** (Sample variance noise) |
| **8. All 95 Features Combined (including Z-Scores)** | 95 | 0.3556 | 0.7166 | 0.4161 | 33.67% | 54.47% | **Degraded** (Z-Score distortion dominates) |

### B. Empirical Analysis of Feature Behavior

1. **Why 24-Hour Diurnal Deltas Are Transformative:**  
   Computing $X(t) - X(t-4)$ directly compares telemetry at the exact same hour of the preceding day. This cleanly cancels out cyclic diurnal peaks (e.g. 14:00 rush-hour traffic vs. 02:00 nighttime lull). When latency or utilization rises relative to 24 hours earlier, it signals true underlying network degradation rather than expected diurnal demand.
2. **The Telemetry Acceleration Signal:**  
   $\Delta_1(t) - \Delta_1(t-1) = X(t) - 2X(t-1) + X(t-2)$ measures whether degradation is linear or accelerating exponentially. This helped trees isolate pre-incident runway phases before packet loss spikes catastrophically.
3. **The Empirical Negative Finding on Per-Asset Z-Scores:**  
   In our 7,000-row training set, each asset has exactly 14 observations ($t=2$ to $15$). For assets that experienced simulated faults during training, the sample mean $\mu_{\text{asset}}$ was inflated and variance $\sigma_{\text{asset}}$ was massive, making post-training z-scores unrepresentative. For ultra-stable assets, $\sigma_{\text{asset}}$ was close to zero, producing volatile z-scores during validation. **Excluding noisy per-asset z-scores was essential to preserving model generalization.**

---

## 3. Staged Hyperparameter Tuning Results (Validation-Only)

Using the approved 88-feature matrix, hyperparameter optimization was executed in two sequential stages strictly on validation PR-AUC:

### Stage A: Learning Rate and Estimator Tuning

| Configuration (`learning_rate`, `max_iter`) | Validation PR-AUC | Validation ROC-AUC | Validation F1-Score | Validation Recall | Validation Precision |
| :---: | :---: | :---: | :---: | :---: | :---: |
| `lr = 0.05, max_iter = 100` | 0.4408 | 0.7706 | 0.5138 | 56.28% | 47.26% |
| `lr = 0.05, max_iter = 150` | 0.4352 | 0.7692 | 0.5232 | 53.77% | 50.95% |
| `lr = 0.05, max_iter = 200` | 0.4453 | 0.7686 | 0.5320 | 52.26% | 54.17% |
| `lr = 0.08, max_iter = 100` | 0.4618 | 0.7684 | 0.5294 | 54.27% | 51.67% |
| `lr = 0.08, max_iter = 150` | 0.4637 | 0.7670 | 0.5394 | 53.27% | 54.64% |
| `lr = 0.10, max_iter = 100` | 0.4622 | 0.7685 | 0.5320 | 52.26% | 54.17% |
| **`lr = 0.10, max_iter = 150` (Best Stage A)** | **0.4649** | **0.7696** | **0.5445** | **52.26%** | **56.83%** |

### Stage B: Regularization and Leaf Constraint Tuning (`lr=0.10, max_iter=150`)

| Configuration (`min_samples_leaf`, `l2_regularization`) | Validation PR-AUC | Validation ROC-AUC | Validation F1-Score | Validation Recall | Validation Precision |
| :---: | :---: | :---: | :---: | :---: | :---: |
| `msl = 20, l2 = 0.0` (Stage A Baseline) | 0.4649 | 0.7696 | 0.5445 | 52.26% | 56.83% |
| `msl = 20, l2 = 0.5` | 0.4484 | 0.7741 | 0.5407 | 51.76% | 56.59% |
| `msl = 20, l2 = 1.5` | 0.4609 | 0.7736 | 0.5488 | 52.26% | 57.78% |
| **`msl = 20, l2 = 3.0` (Selected Best Model)** | **0.4691** | **0.7778** | **0.5544** | **53.77%** | **57.22%** |
| `msl = 30, l2 = 0.0` | 0.4632 | 0.7666 | 0.5464 | 51.76% | 57.87% |
| `msl = 30, l2 = 0.5` | 0.4608 | 0.7618 | 0.5469 | 52.76% | 56.76% |
| `msl = 30, l2 = 1.5` | 0.4438 | 0.7682 | 0.5407 | 51.76% | 56.59% |
| `msl = 30, l2 = 3.0` | 0.4501 | 0.7710 | 0.5389 | 52.26% | 55.61% |
| `msl = 40, l2 = 0.0` | 0.4555 | 0.7642 | 0.5316 | 50.75% | 55.80% |
| `msl = 40, l2 = 0.5` | 0.4469 | 0.7679 | 0.5371 | 52.76% | 54.69% |
| `msl = 40, l2 = 1.5` | 0.4482 | 0.7777 | 0.5473 | 53.77% | 55.73% |
| `msl = 40, l2 = 3.0` | 0.4538 | 0.7861 | 0.5478 | 53.27% | 56.38% |

*Result:* `l2_regularization = 3.0` with `min_samples_leaf = 20` achieved the peak validation PR-AUC of **`0.4691`**, suppressing extreme tree leaf weights and stabilizing predictions.

---

## 4. Feature Importance Hierarchy (Permutation Importance on Validation)

Permutation importance analysis (5 repeats on validation PR-AUC) demonstrated that newly engineered features dominate the upper predictive hierarchy:

| Rank | Feature Name | Permutation Importance Mean (PR-AUC) | Importance Std | Category |
| :---: | :--- | :---: | :---: | :--- |
| **1** | `Latency_ms_delta_1` | **0.1014** | 0.0095 | 6h Rate of Change |
| **2** | **`Latency_ms_delta_24h`** | **0.0555** | 0.0045 | **New: 24h Diurnal Delta** |
| **3** | **`Resource_Utilization_pct_delta_24h`** | **0.0205** | 0.0035 | **New: 24h Diurnal Delta** |
| **4** | `Call_Drop_Rate_pct_delta_1` | **0.0133** | 0.0032 | 6h Rate of Change |
| **5** | **`Call_Drop_Rate_pct_delta_24h`** | **0.0110** | 0.0048 | **New: 24h Diurnal Delta** |
| **6** | **`Packet_Loss_pct_delta_24h`** | **0.0108** | 0.0018 | **New: 24h Diurnal Delta** |
| **7** | `Packet_Loss_pct` | **0.0107** | 0.0028 | Current Telemetry |
| **8** | `Packet_Loss_pct_delta_1` | **0.0103** | 0.0046 | 6h Rate of Change |
| **9** | **`Throughput_Mbps_delta_24h`** | **0.0101** | 0.0088 | **New: 24h Diurnal Delta** |
| **10** | `Latency_ms` | **0.0084** | 0.0013 | Current Telemetry |
| **11** | `Packet_Loss_pct_roll_std_3` | **0.0083** | 0.0032 | Rolling Volatility |
| **12** | `Throughput_Mbps_delta_1` | **0.0079** | 0.0033 | 6h Rate of Change |
| **13** | **`Resource_Utilization_pct_accel`** | **0.0055** | 0.0012 | **New: Telemetry Acceleration** |
| **14** | `Traffic_Load_pct_roll_std_3` | **0.0055** | 0.0093 | Rolling Volatility |
| **15** | **`Buffer_Pressure`** | **0.0051** | 0.0037 | **New: Domain Interaction** |
| **16** | `Signal_Strength_dBm_delta_1` | **0.0048** | 0.0036 | 6h Rate of Change |
| **17** | **`Latency_ms_accel`** | **0.0047** | 0.0037 | **New: Telemetry Acceleration** |
| **18** | **`Signal_Strength_dBm_accel`** | **0.0046** | 0.0025 | **New: Telemetry Acceleration** |
| **19** | `Latency_ms_lag_1` | **0.0045** | 0.0007 | Lagged Telemetry |
| **20** | `Resource_Utilization_pct` | **0.0042** | 0.0016 | Current Telemetry |

> **Key Architectural Takeaway:**  
> **5 of the top 9 most influential features** in the entire system are our newly engineered 24-hour diurnal deltas. This confirms that isolating true degradation from daily diurnal traffic swings provides the strongest predictive signal.

---

## 5. Decision Threshold Analysis & Operator Triage Modes

### Complete 17-Point Validation Threshold Sweep

| Threshold ($\tau$) | Precision | Recall | F1-Score | Dispatched Alerts | True Positives (TP) | False Positives (FP) | False Negatives (FN) | True Negatives (TN) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **0.10** | 17.59% | 76.88% | 0.2862 | 870 | 153 | 717 | 46 | 1,084 |
| **0.15** | 22.33% | 68.34% | 0.3366 | 609 | 136 | 473 | 63 | 1,328 |
| **0.20** | 28.02% | 61.81% | 0.3856 | 439 | 123 | 316 | 76 | 1,485 |
| **0.25** | 34.58% | 60.30% | 0.4396 | 347 | 120 | 227 | 79 | 1,574 |
| **0.30** | 40.35% | 57.79% | 0.4752 | 285 | 115 | 170 | 84 | 1,631 |
| **0.35 (Surveillance)** | **45.56%** | **56.78%** | **0.5056** | **248** | **113** | **135** | **86** | **1,666** |
| **0.40** | 50.93% | 55.28% | 0.5301 | 216 | 110 | 106 | 89 | 1,695 |
| **0.45** | 53.66% | 55.28% | 0.5446 | 205 | 110 | 95 | 89 | 1,706 |
| **0.50** | **57.22%** | **53.77%** | **0.5544** | **187** | **107** | **80** | **92** | **1,721** |
| **0.55 (Dispatch)** | **58.99%** | **52.76%** | **0.5570** | **178** | **105** | **73** | **94** | **1,728** |
| **0.60** | 59.28% | 49.75% | 0.5410 | 167 | 99 | 68 | 100 | 1,733 |
| **0.65** | 60.53% | 46.23% | 0.5242 | 152 | 92 | 60 | 107 | 1,741 |
| **0.70** | 62.04% | 42.71% | 0.5060 | 137 | 85 | 52 | 114 | 1,749 |
| **0.75** | 64.00% | 40.20% | 0.4938 | 125 | 80 | 45 | 119 | 1,756 |
| **0.80** | 68.87% | 36.68% | 0.4787 | 106 | 73 | 33 | 126 | 1,768 |
| **0.85** | 70.13% | 27.14% | 0.3913 | 77 | 54 | 23 | 145 | 1,778 |
| **0.90** | 70.37% | 19.10% | 0.3004 | 54 | 38 | 16 | 161 | 1,785 |

### Selected Operator Triage Modes & Workload Mapping

```mermaid
flowchart LR
    P["Predicted Probability P"]
    P -->|< 0.35| Normal["Normal / Stable<br>(No Alert, 1,752 assets)"]
    P -->|0.35 ≤ P < 0.55| Watch["Tier 1: Surveillance Mode<br>(NOC Watchlist Alert, 70 assets)"]
    P -->|P ≥ 0.55| Dispatch["Tier 2: Dispatch Mode<br>(High-Priority Work Order, 178 assets)"]
```

#### 1. Tier 1: Proactive Surveillance Mode ($\tau = 0.35$)
* **Validation Performance:** **`56.78% Recall`** | **`45.56% Precision`** | **`0.5056 F1`**
* **Incident Capture:** Catches **113 of 199 degradations** (13 more incidents caught than the baseline).
* **Operational Workload:** Surfaces 248 watchlist alerts across 2,000 observations. Designed for NOC engineers to monitor pre-incident drift, schedule automated optical health checks, and initiate preventative load rebalancing without dispatching costly field crews.

#### 2. Tier 2: High-Precision Dispatch Mode ($\tau = 0.55$)
* **Validation Performance:** **`58.99% Precision`** | **`52.76% Recall`** | **`0.5570 F1 (Peak)`**
* **Incident Capture:** Catches **105 of 199 degradations** with high reliability.
* **Alert Trustworthiness & False Alarm Control:** Reduces false alarms from 95 down to **73** (a 23.2% reduction in false dispatches). When a Tier 2 alert is dispatched, there is a **59.0% probability** of severe degradation within 6 hours. Suitable for automated high-priority ticket generation and field technician deployment.

---

## 6. Request for Formal Approval Before Test Evaluation

> [!CAUTION]
> **Execution Stoppage Confirmation:**  
> In strict compliance with instructions:  
> * **Validation-only experimentation is complete.**  
> * **Zero test evaluations have been conducted.**  
> * **Existing baseline test predictions (`nexusnet_test_predictions.csv`) remain completely untouched.**

### Action Requested:
Do you approve these validation improvements:
1. Adopting the **88-feature architecture** (69 original + 8 diurnal deltas + 8 accelerations + 3 domain interactions)?
2. Adopting the **tuned hyperparameters** (`learning_rate=0.10`, `max_iter=150`, `min_samples_leaf=20`, `l2_regularization=3.0`)?
3. Adopting the **two-tier triage thresholds** (**`0.35` for Surveillance Mode** and **`0.55` for Dispatch Mode**)?

Upon your explicit approval, we will proceed to execute the **single final test evaluation** for Stage 2.5.
