# NEXUSNET Dataset Validation Report
**Overall Status:** `PASS`
**Execution Timestamp:** `2026-11-10 15:09:46 UTC`
This document provides the formal audit and verification results for the NEXUSNET synthetic dataset against all specifications.
## 1. Structural Validation Checklist
| Check Item | Status | Result / Value |
|---|---|---|
| Production row count == 14,000 | `PASS` | 14000 rows |
| Metadata row count == 14,000 | `PASS` | 14000 rows |
| Production column schema exact match (17 cols) | `PASS` | 17 columns |
| Metadata column schema exact match (22 cols) | `PASS` | 22 columns |
| Unique Asset IDs == 500 | `PASS` | 500 unique assets |
| Exactly 28 observations per asset | `PASS` | min=28, max=28 |
| Exact 1:1 row alignment (Asset_ID + Timestamp) | `PASS` | 100% paired |

## 2. Integrity & Quality Validation
| Check Item | Status | Result / Value |
|---|---|---|
| No duplicate Asset_ID + Timestamp pairs | `PASS` | 0 duplicates |
| Non-gateway records zero missing values | `PASS` | 0 missing |
| Network Gateway signal strength 100% null | `PASS` | 1400 / 1400 nulls |
| Network Gateway zero other missing values | `PASS` | 0 missing |
| Stable Asset_Type per asset across 28 observations | `PASS` | max variants = 1 |
| Stable Continent per asset across 28 observations | `PASS` | max variants = 1 |
| Stable Country per asset across 28 observations | `PASS` | max variants = 1 |
| Stable City per asset across 28 observations | `PASS` | max variants = 1 |
| Stable Region per asset across 28 observations | `PASS` | max variants = 1 |
| Stable Latitude per asset across 28 observations | `PASS` | max variants = 1 |
| Stable Longitude per asset across 28 observations | `PASS` | max variants = 1 |
| Stable Technology per asset in metadata | `PASS` | max variants = 1 |
| Stable Local_Timezone per asset in metadata | `PASS` | max variants = 1 |
| Latitude within [-90, 90] | `PASS` | [-37.85873, 59.3638] |
| Longitude within [-180, 180] | `PASS` | [-123.17228, 174.79486] |
| Numeric bounds: Signal_Strength_dBm in [-120.0, -40.0] | `PASS` | min=-120.00, max=-61.02 |
| Numeric bounds: Latency_ms in [5.0, 800.0] | `PASS` | min=5.00, max=455.11 |
| Numeric bounds: Packet_Loss_pct in [0.0, 100.0] | `PASS` | min=0.00, max=17.86 |
| Numeric bounds: Throughput_Mbps in [0.0, 2000.0] | `PASS` | min=1.06, max=2000.00 |
| Numeric bounds: Connected_Users in [0, 50000] | `PASS` | min=0.00, max=13728.00 |
| Numeric bounds: Traffic_Load_pct in [0.0, 100.0] | `PASS` | min=0.00, max=100.00 |
| Numeric bounds: Call_Drop_Rate_pct in [0.0, 100.0] | `PASS` | min=0.00, max=7.94 |
| Numeric bounds: Resource_Utilization_pct in [0.0, 100.0] | `PASS` | min=18.14, max=100.00 |

## 3. Temporal Coherence & Target Integrity
| Check Item | Status | Result / Value |
|---|---|---|
| Timestamp schedule exactly matches 28 UTC points | `PASS` | Matched 2026-11-02 02:00 to 2026-11-08 20:00 |
| Consecutive observation interval exactly 6.0 hours | `PASS` | 6.0h delta |
| GT_Degradation_Next_6h strictly matches next reading | `PASS` | 100% verified |
| GT_Incident_Next_6h strictly early-warning (onset only) | `PASS` | 100% verified |
| Final observation (t=27) future targets strictly null | `PASS` | 500/500 null values |
| Incident_Active percentage within [8.0%, 12.0%] | `PASS` | 10.92% (1529 rows) |

## 4. Key Distributions & Alignment
### Asset Type Distribution
| Asset Type | Count | Percentage |
|---|---|---|
| Base Station | 150 | 30.0% |
| Macro Cell Tower | 200 | 40.0% |
| Network Gateway | 50 | 10.0% |
| Small Cell | 100 | 20.0% |

### Technology Distribution
| Technology | Asset Count | Asset Percentage |
|---|---|---|
| 5G NR | 275 | 55.0% |
| 4G LTE | 225 | 45.0% |
- **Small Cell Technology Constraint:** `['5G NR']` (Strictly 100% 5G NR)

### Continental Distribution
| Continent | Asset Count | Asset Percentage |
|---|---|---|
| Africa | 50 | 10.0% |
| Asia | 200 | 40.0% |
| Europe | 100 | 20.0% |
| North America | 75 | 15.0% |
| Oceania | 25 | 5.0% |
| South America | 50 | 10.0% |
- **Geographic Breadth:** 43 distinct cities across 34 countries.

### Incident & Novel Anomaly Statistics
- **Total Incident Episodes:** 620 episodes (1.24 per asset-week)
- **Incident Active Rows:** 1529 / 14,000 (10.92%) [Acceptable: 8%–12%, Target: 9%–11%]
- **Novel Anomaly Rows:** 400 / 14,000 (2.86%) [Target: 400 / 2.86%]

#### Incident Causes (Active Rows)
| Cause | Observations | Percentage |
|---|---|---|
| Congestion | 454 | 29.7% |
| Backhaul_Degradation | 336 | 22.0% |
| Radio_Frequency_Degradation | 269 | 17.6% |
| Hardware_Resource_Stress | 249 | 16.3% |
| Packet_Loss_Degradation | 221 | 14.5% |

#### Incident Durations
| Duration (Readings) | Episodes | Percentage |
|---|---|---|
| 1_readings | 136 | 21.9% |
| 2_readings | 230 | 37.1% |
| 3_readings | 140 | 22.6% |
| 4_readings | 57 | 9.2% |
| 5_readings | 57 | 9.2% |

#### Resolution Outcomes (Active Rows)
| Outcome | Observations | Percentage |
|---|---|---|
| Resolved_After_Investigation | 620 | 40.5% |
| Auto_Recovered | 378 | 24.7% |
| Partially_Recovered | 272 | 17.8% |
| Persistent_Degradation | 136 | 8.9% |
| Unresolved_Within_Observation_Window | 123 | 8.0% |

#### Ground-Truth Target Distributions
##### GT_Degradation_Next_6h (Future Degradation Risk)
| Label State | Observations | Percentage of Evaluated Rows |
|---|---|---|
| Positive (1) | 1508 | 10.77% |
| Negative (0) | 11992 | 85.66% |
| Null (Boundary) | 500 | 3.57% |

##### GT_Incident_Next_6h (New-Incident Early Warning)
| Label State | Observations | Percentage of Evaluated Rows |
|---|---|---|
| Positive (1) | 578 | 4.13% |
| Negative (0) | 12922 | 92.30% |
| Null (Boundary) | 500 | 3.57% |

#### Novel Anomaly Breakdown
| Anomaly Type | Observations | Target |
|---|---|---|
| Multivariate_Pattern_Anomaly | 110 | ~95-110 |
| Sudden_Measurement_Shift | 100 | ~95-110 |
| Unusual_Correlation_Break | 95 | ~95-110 |
| Intermittent_Anomaly | 95 | ~95-110 |

#### Incident vs Anomaly Independence & Overlap
| Category | Count | Percentage of Total Dataset |
|---|---|---|
| Both_Incident_And_Anomaly | 2 | 0.01% |
| Incident_Only | 1527 | 10.91% |
| Novel_Anomaly_Only | 398 | 2.84% |
| Neither | 12073 | 86.24% |

## 5. Telemetry Realism Validation
| Realism Criterion | Status | Empirical Observation |
|---|---|---|
| Connected_Users & Traffic_Load correlation > 0.40 | `PASS` | r = 0.682 |
| Backhaul Degradation mean latency > Normal mean latency | `PASS` | Backhaul: 151.1ms vs Normal: 59.2ms |

## 6. Documented Design Assumptions & Caveats
1. **Network Gateway Missing Signal:** Network Gateways are pure packet routing / transport sites. `Signal_Strength_dBm` is intentionally null and `Connected_Users` is 0. Downstream model pipelines must implement categorical handling or asset-type branch routing rather than naive mean imputation.
2. **Diurnal Scaling:** Local time is mapped via IANA timezone and cyclically interpolated across 4 diurnal anchor points (02:00: 0.55, 08:00: 0.85, 14:00: 1.00, 20:00: 1.25).
3. **Non-Overlapping Incidents:** For this v1.0 release, incident episodes are non-overlapping per asset to maintain unambiguous cause attribution.
4. **Synthetic Disclaimer:** This dataset is a mathematical simulation created for AI development; it does not represent proprietary operator telemetry.
