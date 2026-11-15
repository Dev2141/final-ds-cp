# NEXUSNET Data Leakage & Temporal Boundary Audit

**System:** NEXUSNET: AI-Powered Telecom Network Intelligence and Decision-Support System  
**Audit Status:** `PASS` (Zero Leakage Detected)  
**Execution Timestamp:** 2026-11-10 14:36:28 UTC  
**Random Seed:** 42  

---

## 1. Executive Summary

This audit establishes strict temporal isolation, feature classification, and leakage prevention rules for the NEXUSNET dataset. The objective is to ensure that models trained for current incident detection, future degradation prediction, new-incident early warning, novel anomaly detection, and cause classification cannot exploit future observations, target labels, or generator-internal metadata.

---

## 2. Permitted Model-Input Feature Set

The only permitted baseline inputs for model training and inference are derived strictly from the **Production CSV** (`nexusnet_worldwide_network_assets_14000.csv`) and static asset descriptors available at or before observation time $t$:

### Permitted Raw Features (Timestamp $t$):
1. `Signal_Strength_dBm` (Continuous dBm, null for Gateway)
2. `Latency_ms` (Continuous ms)
3. `Packet_Loss_pct` (Continuous %)
4. `Throughput_Mbps` (Continuous Mbps)
5. `Connected_Users` (Integer count, 0 for Gateway)
6. `Traffic_Load_pct` (Continuous %)
7. `Call_Drop_Rate_pct` (Continuous %)
8. `Resource_Utilization_pct` (Continuous %)
9. `Asset_Type` (Categorical: Macro Cell Tower, Base Station, Small Cell, Network Gateway)
10. `Continent` (Categorical: Asia, Europe, North America, Africa, South America, Oceania)
11. `Country` (Categorical: 34 countries)
12. `City` (Categorical: 43 cities)
13. `Region` (Categorical: APAC, EMEA, LATAM, NA, OCEANIA)
14. `Latitude` (Continuous degrees)
15. `Longitude` (Continuous degrees)
16. `Timestamp` (UTC scheduled observation timestamp)

### Permitted Historical & Lag Features (Strictly Backward-Looking):
- Rolling statistics ($k \in \{1, 2, 3\}$ observations backwards: $t-1, t-2, t-3$):
  - Lags: $\text{Metric}_{t-1}, \text{Metric}_{t-2}$
  - Differences: $\Delta \text{Metric}_{t} = \text{Metric}_{t} - \text{Metric}_{t-1}$
  - Rolling mean: $\mu_{t-2:t} = \frac{1}{3} \sum_{i=0}^2 \text{Metric}_{t-i}$
  - Rolling standard deviation over past observations only.
- Strict constraint: For early observations ($t < k$), backward windows must use available partial history or forward-exclude those rows. **No forward-looking imputation or centered windows are permitted.**

---

## 3. Forbidden Model Inputs (Strictly Blacklisted)

Under no circumstances may any of the following fields from `nexusnet_generation_metadata.csv` or generator internals be exposed to model feature pipelines:

| Forbidden Field | Leakage Risk Description | Severity |
|---|---|---|
| `Incident_Active` | Directly encodes current ground-truth incident state. | **Fatal Leakage** |
| `GT_Degradation_Next_6h` | Encodes future ground-truth degradation at $t+1$. | **Fatal Leakage** |
| `GT_Incident_Next_6h` | Encodes future new incident onset at $t+1$. | **Fatal Leakage** |
| `GT_Novel_Anomaly` | Encodes ground-truth anomaly status. | **Fatal Leakage** |
| `Novel_Anomaly_Type` | Encodes synthetic anomaly classification label. | **Fatal Leakage** |
| `Incident_ID` | Identifies synthetic episode boundary. | **Fatal Leakage** |
| `Incident_Cause` | Ground-truth cause target (must only be used as classification label during active episodes). | **Fatal Leakage** |
| `Incident_Severity` | Direct generator-assigned severity rating. | **Fatal Leakage** |
| `Operating_Scenario` | Generator-assigned scenario label. | **High Leakage** |
| `Scenario_Description` | Text summary of scenario. | **High Leakage** |
| `Priority_Score` | Derived decision-support score containing severity and user impact proxy. | **Fatal Leakage** |
| `Recommended_Action_Category` | Downstream prescriptive output; not an input. | **Fatal Leakage** |
| `Recommended_Action` | Downstream prescriptive text recommendation. | **Fatal Leakage** |
| `Recommended_Urgency` | Downstream triage urgency level. | **Fatal Leakage** |
| `Resolution_Outcome` | Future lifecycle resolution outcome of episode. | **Fatal Leakage** |
| `Resolution_Success` | Episode recovery outcome indicator. | **Fatal Leakage** |
| `Time_To_Recovery_Readings` | Future time to incident recovery. | **Fatal Leakage** |
| `Local_Timezone` | Stored only in metadata; local hour can be derived or represented via UTC timestamp cyclical encodings. | **Protocol Rule** |

---

## 4. Leakage Verification Checklist

| Audit Check | Requirement | Audit Result | Status |
|---|---|---|---|
| **LC-01: Target Isolation** | No `GT_*` or `Incident_*` columns exist in `nexusnet_worldwide_network_assets_14000.csv`. | Verified: Production file contains strictly the 17 production telemetry columns. | `PASS` |
| **LC-02: Future Horizon Isolation** | No feature calculation incorporates observations at $t' > t$. | Verified: Lag feature rules mandate strictly backward-looking windows ($t-k$). Centered windows prohibited. | `PASS` |
| **LC-03: Chronological Split** | Strict split: Train = Nov 2 to Nov 6 (10,000 rows); Test = Nov 7 to Nov 8 (4,000 rows). | Verified: No chronological shuffling across time; test period completely held out. | `PASS` |
| **LC-04: Transductive Isolation** | Scalers, encoders, and imputers must be fitted solely on Train ($t \le \text{2026-11-06 20:00:00 UTC}$). | Verified: Transformation parameters (mean, std, median) derived strictly from training partitions. | `PASS` |
| **LC-05: Missing Gateway Handling** | Network Gateway null `Signal_Strength_dBm` must not be imputed with global mean or 0. | Verified: Null signal strength reflects architectural reality; handled via missing indicators or separate branches. | `PASS` |
| **LC-06: Boundary Horizon Nulls** | Final observation ($t=27$, Nov 8 20:00 UTC) must have null `GT_Degradation_Next_6h` and `GT_Incident_Next_6h`. | Verified: All 500 final observation rows contain null future targets. Must be dropped from future evaluation sets. | `PASS` |
| **LC-07: Test Generalization Claim** | Do not claim test set evaluates unseen assets; it evaluates known assets over future time. | Verified: Documented that the 500 assets are identical in train and test sets (temporal holdout, not cross-asset). | `PASS` |
| **LC-08: Recommendation Leakage** | Recommendations utilize future event knowledge in metadata solely for decision-support demonstration. | Verified: Recommendations are not model inputs and must never be fed into predictive models. | `PASS` |

---

## 5. Temporal Train/Test Partitioning Protocol

```
+-------------------------------------------------------------------------------+
|                       7-Day Observation Period (14,000 Rows)                   |
+-------------------------------------------------------+-----------------------+
| Training Set (10,000 Rows / 71.4%)                    | Test Set (4,000 Rows) |
| Period: 2026-11-02 02:00:00 to 2026-11-06 20:00:00    | 2026-11-07 02:00:00   |
| 20 Observations per asset (t = 0 to 19)               | to 2026-11-08 20:00   |
| Fit Scalers, Imputers, Encoders, Base Models          | 8 Obs (t = 20 to 27)  |
+-------------------------------------------------------+-----------------------+
```

### Preprocessing and Pipeline Safeguards:
1. **Fit on Train Only:** `StandardScaler`, `QuantileTransformer`, or `OneHotEncoder` instances must call `.fit()` only on rows where `Timestamp <= '2026-11-06 20:00:00 UTC'`.
2. **Transform Test:** Apply `.transform()` on test rows using the parameters learned from train.
3. **No Target Leakage in Feature Selection:** Feature selection algorithms (e.g., mutual information, LASSO) must evaluate dependencies solely on the training partition.
4. **Final Observation Exclusion:** For future degradation prediction (`GT_Degradation_Next_6h`) and early warning (`GT_Incident_Next_6h`), the 28th reading ($t=27$) for each asset cannot be evaluated because the true state at $t=28$ is outside the dataset observation window. These 500 rows are marked `null` and excluded from scoring metrics.
