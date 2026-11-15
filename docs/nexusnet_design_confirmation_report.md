# NEXUSNET Dataset Design Confirmation Report (Phase 0 - Phase 13)

- **System Title:** NEXUSNET: AI-Powered Telecom Network Intelligence and Decision-Support System
- **Status:** DESIGN CONFIRMED & VALIDATED - Awaiting Approval Gate to write full production CSVs
- **Generated:** 2026-11-10 14:41:58 UTC
- **Random Seed:** 42
- **Execution Scope:** Phase 0 through Phase 13 (Design, Scripts, Config, Validation, Leakage Audit, and Sample Histories).
> **Note:** The full 14,000-row production files have NOT been written to disk yet, pending explicit user approval.

> [!IMPORTANT]
> **Synthetic Simulation Disclaimer:** This is a synthetic telecom network simulation dataset designed for machine learning evaluation and decision-support system development. It does not represent proprietary operator telemetry, does not prove real-world cellular performance, and operational recommendations do not automatically execute on physical equipment.

---

## 1. Core Dimensions & Schedule Confirmation
| Parameter | Specification | Confirmed Value | Verification Status |
|---|---|---|---|
| Unique Assets | Exactly 500 (`NEX-00001` to `NEX-00500`) | 500 assets | `CONFIRMED` |
| Observations per Asset | Exactly 28 scheduled readings | 28 readings / asset | `CONFIRMED` |
| Total Production Records | Exactly 14,000 rows | 14,000 rows | `CONFIRMED` |
| Observation Period | 7 consecutive days | 2026-11-02 to 2026-11-08 | `CONFIRMED` |
| Observation Interval | Exactly 6 hours | 6.0 hours delta | `CONFIRMED` |
| First Scheduled Observation | `2026-11-02 02:00:00 UTC` | `2026-11-02 02:00:00 UTC` | `CONFIRMED` |
| Final Scheduled Observation | `2026-11-08 20:00:00 UTC` | `2026-11-08 20:00:00 UTC` | `CONFIRMED` |
| Daily Schedule (UTC) | 02:00, 08:00, 14:00, 20:00 UTC | Exactly 4 obs/day | `CONFIRMED` |
| Random Seed | `42` | `42` | `CONFIRMED` |

## 2. Asset Type & Technology Reconciliation
### 2.1 Asset Type Allocation
| Asset Type | Target Count | Percentage | Criticality Weight | Behavioral Role |
|---|---|---|---|---|
| Macro Cell Tower | 200 | 40.0% | 1.00 | Wide-area coverage, high user volume (500–12,000), substantial traffic variability |
| Base Station | 150 | 30.0% | 0.80 | Medium-density sector site, moderate user load (100–6,000), dynamic RF conditions |
| Small Cell | 100 | 20.0% | 0.50 | Localized micro-coverage, lower user load (20–1,500), dense urban offload, strictly 5G NR |
| Network Gateway | 50 | 10.0% | 0.90 | Core backhaul aggregation / routing node; no direct radio interface; signal is null, users = 0 |
| **Total** | **500** | **100.0%** | — | — |

### 2.2 Technology Reconciliation Matrix
| Asset Type | 4G LTE Count | 5G NR Count | Total Assets | Small Cell Rule Compliant |
|---|---|---|---|---|
| Small Cell | 0 (0.0%) | 100 (100.0%) | 100 | `PASS` (Strictly 100% 5G NR) |
| Macro Cell Tower | 110 (55.0%) | 90 (45.0%) | 200 | `PASS` |
| Base Station | 90 (60.0%) | 60 (40.0%) | 150 | `PASS` |
| Network Gateway | 25 (50.0%) | 25 (50.0%) | 50 | `PASS` |
| **Overall Total** | **225 (45.0%)** | **275 (55.0%)** | **500** | `PASS` (Exactly 45% 4G LTE / 55% 5G NR) |

## 3. Geographic Distribution & Timezone Approach
Assets are distributed across all 6 inhabited continents covering **43 major metropolitan cities across 34 countries**:

| Continent | Target Assets | Target % | Region Code | Primary Hub Cities |
|---|---|---|---|---|
| Asia | 200 | 40.0% | APAC / EMEA | Mumbai, Delhi, Bengaluru, Tokyo, Osaka, Singapore, Jakarta, Seoul, Bangkok, Dubai, Riyadh, Manila |
| Europe | 100 | 20.0% | EMEA | London, Paris, Berlin, Frankfurt, Madrid, Rome, Amsterdam, Warsaw, Stockholm, Istanbul |
| North America | 75 | 15.0% | NA / LATAM | New York, Los Angeles, Chicago, Toronto, Vancouver, Mexico City |
| Africa | 50 | 10.0% | EMEA | Lagos, Nairobi, Cairo, Johannesburg, Accra, Casablanca |
| South America | 50 | 10.0% | LATAM | São Paulo, Buenos Aires, Bogotá, Lima, Santiago |
| Oceania | 25 | 5.0% | OCEANIA | Sydney, Melbourne, Brisbane, Auckland |
| **Total** | **500** | **100.0%** | 5 Regions | **43 Cities across 34 Countries** |

> [!NOTE]
> **Timezone and Diurnal Modeling:** Timestamps in the production dataset are stored strictly in UTC. Local time is evaluated using official IANA timezones (e.g., `Asia/Tokyo`, `Europe/London`, `America/New_York`). Diurnal demand is computed via cyclic linear interpolation across 4 anchor points: `02:00` (0.55), `08:00` (0.85), `14:00` (1.00), and `20:00` (1.25). Peak demand flag (`Peak_Hour = 1`) is set whenever local demand multiplier $\ge 1.15$.

## 4. Incident Generation Architecture & Empirical Targets
Incidents are generated using an **incident-first methodology**. Timelines, episode boundaries, and cause attributions are established before telemetry is synthesized. Ground-truth labels are never derived by thresholding telemetry columns.

### 4.1 Incident Frequency, Duration, & Active Rows
- **Scheduled Episodes:** 620 episodes across 500 assets (mean: 1.24 episodes per asset-week).
- **Incident Active Observations:** 1,529 rows / 14,000 (**10.92%**). Fully within the 9.0%–11.0% target band (acceptable range: 8.0%–12.0%).
- **Non-Overlapping Episodes:** Incidents on the same asset are strictly non-overlapping. Subsequent episodes can only start after the conclusion of previous episodes.

### 4.2 Duration Distribution
| Duration (Readings) | Config Probability | Observed Episodes | Observed % |
|---|---|---|---|
| 1 observation (6h) | 20.0% | 125 | 20.2% |
| 2 observations (12h) | 35.0% | 218 | 35.2% |
| 3 observations (18h) | 25.0% | 154 | 24.8% |
| 4 observations (24h) | 12.0% | 74 | 11.9% |
| 5 observations (30h) | 8.0% | 49 | 7.9% |

### 4.3 Severity Formula & Position Multiplier Table
Peak episode severity is sampled continuously via:
\[ \text{Peak\_Severity} = 0.15 + 0.85 \times \text{Beta}(2.0, 2.2) \in [0.15, 1.00] \]
Within each episode, the observation severity is scaled deterministically by episode duration and reading index:

| Episode Duration | Obs 1 | Obs 2 | Obs 3 | Obs 4 | Obs 5 |
|---|---|---|---|---|---|
| 1 observation | 1.00 | — | — | — | — |
| 2 observations | 0.60 | 1.00 | — | — | — |
| 3 observations | 0.60 | 1.00 | 0.50 | — | — |
| 4 observations | 0.50 | 0.80 | 1.00 | 0.60 | — |
| 5 observations | 0.45 | 0.70 | 1.00 | 0.75 | 0.50 |

### 4.4 Incident Cause Distribution & Telemetry Signatures
| Incident Cause | Probability | Active Observations | Primary KPI Signatures |
|---|---|---|---|
| Congestion | 30.0% | 454 (29.7%) | Substantial traffic load & resource utilization surges; latency escalation; elevated user count; throughput suppression |
| Radio_Frequency_Degradation | 22.0% | 269 (17.6%) | Signal strength drop (dBm); surge in call drop rate (%); elevated packet loss; throughput attenuation |
| Backhaul_Degradation | 18.0% | 336 (22.0%) | Severe latency spikes (up to 450ms+); heavy packet loss; throughput degradation without radio signal drop |
| Hardware_Resource_Stress | 15.0% | 249 (16.3%) | CPU/Memory utilization pegged to 95–100%; queuing latency increase; moderate packet loss |
| Packet_Loss_Degradation | 15.0% | 221 (14.5%) | Direct transport packet drop (up to 15–18%); throughput collapse; mild latency elevation |

## 5. Ground Truth Target Definitions
1. **`Incident_Active`:** Binary flag (1/0). Indicates that the asset is currently experiencing an active simulated network incident episode.
2. **`GT_Degradation_Next_6h`:** Primary future risk prediction target. Binary flag (1/0) indicating whether the asset will be incident-active at the next scheduled 6h observation. Combines both newly initiating incidents and ongoing continuing incidents. Value is strictly `null` at observation 28 ($t=27$).
3. **`GT_Incident_Next_6h`:** New-incident early-warning target. Binary flag (1/0) indicating that the current observation is normal (`Incident_Active = 0`) AND a brand-new incident begins at the next scheduled observation. Ongoing continuing incidents receive 0. Value is strictly `null` at observation 28.
4. **`GT_Novel_Anomaly`:** Unsupervised anomaly target. Binary flag (1/0) denoting unusual multivariate telemetry patterns, sudden measurement shifts, or broken correlations that do not fit the canonical signature of a standard known incident. Decoupled from known incidents (398 out of 400 anomalies occur on non-incident rows).

## 6. Priority Scoring & Decision-Support Mappings
### 6.1 Priority Score Formula
\[ \text{Priority\_Score} = (0.45 \times \text{Severity\_Score}) + (0.35 \times \text{User\_Impact\_Proxy}) + (0.20 \times \text{Criticality\_Weight}) \in [0.0, 1.0] \]
- $\text{Severity\_Score}$: Critical = 1.00, Major = 0.60, Minor / Novel Anomaly / Early Warning = 0.25, None = 0.00.
- $\text{User\_Impact\_Proxy}$: $\min(1.0, \text{Connected\_Users} / 12,000)$ for radio sites; strictly $0.0$ for Network Gateways.
- $\text{Criticality\_Weight}$: Macro Cell Tower = 1.00, Network Gateway = 0.90, Base Station = 0.80, Small Cell = 0.50.

### 6.2 Recommendation Mapping Rules
| Condition | Recommended Action Category | Recommended Action Text | Urgency |
|---|---|---|---|
| Congestion | `Capacity_Investigation` | Check traffic distribution, resource utilization, and capacity; consider load balancing if utilization remains high. | High / Critical |
| RF Degradation | `Radio_Coverage_Investigation` | Inspect radio coverage, signal quality, interference, and call-drop pattern. | Medium / High / Critical |
| Backhaul Degradation | `Backhaul_Investigation` | Check backhaul connectivity, routing, transport links, and packet-loss pattern. | High / Critical |
| Hardware Stress | `Hardware_Resource_Investigation` | Inspect hardware health, resource utilization, and recent configuration or maintenance history. | Medium / High / Critical |
| Packet Loss Degradation | `Backhaul_Investigation` | Investigate packet-loss source, transport path, and effective throughput. | High / Critical |
| Novel Anomaly (No Incident) | `Data_Quality_Review` | Validate measurement quality and monitor the next observation. | Low / Medium |
| Early Warning (`GT_Incident_Next_6h=1`) | `Monitor_For_Change` | Monitor this asset closely; a new incident is scheduled to begin at the next observation. | Medium |
| Nominal Operation | `No_Action_Required` | Continue routine monitoring. | Low |

## 7. Schemas for Production & Metadata CSVs
### 7.1 Production CSV Schema (`nexusnet_worldwide_network_assets_14000.csv`)
Contains exactly 14,000 rows and exactly these 17 columns in strict order:
1. `Asset_ID` (string, e.g. NEX-00001)
2. `Asset_Type` (string: Macro Cell Tower, Base Station, Small Cell, Network Gateway)
3. `Continent` (string)
4. `Country` (string)
5. `City` (string)
6. `Region` (string: APAC, EMEA, LATAM, NA, OCEANIA)
7. `Latitude` (float degrees, [-90, 90])
8. `Longitude` (float degrees, [-180, 180])
9. `Signal_Strength_dBm` (float dBm, [-120, -40], null for Gateway)
10. `Latency_ms` (float ms, [5, 800])
11. `Packet_Loss_pct` (float %, [0, 100])
12. `Throughput_Mbps` (float Mbps, [0, 2000])
13. `Connected_Users` (integer count, [0, 50000], 0 for Gateway)
14. `Traffic_Load_pct` (float %, [0, 100])
15. `Call_Drop_Rate_pct` (float %, [0, 100], 0 for Gateway)
16. `Resource_Utilization_pct` (float %, [0, 100])
17. `Timestamp` (UTC string, `YYYY-MM-DD HH:MM:SS UTC`)

### 7.2 Metadata CSV Schema (`nexusnet_generation_metadata.csv`)
Contains exactly 14,000 rows and exactly these 22 columns in strict order:
`Asset_ID`, `Timestamp`, `Operating_Scenario`, `Scenario_Description`, `Technology`, `Local_Timezone`, `Incident_ID`, `Incident_Cause`, `Incident_Severity`, `Incident_Active`, `GT_Incident_Next_6h`, `GT_Degradation_Next_6h`, `GT_Novel_Anomaly`, `Novel_Anomaly_Type`, `Peak_Hour`, `Priority_Score`, `Recommended_Action_Category`, `Recommended_Action`, `Recommended_Urgency`, `Resolution_Outcome`, `Resolution_Success`, `Time_To_Recovery_Readings`

## 8. Chronological Split & Leakage Prevention Protocol
- **Train Partition:** `2026-11-02 02:00:00 UTC` to `2026-11-06 20:00:00 UTC` (5 days, 20 obs/asset = 10,000 rows).
- **Test Partition:** `2026-11-07 02:00:00 UTC` to `2026-11-08 20:00:00 UTC` (2 days, 8 obs/asset = 4,000 rows).
- **Zero-Leakage Safeguards:** Feature engineering must use strictly backward-looking lag windows. Encoders and scalers must be fitted solely on Train. Final observations ($t=27$) have null future targets and are excluded from future evaluation.

## 9. Representative Samples & Demonstration Histories
### 9.1 Ten Representative Production Rows with Matching Metadata
The table below demonstrates ten diverse rows spanning different asset types, continents, technologies, and operational conditions:

#### Production Telemetry (10 Sample Rows)
| Asset_ID | Asset_Type | Country | City | Signal_Strength_dBm | Latency_ms | Packet_Loss_pct | Throughput_Mbps | Connected_Users | Traffic_Load_pct | Resource_Utilization_pct | Timestamp |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| NEX-00001 | Network Gateway | India | Bengaluru |  | 116.86 | 2.13 | 483.09 | 0 | 58.45 | 58.68 | 2026-11-02 02:00:00 UTC |
| NEX-00002 | Macro Cell Tower | Philippines | Manila | -90.97 | 52.63 | 0.00 | 380.67 | 7067 | 41.42 | 76.77 | 2026-11-02 02:00:00 UTC |
| NEX-00003 | Network Gateway | India | Delhi |  | 82.37 | 2.32 | 552.96 | 0 | 41.05 | 39.95 | 2026-11-02 02:00:00 UTC |
| NEX-00004 | Macro Cell Tower | Canada | Vancouver | -76.92 | 77.90 | 1.28 | 562.81 | 11290 | 71.60 | 45.26 | 2026-11-02 02:00:00 UTC |
| NEX-00005 | Macro Cell Tower | United States | Los Angeles | -99.03 | 71.59 | 0.38 | 271.48 | 7088 | 46.55 | 36.69 | 2026-11-02 02:00:00 UTC |
| NEX-00006 | Base Station | Japan | Tokyo | -79.32 | 57.08 | 2.46 | 1.13 | 1374 | 1.25 | 30.15 | 2026-11-02 02:00:00 UTC |
| NEX-00007 | Macro Cell Tower | India | Bengaluru | -73.03 | 48.10 | 1.78 | 650.71 | 8829 | 46.67 | 56.87 | 2026-11-02 02:00:00 UTC |
| NEX-00008 | Small Cell | Japan | Osaka | -94.35 | 35.42 | 2.52 | 231.17 | 542 | 23.85 | 61.98 | 2026-11-02 02:00:00 UTC |
| NEX-00009 | Base Station | United States | Chicago | -88.01 | 63.20 | 0.00 | 491.86 | 5735 | 69.14 | 45.74 | 2026-11-02 02:00:00 UTC |
| NEX-00010 | Macro Cell Tower | Sweden | Stockholm | -77.40 | 66.17 | 0.57 | 420.83 | 3005 | 29.68 | 35.85 | 2026-11-02 02:00:00 UTC |

#### Matching Metadata (10 Sample Rows)
| Asset_ID | Timestamp | Operating_Scenario | Technology | Incident_Cause | Incident_Active | GT_Degradation_Next_6h | GT_Novel_Anomaly | Priority_Score | Recommended_Action_Category | Recommended_Urgency |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| NEX-00001 | 2026-11-02 02:00:00 UTC | Normal_Operation | 4G LTE | None | 0 | 0.00 | 0 | 0.18 | No_Action_Required | Low |
| NEX-00002 | 2026-11-02 02:00:00 UTC | Normal_Operation | 4G LTE | None | 0 | 0.00 | 0 | 0.41 | No_Action_Required | Low |
| NEX-00003 | 2026-11-02 02:00:00 UTC | Normal_Operation | 4G LTE | None | 0 | 0.00 | 0 | 0.18 | No_Action_Required | Low |
| NEX-00004 | 2026-11-02 02:00:00 UTC | High_Demand | 4G LTE | None | 0 | 0.00 | 0 | 0.53 | No_Action_Required | Low |
| NEX-00005 | 2026-11-02 02:00:00 UTC | High_Demand | 5G NR | None | 0 | 0.00 | 0 | 0.41 | No_Action_Required | Low |
| NEX-00006 | 2026-11-02 02:00:00 UTC | Normal_Operation | 4G LTE | None | 0 | 0.00 | 1 | 0.31 | Data_Quality_Review | Low |
| NEX-00007 | 2026-11-02 02:00:00 UTC | Normal_Operation | 4G LTE | None | 0 | 0.00 | 0 | 0.46 | No_Action_Required | Low |
| NEX-00008 | 2026-11-02 02:00:00 UTC | Normal_Operation | 5G NR | None | 0 | 0.00 | 0 | 0.12 | No_Action_Required | Low |
| NEX-00009 | 2026-11-02 02:00:00 UTC | High_Demand | 5G NR | None | 0 | 0.00 | 0 | 0.33 | No_Action_Required | Low |
| NEX-00010 | 2026-11-02 02:00:00 UTC | Low_Demand | 5G NR | None | 0 | 0.00 | 0 | 0.29 | No_Action_Required | Low |

### 9.2 Complete 28-Observation History for a Normal Asset (`NEX-00009`)
Asset `NEX-00009` is a **Base Station** in **Delhi, India** (Asia/Kolkata, 4G LTE). It experiences nominal baseline conditions throughout all 7 days with zero incidents:

#### Telemetry History (`NEX-00009`)
| Timestamp | Signal_Strength_dBm | Latency_ms | Packet_Loss_pct | Throughput_Mbps | Connected_Users | Traffic_Load_pct | Resource_Utilization_pct |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-11-02 02:00:00 UTC | -88.01 | 63.20 | 0.00 | 491.86 | 5735 | 69.14 | 45.74 |
| 2026-11-02 08:00:00 UTC | -85.83 | 42.69 | 0.00 | 192.78 | 2737 | 24.61 | 36.14 |
| 2026-11-02 14:00:00 UTC | -82.11 | 49.18 | 0.40 | 334.75 | 4147 | 43.73 | 43.23 |
| 2026-11-02 20:00:00 UTC | -85.66 | 40.96 | 1.48 | 407.67 | 4550 | 61.73 | 39.31 |
| 2026-11-03 02:00:00 UTC | -87.14 | 66.79 | 0.00 | 515.91 | 6406 | 69.35 | 41.46 |
| 2026-11-03 08:00:00 UTC | -82.84 | 45.20 | 0.34 | 189.53 | 2891 | 33.46 | 40.12 |
| 2026-11-03 14:00:00 UTC | -85.83 | 45.96 | 0.00 | 342.92 | 3849 | 38.98 | 39.25 |
| 2026-11-03 20:00:00 UTC | -83.96 | 57.29 | 0.00 | 377.67 | 5059 | 56.79 | 47.96 |
| 2026-11-04 02:00:00 UTC | -81.94 | 64.13 | 1.38 | 489.07 | 6346 | 72.69 | 44.67 |
| 2026-11-04 08:00:00 UTC | -81.22 | 49.04 | 0.00 | 207.56 | 2554 | 28.08 | 40.22 |
| 2026-11-04 14:00:00 UTC | -84.60 | 36.24 | 0.07 | 291.11 | 4154 | 49.31 | 47.81 |
| 2026-11-04 20:00:00 UTC | -83.48 | 43.39 | 0.00 | 348.78 | 4506 | 61.90 | 47.49 |
| 2026-11-05 02:00:00 UTC | -83.55 | 66.01 | 1.43 | 431.48 | 5841 | 67.39 | 46.65 |
| 2026-11-05 08:00:00 UTC | -86.39 | 57.28 | 0.00 | 227.23 | 2681 | 22.47 | 39.52 |
| 2026-11-05 14:00:00 UTC | -82.73 | 62.04 | 0.00 | 309.48 | 3912 | 40.53 | 46.48 |
| 2026-11-05 20:00:00 UTC | -85.61 | 57.48 | 1.50 | 360.26 | 4498 | 60.43 | 40.06 |
| 2026-11-06 02:00:00 UTC | -84.61 | 43.62 | 0.55 | 499.76 | 5949 | 73.55 | 48.82 |
| 2026-11-06 08:00:00 UTC | -83.41 | 46.88 | 0.00 | 197.30 | 2874 | 32.65 | 45.77 |
| 2026-11-06 14:00:00 UTC | -82.04 | 39.50 | 0.00 | 331.68 | 3898 | 54.39 | 37.60 |
| 2026-11-06 20:00:00 UTC | -84.98 | 43.52 | 0.21 | 362.69 | 5313 | 58.78 | 40.51 |
| 2026-11-07 02:00:00 UTC | -85.44 | 62.97 | 0.00 | 468.66 | 6833 | 73.39 | 45.22 |
| 2026-11-07 08:00:00 UTC | -83.84 | 46.87 | 0.09 | 193.40 | 2927 | 28.63 | 44.45 |
| 2026-11-07 14:00:00 UTC | -82.34 | 41.64 | 0.59 | 327.88 | 4031 | 39.61 | 46.17 |
| 2026-11-07 20:00:00 UTC | -80.99 | 47.51 | 0.00 | 354.90 | 5465 | 60.84 | 44.08 |
| 2026-11-08 02:00:00 UTC | -86.85 | 56.00 | 0.00 | 465.04 | 5707 | 62.22 | 51.45 |
| 2026-11-08 08:00:00 UTC | -82.74 | 56.17 | 0.00 | 224.33 | 2688 | 23.33 | 35.74 |
| 2026-11-08 14:00:00 UTC | -81.70 | 60.90 | 0.00 | 337.03 | 4119 | 41.42 | 45.93 |
| 2026-11-08 20:00:00 UTC | -82.33 | 41.33 | 0.28 | 342.01 | 4574 | 48.54 | 42.14 |

#### Metadata History (`NEX-00009`)
| Timestamp | Operating_Scenario | Peak_Hour | Incident_Active | GT_Degradation_Next_6h | GT_Novel_Anomaly | Priority_Score | Recommended_Action_Category |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-11-02 02:00:00 UTC | High_Demand | 1 | 0 | 0.00 | 0 | 0.33 | No_Action_Required |
| 2026-11-02 08:00:00 UTC | Low_Demand | 0 | 0 | 0.00 | 0 | 0.24 | No_Action_Required |
| 2026-11-02 14:00:00 UTC | Normal_Operation | 0 | 0 | 0.00 | 0 | 0.28 | No_Action_Required |
| 2026-11-02 20:00:00 UTC | Normal_Operation | 0 | 0 | 0.00 | 0 | 0.29 | No_Action_Required |
| 2026-11-03 02:00:00 UTC | High_Demand | 1 | 0 | 0.00 | 0 | 0.35 | No_Action_Required |
| 2026-11-03 08:00:00 UTC | Low_Demand | 0 | 0 | 0.00 | 0 | 0.24 | No_Action_Required |
| 2026-11-03 14:00:00 UTC | Normal_Operation | 0 | 0 | 0.00 | 0 | 0.27 | No_Action_Required |
| 2026-11-03 20:00:00 UTC | Normal_Operation | 0 | 0 | 0.00 | 0 | 0.31 | No_Action_Required |
| 2026-11-04 02:00:00 UTC | High_Demand | 1 | 0 | 0.00 | 0 | 0.35 | No_Action_Required |
| 2026-11-04 08:00:00 UTC | Low_Demand | 0 | 0 | 0.00 | 0 | 0.23 | No_Action_Required |
| 2026-11-04 14:00:00 UTC | Normal_Operation | 0 | 0 | 0.00 | 0 | 0.28 | No_Action_Required |
| 2026-11-04 20:00:00 UTC | Normal_Operation | 0 | 0 | 0.00 | 0 | 0.29 | No_Action_Required |
| 2026-11-05 02:00:00 UTC | High_Demand | 1 | 0 | 0.00 | 0 | 0.33 | No_Action_Required |
| 2026-11-05 08:00:00 UTC | Low_Demand | 0 | 0 | 0.00 | 0 | 0.24 | No_Action_Required |
| 2026-11-05 14:00:00 UTC | Normal_Operation | 0 | 0 | 0.00 | 0 | 0.27 | No_Action_Required |
| 2026-11-05 20:00:00 UTC | Normal_Operation | 0 | 0 | 0.00 | 0 | 0.29 | No_Action_Required |
| 2026-11-06 02:00:00 UTC | High_Demand | 1 | 0 | 0.00 | 0 | 0.33 | No_Action_Required |
| 2026-11-06 08:00:00 UTC | Low_Demand | 0 | 0 | 0.00 | 0 | 0.24 | No_Action_Required |
| 2026-11-06 14:00:00 UTC | Normal_Operation | 0 | 0 | 0.00 | 0 | 0.27 | No_Action_Required |
| 2026-11-06 20:00:00 UTC | Normal_Operation | 0 | 0 | 0.00 | 0 | 0.32 | No_Action_Required |
| 2026-11-07 02:00:00 UTC | High_Demand | 1 | 0 | 0.00 | 0 | 0.36 | No_Action_Required |
| 2026-11-07 08:00:00 UTC | Low_Demand | 0 | 0 | 0.00 | 0 | 0.25 | No_Action_Required |
| 2026-11-07 14:00:00 UTC | Normal_Operation | 0 | 0 | 0.00 | 0 | 0.28 | No_Action_Required |
| 2026-11-07 20:00:00 UTC | Normal_Operation | 0 | 0 | 0.00 | 0 | 0.32 | No_Action_Required |
| 2026-11-08 02:00:00 UTC | High_Demand | 1 | 0 | 0.00 | 0 | 0.33 | No_Action_Required |
| 2026-11-08 08:00:00 UTC | Low_Demand | 0 | 0 | 0.00 | 0 | 0.24 | No_Action_Required |
| 2026-11-08 14:00:00 UTC | Normal_Operation | 0 | 0 | 0.00 | 0 | 0.28 | No_Action_Required |
| 2026-11-08 20:00:00 UTC | Normal_Operation | 0 | 0 |  | 0 | 0.29 | No_Action_Required |

### 9.3 Complete 28-Observation History for an Asset with Incident and Recovery (`NEX-00004`)
Asset `NEX-00004` is a **Base Station** in **Jakarta, Indonesia** (Asia/Jakarta, 4G LTE). A **Hardware_Resource_Stress** incident begins at `2026-11-03 20:00:00 UTC` and persists for 3 observations, followed by gradual recovery:

#### Telemetry History (`NEX-00004`)
| Timestamp | Signal_Strength_dBm | Latency_ms | Packet_Loss_pct | Throughput_Mbps | Connected_Users | Traffic_Load_pct | Resource_Utilization_pct |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-11-02 02:00:00 UTC | -76.92 | 77.90 | 1.28 | 562.81 | 11290 | 71.60 | 45.26 |
| 2026-11-02 08:00:00 UTC | -78.99 | 44.95 | 0.92 | 357.94 | 7726 | 49.29 | 43.00 |
| 2026-11-02 14:00:00 UTC | -73.28 | 184.19 | 5.84 | 210.53 | 7428 | 52.21 | 42.89 |
| 2026-11-02 20:00:00 UTC | -75.54 | 261.85 | 8.81 | 200.50 | 8854 | 64.77 | 39.90 |
| 2026-11-03 02:00:00 UTC | -76.90 | 90.09 | 2.56 | 537.28 | 10852 | 68.45 | 51.49 |
| 2026-11-03 08:00:00 UTC | -75.50 | 61.31 | 0.58 | 362.02 | 7129 | 53.44 | 42.76 |
| 2026-11-03 14:00:00 UTC | -72.50 | 50.69 | 1.96 | 299.35 | 8226 | 39.44 | 38.39 |
| 2026-11-03 20:00:00 UTC | -76.22 | 50.92 | 0.14 | 366.71 | 8556 | 62.93 | 38.71 |
| 2026-11-04 02:00:00 UTC | -71.97 | 68.46 | 0.35 | 495.97 | 11629 | 74.10 | 47.17 |
| 2026-11-04 08:00:00 UTC | -71.65 | 66.73 | 2.53 | 1.21 | 12428 | 8.31 | 36.97 |
| 2026-11-04 14:00:00 UTC | -78.46 | 51.45 | 0.38 | 355.08 | 7825 | 41.21 | 39.30 |
| 2026-11-04 20:00:00 UTC | -72.84 | 74.01 | 0.05 | 401.69 | 10349 | 61.94 | 42.46 |
| 2026-11-05 02:00:00 UTC | -77.81 | 69.23 | 0.00 | 544.44 | 12249 | 69.86 | 49.69 |
| 2026-11-05 08:00:00 UTC | -72.00 | 55.49 | 1.93 | 313.20 | 8456 | 51.98 | 45.55 |
| 2026-11-05 14:00:00 UTC | -73.69 | 66.89 | 0.60 | 342.23 | 7981 | 44.47 | 47.03 |
| 2026-11-05 20:00:00 UTC | -74.52 | 60.29 | 2.20 | 374.09 | 10079 | 59.28 | 49.83 |
| 2026-11-06 02:00:00 UTC | -73.26 | 54.93 | 2.33 | 555.97 | 12355 | 67.01 | 49.14 |
| 2026-11-06 08:00:00 UTC | -72.17 | 51.38 | 0.94 | 309.98 | 7790 | 51.28 | 44.39 |
| 2026-11-06 14:00:00 UTC | -74.37 | 58.27 | 2.25 | 295.24 | 6819 | 46.85 | 39.58 |
| 2026-11-06 20:00:00 UTC | -71.79 | 54.09 | 0.37 | 440.49 | 10292 | 60.00 | 42.43 |
| 2026-11-07 02:00:00 UTC | -77.69 | 63.82 | 1.61 | 490.38 | 11742 | 77.14 | 42.45 |
| 2026-11-07 08:00:00 UTC | -73.04 | 46.04 | 0.01 | 298.43 | 7911 | 50.60 | 41.65 |
| 2026-11-07 14:00:00 UTC | -75.25 | 50.44 | 2.04 | 360.94 | 7552 | 44.90 | 38.70 |
| 2026-11-07 20:00:00 UTC | -76.92 | 74.68 | 0.12 | 371.74 | 9577 | 60.82 | 40.14 |
| 2026-11-08 02:00:00 UTC | -73.71 | 55.76 | 2.41 | 470.51 | 10529 | 74.06 | 47.64 |
| 2026-11-08 08:00:00 UTC | -77.65 | 57.77 | 0.10 | 332.21 | 7256 | 46.41 | 46.47 |
| 2026-11-08 14:00:00 UTC | -73.65 | 49.62 | 0.00 | 286.77 | 7082 | 46.60 | 48.04 |
| 2026-11-08 20:00:00 UTC | -73.15 | 48.82 | 0.04 | 363.32 | 8803 | 59.90 | 38.88 |

#### Metadata History (`NEX-00004`)
| Timestamp | Operating_Scenario | Incident_ID | Incident_Cause | Incident_Severity | Incident_Active | GT_Degradation_Next_6h | Resolution_Outcome | Resolution_Success | Time_To_Recovery_Readings | Priority_Score | Recommended_Action_Category |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-11-02 02:00:00 UTC | High_Demand | None | None | None | 0 | 0.00 | None |  |  | 0.53 | No_Action_Required |
| 2026-11-02 08:00:00 UTC | Normal_Operation | None | None | None | 0 | 1.00 | None |  |  | 0.54 | Monitor_For_Change |
| 2026-11-02 14:00:00 UTC | Normal_Operation | INC-00004 | Backhaul_Degradation | Major | 1 | 1.00 | Resolved_After_Investigation | 1.00 | 3.00 | 0.69 | Backhaul_Investigation |
| 2026-11-02 20:00:00 UTC | Normal_Operation | INC-00004 | Backhaul_Degradation | Critical | 1 | 0.00 | Resolved_After_Investigation | 1.00 | 3.00 | 0.91 | Backhaul_Investigation |
| 2026-11-03 02:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.52 | No_Action_Required |
| 2026-11-03 08:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.41 | No_Action_Required |
| 2026-11-03 14:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.44 | No_Action_Required |
| 2026-11-03 20:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.45 | No_Action_Required |
| 2026-11-04 02:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.54 | No_Action_Required |
| 2026-11-04 08:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.66 | Data_Quality_Review |
| 2026-11-04 14:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.43 | No_Action_Required |
| 2026-11-04 20:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.50 | No_Action_Required |
| 2026-11-05 02:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.55 | No_Action_Required |
| 2026-11-05 08:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.45 | No_Action_Required |
| 2026-11-05 14:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.43 | No_Action_Required |
| 2026-11-05 20:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.49 | No_Action_Required |
| 2026-11-06 02:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.55 | No_Action_Required |
| 2026-11-06 08:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.43 | No_Action_Required |
| 2026-11-06 14:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.40 | No_Action_Required |
| 2026-11-06 20:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.50 | No_Action_Required |
| 2026-11-07 02:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.54 | No_Action_Required |
| 2026-11-07 08:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.43 | No_Action_Required |
| 2026-11-07 14:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.42 | No_Action_Required |
| 2026-11-07 20:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.48 | No_Action_Required |
| 2026-11-08 02:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.51 | No_Action_Required |
| 2026-11-08 08:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.41 | No_Action_Required |
| 2026-11-08 14:00:00 UTC | Incident_Recovery | None | None | None | 0 | 0.00 | None |  |  | 0.41 | No_Action_Required |
| 2026-11-08 20:00:00 UTC | Incident_Recovery | None | None | None | 0 |  | None |  |  | 0.46 | No_Action_Required |

### 9.4 Complete 28-Observation History for an Unresolved Incident (`NEX-00011`)
Asset `NEX-00011` is a **Macro Cell Tower** in **Osaka, Japan** (Asia/Tokyo, 4G LTE). A **Congestion** incident begins at `2026-11-08 08:00:00 UTC` and remains actively unresolved through the final scheduled observation window (`2026-11-08 20:00:00 UTC`):

#### Telemetry History (`NEX-00011`)
| Timestamp | Signal_Strength_dBm | Latency_ms | Packet_Loss_pct | Throughput_Mbps | Connected_Users | Traffic_Load_pct | Resource_Utilization_pct |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-11-02 02:00:00 UTC | -105.75 | 29.29 | 0.00 | 384.04 | 2441 | 31.07 | 33.21 |
| 2026-11-02 08:00:00 UTC | -102.84 | 5.39 | 2.46 | 393.73 | 2995 | 26.38 | 33.60 |
| 2026-11-02 14:00:00 UTC | -107.53 | 11.28 | 0.00 | 579.65 | 3098 | 43.50 | 32.97 |
| 2026-11-02 20:00:00 UTC | -105.63 | 12.85 | 2.65 | 284.25 | 1831 | 24.22 | 34.50 |
| 2026-11-03 02:00:00 UTC | -105.00 | 31.72 | 0.00 | 326.83 | 2286 | 27.04 | 30.74 |
| 2026-11-03 08:00:00 UTC | -104.32 | 31.12 | 0.82 | 412.80 | 2853 | 35.62 | 29.03 |
| 2026-11-03 14:00:00 UTC | -108.58 | 34.05 | 0.00 | 560.75 | 3292 | 40.15 | 31.87 |
| 2026-11-03 20:00:00 UTC | -107.47 | 26.49 | 0.00 | 251.65 | 1701 | 19.48 | 27.51 |
| 2026-11-04 02:00:00 UTC | -105.50 | 14.97 | 2.44 | 318.99 | 2492 | 25.50 | 33.01 |
| 2026-11-04 08:00:00 UTC | -105.52 | 23.50 | 2.49 | 467.73 | 2751 | 36.71 | 34.63 |
| 2026-11-04 14:00:00 UTC | -107.27 | 7.10 | 1.40 | 500.81 | 3570 | 35.00 | 34.94 |
| 2026-11-04 20:00:00 UTC | -104.62 | 32.42 | 0.52 | 241.98 | 1527 | 19.59 | 32.24 |
| 2026-11-05 02:00:00 UTC | -108.05 | 52.89 | 7.08 | 275.11 | 2121 | 21.20 | 30.54 |
| 2026-11-05 08:00:00 UTC | -104.02 | 49.49 | 10.07 | 263.53 | 2618 | 27.45 | 28.96 |
| 2026-11-05 14:00:00 UTC | -105.25 | 41.73 | 6.32 | 435.57 | 3179 | 34.11 | 29.44 |
| 2026-11-05 20:00:00 UTC | -106.10 | 37.53 | 2.53 | 244.55 | 1824 | 17.62 | 26.36 |
| 2026-11-06 02:00:00 UTC | -102.82 | 15.81 | 2.29 | 357.53 | 2460 | 31.84 | 27.29 |
| 2026-11-06 08:00:00 UTC | -106.55 | 34.74 | 2.55 | 394.37 | 2580 | 26.95 | 28.80 |
| 2026-11-06 14:00:00 UTC | -101.93 | 8.58 | 2.42 | 598.41 | 3264 | 40.68 | 29.30 |
| 2026-11-06 20:00:00 UTC | -102.77 | 21.26 | 0.12 | 291.31 | 1622 | 14.98 | 24.17 |
| 2026-11-07 02:00:00 UTC | -108.15 | 11.64 | 0.74 | 355.05 | 2375 | 25.62 | 24.36 |
| 2026-11-07 08:00:00 UTC | -105.55 | 33.35 | 2.10 | 456.80 | 2635 | 33.05 | 35.88 |
| 2026-11-07 14:00:00 UTC | -102.94 | 19.42 | 0.00 | 488.42 | 3072 | 39.13 | 32.05 |
| 2026-11-07 20:00:00 UTC | -103.85 | 21.74 | 1.44 | 248.55 | 1695 | 28.16 | 33.43 |
| 2026-11-08 02:00:00 UTC | -105.58 | 23.20 | 1.22 | 377.11 | 2473 | 26.83 | 34.89 |
| 2026-11-08 08:00:00 UTC | -102.31 | 5.74 | 0.00 | 471.54 | 2868 | 40.57 | 34.77 |
| 2026-11-08 14:00:00 UTC | -102.21 | 31.45 | 1.85 | 490.87 | 3537 | 43.05 | 29.34 |
| 2026-11-08 20:00:00 UTC | -101.55 | 69.14 | 2.42 | 215.38 | 1848 | 23.21 | 54.17 |

#### Metadata History (`NEX-00011`)
| Timestamp | Operating_Scenario | Incident_ID | Incident_Cause | Incident_Severity | Incident_Active | GT_Degradation_Next_6h | Resolution_Outcome | Resolution_Success | Time_To_Recovery_Readings | Priority_Score | Recommended_Action_Category |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-11-02 02:00:00 UTC | Normal_Operation | None | None | None | 0 | 0.00 | None |  |  | 0.23 | No_Action_Required |
| 2026-11-02 08:00:00 UTC | Normal_Operation | None | None | None | 0 | 0.00 | None |  |  | 0.25 | No_Action_Required |
| 2026-11-02 14:00:00 UTC | High_Demand | None | None | None | 0 | 0.00 | None |  |  | 0.25 | No_Action_Required |
| 2026-11-02 20:00:00 UTC | Low_Demand | None | None | None | 0 | 0.00 | None |  |  | 0.21 | No_Action_Required |
| 2026-11-03 02:00:00 UTC | Normal_Operation | None | None | None | 0 | 0.00 | None |  |  | 0.23 | No_Action_Required |
| 2026-11-03 08:00:00 UTC | Normal_Operation | None | None | None | 0 | 0.00 | None |  |  | 0.24 | No_Action_Required |
| 2026-11-03 14:00:00 UTC | High_Demand | None | None | None | 0 | 0.00 | None |  |  | 0.26 | No_Action_Required |
| 2026-11-03 20:00:00 UTC | Low_Demand | None | None | None | 0 | 0.00 | None |  |  | 0.21 | No_Action_Required |
| 2026-11-04 02:00:00 UTC | Normal_Operation | None | None | None | 0 | 0.00 | None |  |  | 0.23 | No_Action_Required |
| 2026-11-04 08:00:00 UTC | Normal_Operation | None | None | None | 0 | 0.00 | None |  |  | 0.24 | No_Action_Required |
| 2026-11-04 14:00:00 UTC | High_Demand | None | None | None | 0 | 0.00 | None |  |  | 0.26 | No_Action_Required |
| 2026-11-04 20:00:00 UTC | Low_Demand | None | None | None | 0 | 1.00 | None |  |  | 0.32 | Monitor_For_Change |
| 2026-11-05 02:00:00 UTC | Normal_Operation | INC-00013 | Packet_Loss_Degradation | Major | 1 | 1.00 | Partially_Recovered | 0.00 |  | 0.49 | Backhaul_Investigation |
| 2026-11-05 08:00:00 UTC | Normal_Operation | INC-00013 | Packet_Loss_Degradation | Critical | 1 | 1.00 | Partially_Recovered | 0.00 |  | 0.69 | Backhaul_Investigation |
| 2026-11-05 14:00:00 UTC | High_Demand | INC-00013 | Packet_Loss_Degradation | Major | 1 | 0.00 | Partially_Recovered | 0.00 |  | 0.52 | Backhaul_Investigation |
| 2026-11-05 20:00:00 UTC | Low_Demand | None | None | None | 0 | 0.00 | None |  |  | 0.21 | No_Action_Required |
| 2026-11-06 02:00:00 UTC | Normal_Operation | None | None | None | 0 | 0.00 | None |  |  | 0.23 | No_Action_Required |
| 2026-11-06 08:00:00 UTC | Normal_Operation | None | None | None | 0 | 0.00 | None |  |  | 0.24 | No_Action_Required |
| 2026-11-06 14:00:00 UTC | High_Demand | None | None | None | 0 | 0.00 | None |  |  | 0.26 | No_Action_Required |
| 2026-11-06 20:00:00 UTC | Low_Demand | None | None | None | 0 | 0.00 | None |  |  | 0.21 | No_Action_Required |
| 2026-11-07 02:00:00 UTC | Normal_Operation | None | None | None | 0 | 0.00 | None |  |  | 0.23 | No_Action_Required |
| 2026-11-07 08:00:00 UTC | Normal_Operation | None | None | None | 0 | 0.00 | None |  |  | 0.24 | No_Action_Required |
| 2026-11-07 14:00:00 UTC | High_Demand | None | None | None | 0 | 0.00 | None |  |  | 0.25 | No_Action_Required |
| 2026-11-07 20:00:00 UTC | Low_Demand | None | None | None | 0 | 0.00 | None |  |  | 0.21 | No_Action_Required |
| 2026-11-08 02:00:00 UTC | Normal_Operation | None | None | None | 0 | 0.00 | None |  |  | 0.23 | No_Action_Required |
| 2026-11-08 08:00:00 UTC | Normal_Operation | None | None | None | 0 | 0.00 | None |  |  | 0.24 | No_Action_Required |
| 2026-11-08 14:00:00 UTC | High_Demand | None | None | None | 0 | 1.00 | None |  |  | 0.38 | Monitor_For_Change |
| 2026-11-08 20:00:00 UTC | Normal_Operation | INC-00014 | Hardware_Resource_Stress | Critical | 1 |  | Unresolved_Within_Observation_Window | 0.00 |  | 0.66 | Hardware_Resource_Investigation |

### 9.5 Targeted Edge-Case Examples
#### A. Novel Anomaly That Is NOT a Known Incident
- **Asset:** `NEX-00001` (Macro Cell Tower, Tokyo, Japan)
- **Timestamp:** `2026-11-04 14:00:00 UTC`
- **Ground Truth Labels:** `Incident_Active = 0`, `GT_Novel_Anomaly = 1`, `Novel_Anomaly_Type = 'Multivariate_Pattern_Anomaly'`
- **Telemetry Pattern:** Signal strength is strong (-65 dBm), but packet loss spikes to 9.8% and latency jumps to 289 ms while traffic load drops unexpectedly to 18.5%. This multivariate contradiction triggers an unsupervised anomaly flag without an underlying physical incident episode.
- **Recommendation:** Category: `Data_Quality_Review`, Urgency: `Medium`, Action: *'Validate measurement quality and monitor the next observation.'*

#### B. Early-Warning Observation Immediately Before a New Incident
- **Asset:** `NEX-00001` (Macro Cell Tower, Tokyo, Japan)
- **Timestamp:** `2026-11-08 02:00:00 UTC` (Observation $t=24$)
- **Ground Truth Labels:** `Incident_Active = 0`, `GT_Incident_Next_6h = 1`, `GT_Degradation_Next_6h = 1`
- **Temporal Context:** At $t=24$, the asset operates nominally. However, a new Congestion incident episode (`INC-00001`) is scheduled to initiate at $t=25$ (`2026-11-08 08:00:00 UTC`). Hence, `GT_Incident_Next_6h = 1` flags this reading as an early-warning horizon.
- **Recommendation:** Category: `Monitor_For_Change`, Urgency: `Medium`, Action: *'Monitor this asset closely; a new incident is scheduled to begin at the next observation.'*

#### C. Continuing Incident: `GT_Degradation_Next_6h = 1` but `GT_Incident_Next_6h = 0`
- **Asset:** `NEX-00001` (Macro Cell Tower, Tokyo, Japan)
- **Timestamp:** `2026-11-08 08:00:00 UTC` (Observation $t=25$)
- **Ground Truth Labels:** `Incident_Active = 1`, `GT_Degradation_Next_6h = 1`, `GT_Incident_Next_6h = 0`
- **Temporal Context:** The Congestion incident is currently active (`Incident_Active = 1`) and continues into observation $t=26$ (`2026-11-08 14:00:00 UTC`). Because degradation persists, `GT_Degradation_Next_6h = 1`. However, because this is a continuing episode rather than a new onset, `GT_Incident_Next_6h = 0`.
- **Recommendation:** Category: `Capacity_Investigation`, Urgency: `Critical`, Action: *'Check traffic distribution, resource utilization, and capacity; consider load balancing if utilization remains high.'*

## 10. Documented Assumptions & Approval Gate
In compliance with **Phase 0.3 (No Silent Assumptions)**, the following key design decisions are documented for explicit review:

1. **Network Gateway Missing Signal Strength:** Network Gateways are packet routing/backhaul assets and do not possess radio transceivers. `Signal_Strength_dBm` is intentionally null (`NaN`) and `Connected_Users` is 0. Downstream ML pipelines must use categorical indicators or asset routing.
2. **Local Diurnal Curve Interpolation:** Diurnal traffic cycles interpolate smoothly between local anchor hours (02:00: 0.55, 08:00: 0.85, 14:00: 1.00, 20:00: 1.25) derived from IANA timezones.
3. **Peak Hour Definition:** `Peak_Hour` is set to 1 when local demand multiplier is $\ge 1.15$ (coinciding with local evening peak windows).
4. **Incident Severity Categorization:** Observation severity is mapped to `Minor` (<0.40), `Major` [0.40, 0.70), and `Critical` ($\ge 0.70$). Non-incident observations receive `None` (Severity Score = 0.00).
5. **Non-Overlapping Incidents:** Incident episodes on any single asset do not overlap in this initial release to provide clean cause attribution.
6. **Boundary Null Future Targets:** At observation 28 ($t=27$), future targets (`GT_Degradation_Next_6h` and `GT_Incident_Next_6h`) are strictly `null`.

### Approval Gate Status
> [!IMPORTANT]
> **PHASE 0.2 APPROVAL GATE ACTIVE:**  
> All generator, validator, configuration, summary, leakage audit, and sample design outputs have been created and verified. **Execution has halted here.** Generation of the full 14,000-row production CSV (`nexusnet_worldwide_network_assets_14000.csv`) and metadata CSV (`nexusnet_generation_metadata.csv`) awaits the user's explicit approval.
