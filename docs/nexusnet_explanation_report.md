# NEXUSNET Stage 3 — Explanation & Decision Support Method Report

**System:** NEXUSNET: AI-Powered Telecom Network Intelligence and Decision-Support System  
**Component:** Operator Explanation & Evidence Synthesis Engine  
**Status:** **STAGE 3 IMPLEMENTED & VALIDATED**  
**Audit Timestamp:** 2026-11-13 11:15:00 UTC  

---

> [!IMPORTANT]
> **Synthetic Simulation Notice & Non-Operational Disclaimer**  
> NEXUSNET is a controlled synthetic simulation designed to evaluate predictive network telemetry intelligence, pattern-based issue categorization, and operator decision support. It is not derived from real-world mobile telecom subscriber or carrier network data. Benchmarks achieved on this synthetic dataset do not demonstrate real-world telecom performance.
>
> **Core Governance Boundary Invariants:**  
> 1. **Pattern-Based Assessment, Not Physical Root Causes:** NEXUSNET generates likely issue categories and pattern-based assessments. It does not diagnose exact physical root causes such as optical fiber cuts, DDoS floods, software memory bugs, or extreme weather events.  
> 2. **Investigation Guidance, Not Automated Repair:** Recommendations are labeled as "recommended investigation areas." Recommendations do not automatically repair physical or logical network infrastructure. Specific checks—such as optical loopback tests, hardware inspection, thermal checks, or firmware reviews—represent general engineering investigation guidance rather than evidence-backed conclusions from the available telemetry fields.  
> 3. **Strict Prediction-Time Information Only:** All natural-language explanations, evidence summaries, likely issue categories, operational severity scores, priority scores, and recommendations are generated strictly from information available at prediction time. No ground-truth fields (`GT_` columns, `Incident_Active`, `Incident_Cause`, `Incident_Severity`, metadata `Priority_Score`, recommendation fields, or resolution fields) were used for inference.

---

## 1. Explanation Generation Methodology

The NEXUSNET Explanation Engine transforms raw model probability scores ($P \in [0, 1]$) and complex multi-dimensional telemetry into explainable, transparent operational narratives for Network Operations Center (NOC) engineers.

For every scheduled observation, the engine synthesizes seven distinct linguistic and analytical components:

```mermaid
flowchart TD
    subgraph Prediction-Time Telemetry Inputs
        T0["Current Telemetry Reading t<br>(Latency, Packet Loss, Throughput, Utilization, Traffic Load, Signal)"]
        T1["6-Hour Telemetry Velocity Δ1<br>(Metric(t) minus Metric(t-1))"]
        T24["24-Hour Diurnal Delta Δ24h<br>(Metric(t) minus Metric(t-24h))"]
        TR["Rolling Volatility & Trajectory<br>(k=3 backward rolling statistics)"]
        MP["Predicted Degradation Probability P<br>(Frozen HistGradientBoosting model score)"]
    end

    subgraph Explanation Synthesis Pipeline
        C1["1. Current Condition Summary<br>Identifies current KPI status against nominal baselines"]
        C2["2. KPI-Change Summary<br>Quantifies 6h rate of change (e.g. latency +38 ms)"]
        C3["3. 24-Hour Comparison Summary<br>Compares against same local hour yesterday to isolate diurnal cycles"]
        C4["4. Trend & Acceleration Summary<br>Evaluates whether drift is steady or accelerating"]
        C5["5. Combined-Pattern Assessment<br>Identifies composite multi-KPI degradation signature"]
        C6["6. Model-Risk Summary<br>States estimated probability of 6h degradation"]
        C7["7. Confidence Level & Governance Caveat<br>Assigns model confidence and required disclaimer"]
    end

    T0 --> C1
    T1 --> C2
    T24 --> C3
    TR --> C4
    T0 & T1 & T24 --> C5
    MP --> C6 & C7
    C1 & C2 & C3 & C4 & C5 & C6 & C7 --> FullNarrative["Synthesized Operator Explanation Text"]
```

---

## 2. Likely-Issue Category Mapping Rules

To answer **"Why may it have happened?"**, NEXUSNET maps multi-variable telemetry patterns to seven transparent, explainable categories. These represent pattern-based assessments rather than physical ground-truth diagnoses:

| Likely Issue Category | Deterministic Rule Logic (Prediction-Time Telemetry) | Representative Telemetry Symptoms |
| :--- | :--- | :--- |
| **`Congestion_Like_Pattern`** | (`Traffic_Load_pct >= 80.0` OR `Resource_Utilization_pct >= 80.0`) AND (`Latency_ms_delta_1 > 0` OR `Packet_Loss_pct_delta_1 > 0` OR `Throughput_Mbps_delta_1 < 0`) | High traffic demand and heavy CPU/memory utilization coinciding with rising packet drops and queuing latency. |
| **`Radio_Coverage_Issue`** | (`Is_Network_Gateway == 0`) AND (`Signal_Strength_dBm <= -100.0` OR `Signal_Strength_dBm_delta_1 <= -3.0`) AND (`Call_Drop_Rate_pct >= 2.0` OR `Call_Drop_Rate_pct_delta_1 >= 0.5`) AND (`Latency_ms < 85.0` AND `Packet_Loss_pct < 2.5`) | Weak RF signal strength and elevated call drops while transport backhaul indicators remain completely nominal. |
| **`Backhaul_Degradation_Pattern`** | (`Latency_ms >= 85.0` OR `Latency_ms_delta_1 >= 15.0` OR `Packet_Loss_pct >= 3.0` OR `Packet_Loss_pct_delta_1 >= 1.0`) AND (`Is_Network_Gateway == 1` OR `Signal_Strength_dBm > -95.0`) | Sharp elevation in round-trip latency and packet loss while radio antenna transmission power and signal remain stable. |
| **`Hardware_Resource_Stress_Pattern`** | (`Resource_Utilization_pct >= 85.0` OR `Resource_Utilization_pct_delta_1 >= 15.0`) AND (`Latency_ms_delta_1 > 5.0` OR `Packet_Loss_pct_delta_1 > 0.5`) AND (`Traffic_Load_pct < 80.0`) | Severe internal compute/memory saturation occurring without high subscriber traffic load (indicative of process leak or hardware stress). |
| **`Packet_Loss_Degradation_Pattern`** | (`Packet_Loss_pct >= 3.0` OR `Packet_Loss_pct_delta_1 >= 1.5`) AND (`Throughput_Mbps_delta_1 < -20.0` OR `Throughput_Mbps < 250.0`) | Severe packet discard rate driving down effective subscriber throughput. |
| **`Unusual_Telemetry_Pattern`** | `Predicted_Probability >= 0.35` AND does not meet the specific criteria of categories 1–5 | Multi-metric statistical anomaly, sudden atypical user shift, or complex non-linear drift. |
| **`No_Immediate_Issue_Detected`** | `Predicted_Probability < 0.35` AND no acute KPI violations | All key performance indicators operate within nominal historical baselines. |

---

## 3. Recommended Investigation Areas & Checklists

To answer **"What should the operator do next?"**, every flagged asset receives a recommended investigation area, concrete operational directive, and a structured 5-point checklist:

| Recommended Action Category | Operational Directive | Standard 5-Point Investigation Checklist |
| :--- | :--- | :--- |
| **`Capacity_Investigation`** | Check traffic distribution, resource utilization, and sector capacity. Review subscriber load patterns and evaluate temporary traffic balancing or capacity augmentation if utilization remains elevated. | 1. Check current traffic load and connected-user trend.<br>2. Check resource utilization and capacity margin.<br>3. Compare current traffic with the same local time yesterday.<br>4. Check whether nearby assets show similar congestion patterns.<br>5. Review whether traffic load balancing or capacity augmentation is needed. |
| **`Radio_Coverage_Investigation`** | Inspect radio frequency coverage, antenna alignment, transmission power, and interference levels. Review localized call-drop patterns and consider remote tilt optimization. | 1. Check signal strength distribution across sectors.<br>2. Verify transmission power and antenna tilt status.<br>3. Inspect interference and noise floor metrics.<br>4. Review localized call-drop and handover failure patterns.<br>5. Determine whether physical antenna inspection or remote tilt tuning is required. |
| **`Backhaul_Investigation`** | Check transport link connectivity, router queue health, and upstream routing paths. Run optical loopback tests and verify backhaul interface error counters. | 1. Check latency and packet-loss progression over time.<br>2. Verify that radio signal strength remains stable.<br>3. Compare current transport latency with the same time yesterday.<br>4. Check transport/backhaul interface connectivity, optical levels, and routing paths.<br>5. Review whether neighboring assets share the same transport bottleneck. |
| **`Hardware_Resource_Investigation`** | Inspect processor and memory load, thermal sensor readings, and recent configuration or maintenance logs. Schedule controlled software service recycling or component diagnostic checks if utilization does not normalize. | 1. Check CPU, memory, and buffer pool utilization.<br>2. Verify internal temperature and cooling fan status.<br>3. Inspect system error logs for kernel, memory leak, or process crashes.<br>4. Check recent maintenance, configuration, or firmware change logs.<br>5. Schedule controlled service restart or hardware diagnostic routine. |
| **`Data_Quality_Review`** | Verify telemetry ingestion integrity, sensor calibration, and reporting intervals. Validate measurement quality and monitor the next observation cycle. | 1. Validate telemetry timestamp alignment and report freshness.<br>2. Check sensor calibration and telemetry agent logs.<br>3. Verify whether neighboring cells observe similar readings.<br>4. Monitor metric progression closely at the next observation cycle.<br>5. Escalate to engineering if unexpected patterns persist. |
| **`Monitor_For_Change`** | Monitor this asset closely; degradation risk is elevated for the next observation cycle. Cross-reference with neighboring cells. | 1. Flag asset on NOC surveillance dashboard for prioritized tracking.<br>2. Review 6-hour metric velocity.<br>3. Compare performance against neighboring sectors.<br>4. Prepare provisional load-shedding configurations if degradation worsens. |
| **`No_Action_Required`** | Continue routine automated telemetry surveillance; all key network health indicators remain within nominal baselines. | 1. Verify that automated background telemetry polling remains active.<br>2. No manual intervention required at this observation cycle. |

---

## 4. Priority Scoring & Urgency Rating Formulas

### A. Priority Score Formula
The continuous Priority Score ranks assets for operator attention on a $[0.000, 1.000]$ scale:

$$\text{Priority\_Score} = (0.45 \times \text{Operational\_Severity\_Score}) + (0.35 \times \text{Normalized\_Connected\_User\_Impact\_Proxy}) + (0.20 \times \text{Asset\_Criticality\_Weight})$$

* **Operational Severity Score ($0.00$ to $1.00$):**
  * `1.00 (Critical)`: $P \ge 0.70$ with acute telemetry breach (`Packet_Loss >= 5.0%` OR `Latency >= 120 ms` OR `Utilization >= 90%` OR `Call_Drop_Rate >= 5.0%`).
  * `0.60 (Major)`: $P \ge 0.50$ with moderate telemetry breach (`Packet_Loss >= 2.0%` OR `Latency >= 80 ms` OR `Utilization >= 75%` OR `Call_Drop_Rate >= 2.0%`), OR $P \ge 0.80$.
  * `0.25 (Minor)`: $0.35 \le P < 0.50$ (Surveillance watchlist).
  * `0.00 (Nominal)`: $P < 0.35$.
* **Normalized Connected User Impact Proxy ($0.00$ to $1.00$):**
  $$\text{User\_Impact} = \min\left(1.0, \max\left(0.0, \frac{\text{Connected\_Users}}{12,000.0}\right)\right)$$
  *(For Network Gateways, User Impact is exactly $0.00$ as gateways route packet traffic rather than direct subscriber radio links).*
* **Asset Criticality Weight ($0.00$ to $1.00$):**
  * `Macro Cell Tower`: **`1.00`** | `Network Gateway`: **`0.90`** | `Base Station`: **`0.80`** | `Small Cell`: **`0.50`**

### B. Urgency Assignment Rules
* **`Critical`**: Priority Score $\ge 0.70$ OR ($P \ge 0.70$ and Operational Severity $= 1.00$). Action required within 1 hour.
* **`High`**: Priority Score $\ge 0.50$ OR $P \ge 0.55$ (Dispatch Mode threshold). Action scheduled within 2–4 hours.
* **`Medium`**: Priority Score $\ge 0.30$ OR $0.35 \le P < 0.55$ (Surveillance Mode threshold). Non-intrusive surveillance and pre-incident diagnostic tracking.
* **`Low`**: $P < 0.35$ AND Priority Score $< 0.30$. Routine surveillance.

---

## 5. Model Confidence Calibration

Confidence ratings express statistical model certainty rather than operational infallibility:
* **`Very High Confidence`**: Model Probability $P \ge 0.80$.
* **`High Confidence`**: Model Probability $0.60 \le P < 0.80$.
* **`Medium Confidence`**: Model Probability $0.40 \le P < 0.60$.
* **`Low Confidence`**: Model Probability $P < 0.40$.

---

## 6. Examples of Generated Explanations

### Example 1: Congestion-Like Pattern (`NEX-00001` — Macro Cell Tower)
> **Synthesized Explanation:**  
> "Resource utilization is heavy at 84.0%; traffic load is elevated at 82.5%. Latency increased by 18.0 ms compared with the previous reading; resource utilization increased by 12.0 percentage points. Resource utilization is 16.5 percentage points higher than yesterday. Latency, traffic load, and resource utilization have trended upward concurrently. Traffic load and resource utilization are high while latency is rising and throughput is falling. This pattern is consistent with congestion or capacity-related degradation. The model predicts a 74.4% probability of network degradation at the next scheduled 6-hour observation. Confidence is High (model-based statistical estimate, not a certainty).  
> *Disclaimer: NEXUSNET provides likely issue categories and investigation guidance based on synthetic simulation; it does not diagnose exact physical root causes or automatically repair network issues.*"

### Example 2: Backhaul Degradation Pattern (`NEX-00042` — Base Station)
> **Synthesized Explanation:**  
> "Round-trip latency is elevated at 112.5 ms; packet loss is high at 3.80%. Latency increased by 45.0 ms compared with the previous reading; packet loss increased by 2.10 percentage points. Latency is 52.0 ms higher than at the same local time yesterday; packet loss is 2.40 percentage points higher than yesterday. Latency and packet loss have trended upward concurrently while radio signal strength remains stable. Packet loss and latency have escalated significantly while radio signal strength remains stable. This pattern is consistent with backhaul or transport link degradation. The model predicts a 68.2% probability of network degradation at the next scheduled 6-hour observation. Confidence is High (model-based statistical estimate, not a certainty).  
> *Disclaimer: NEXUSNET provides likely issue categories and investigation guidance based on synthetic simulation; it does not diagnose exact physical root causes or automatically repair network issues.*"

### Example 3: Normal Operational Asset (`NEX-00001` — Baseline Reading)
> **Synthesized Explanation:**  
> "Key telemetry metrics are operating within nominal baseline bounds. Telemetry remained relatively stable compared with the previous 6-hour observation. 24-hour diurnal telemetry tracks closely with expected daily baseline rhythms. Telemetry trajectories exhibit steady baseline stability without acute trend divergence. All key performance indicators are stable and within nominal operating thresholds. No immediate network degradation pattern is detected. The model predicts a 4.6% probability of network degradation at the next scheduled 6-hour observation. Confidence is Low (model-based statistical estimate, not a certainty).  
> *Disclaimer: NEXUSNET provides likely issue categories and investigation guidance based on synthetic simulation; it does not diagnose exact physical root causes or automatically repair network issues.*"

---

## 7. Operational Limitations & Technical Caveats

1. **Simulation Bounds:** All heuristics, rules, and weighting factors are calibrated to the NEXUSNET synthetic network topology and do not directly translate to live telecom operating centers without domain-specific re-benchmarking.
2. **General Investigation Guidance:** Action directives suggest standard operational diagnostic steps (e.g. optical tests, RF spectrum sweeps, firmware review) to assist triage personnel. They do not constitute guaranteed remedies.
3. **Absence of Real-Time Control Plane Integration:** NEXUSNET is an advisory decision-support system. It does not interface directly with Element Management Systems (EMS) or execute automated physical control-plane modifications.
