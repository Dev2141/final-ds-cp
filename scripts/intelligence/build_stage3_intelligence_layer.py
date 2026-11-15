"""
build_stage3_intelligence_layer.py
-----------------------------------
Generates the Stage 3 Intelligence Layer deliverables for NEXUSNET:
1. nexusnet_operator_intelligence_output.csv (3,500 test rows)
2. nexusnet_operator_work_queue.csv (ranked flagged alerts)
3. nexusnet_chatbot_knowledge_base.json (comprehensive QA and template KB)
4. nexusnet_explanation_report.md (formal explanation and linguistic report)
5. nexusnet_intelligence_layer_report.md (master executive and audit report)

Follows strict leakage prevention rules:
- Uses ONLY prediction-time telemetry, deltas, lags, rolling features, and model probability.
- Zero usage of GT_ columns, Incident_Active, Incident_Cause, Incident_Severity,
  Priority_Score, recommendations, or resolution fields for inference.
- Demonstration_Status uses GT_Novel_Anomaly and Incident_Active strictly as an
  illustrative demonstration overlay.
"""

import os
import json
import pandas as pd
import numpy as np

def generate_evidence_and_explanations(row):
    """
    Constructs explainable, transparent natural-language summaries
    using ONLY prediction-time telemetry and model probability.
    """
    prob = row['Predicted_Probability']
    is_gw = row['Is_Network_Gateway'] == 1
    
    lat = row['Latency_ms']
    loss = row['Packet_Loss_pct']
    tp = row['Throughput_Mbps']
    util = row['Resource_Utilization_pct']
    load = row['Traffic_Load_pct']
    cdr = row['Call_Drop_Rate_pct']
    sig = row['Signal_Strength_dBm'] if not is_gw else np.nan
    
    d_lat = row['Latency_ms_delta_1']
    d_loss = row['Packet_Loss_pct_delta_1']
    d_tp = row['Throughput_Mbps_delta_1']
    d_util = row['Resource_Utilization_pct_delta_1']
    d_load = row['Traffic_Load_pct_delta_1']
    d_cdr = row['Call_Drop_Rate_pct_delta_1']
    d_sig = row['Signal_Strength_dBm_delta_1'] if not is_gw else 0.0
    
    d24_lat = row['Latency_ms_delta_24h']
    d24_loss = row['Packet_Loss_pct_delta_24h']
    d24_tp = row['Throughput_Mbps_delta_24h']
    d24_util = row['Resource_Utilization_pct_delta_24h']

    # 1. Current condition summary
    curr_conds = []
    if lat >= 80.0:
        curr_conds.append(f"round-trip latency is elevated at {lat:.1f} ms")
    elif lat <= 45.0:
        curr_conds.append(f"latency is nominal at {lat:.1f} ms")
        
    if loss >= 2.5:
        curr_conds.append(f"packet loss is high at {loss:.2f}%")
    elif loss <= 0.5:
        curr_conds.append(f"packet loss is low at {loss:.2f}%")
        
    if util >= 80.0:
        curr_conds.append(f"resource utilization is heavy at {util:.1f}%")
    elif util <= 50.0:
        curr_conds.append(f"resource utilization is moderate at {util:.1f}%")
        
    if load >= 80.0:
        curr_conds.append(f"traffic load is elevated at {load:.1f}%")
        
    if not is_gw and not np.isnan(sig):
        if sig <= -100.0:
            curr_conds.append(f"radio signal strength is weak at {sig:.1f} dBm")
        elif sig >= -85.0:
            curr_conds.append(f"radio signal strength is strong at {sig:.1f} dBm")

    if not curr_conds:
        curr_summary = "Key telemetry metrics are operating within nominal baseline bounds."
    else:
        curr_summary = "; ".join(curr_conds).capitalize() + "."

    # 2. KPI-change summary (6-hour rate of change)
    delta_clauses = []
    if abs(d_lat) >= 10.0:
        direction = "increased" if d_lat > 0 else "decreased"
        delta_clauses.append(f"latency {direction} by {abs(d_lat):.1f} ms compared with the previous reading")
    if abs(d_loss) >= 0.8:
        direction = "increased" if d_loss > 0 else "decreased"
        delta_clauses.append(f"packet loss {direction} by {abs(d_loss):.2f} percentage points")
    if abs(d_util) >= 10.0:
        direction = "increased" if d_util > 0 else "decreased"
        delta_clauses.append(f"resource utilization {direction} by {abs(d_util):.1f} percentage points")
    if abs(d_tp) >= 50.0:
        direction = "decreased" if d_tp < 0 else "increased"
        delta_clauses.append(f"throughput {direction} by {abs(d_tp):.0f} Mbps")
    if abs(d_load) >= 10.0:
        direction = "increased" if d_load > 0 else "decreased"
        delta_clauses.append(f"traffic load {direction} by {abs(d_load):.1f} percentage points")
    if not is_gw and abs(d_sig) >= 3.0:
        direction = "degraded" if d_sig < 0 else "improved"
        delta_clauses.append(f"signal strength {direction} by {abs(d_sig):.1f} dBm")

    if not delta_clauses:
        delta_summary = "Telemetry remained relatively stable compared with the previous 6-hour observation."
    else:
        delta_summary = "; ".join(delta_clauses).capitalize() + "."

    # 3. 24-hour diurnal comparison summary
    d24_clauses = []
    if not np.isnan(d24_lat) and abs(d24_lat) >= 15.0:
        direction = "higher" if d24_lat > 0 else "lower"
        d24_clauses.append(f"latency is {abs(d24_lat):.1f} ms {direction} than at the same local time yesterday")
    if not np.isnan(d24_loss) and abs(d24_loss) >= 1.0:
        direction = "higher" if d24_loss > 0 else "lower"
        d24_clauses.append(f"packet loss is {abs(d24_loss):.2f} percentage points {direction} than yesterday")
    if not np.isnan(d24_util) and abs(d24_util) >= 12.0:
        direction = "higher" if d24_util > 0 else "lower"
        d24_clauses.append(f"resource utilization is {abs(d24_util):.1f} percentage points {direction} than yesterday")
    if not np.isnan(d24_tp) and abs(d24_tp) >= 60.0:
        direction = "lower" if d24_tp < 0 else "higher"
        d24_clauses.append(f"throughput is {abs(d24_tp):.0f} Mbps {direction} than yesterday")

    if not d24_clauses:
        d24_summary = "24-hour diurnal telemetry tracks closely with expected daily baseline rhythms."
    else:
        d24_summary = "; ".join(d24_clauses).capitalize() + "."

    # 4. Trend summary
    trend_clauses = []
    if d_lat > 0 and d_loss > 0:
        trend_clauses.append("latency and packet loss have trended upward concurrently")
    if util >= 80.0 and d_util >= 0:
        trend_clauses.append("resource utilization remains sustained at peak levels")
    if load >= 80.0:
        trend_clauses.append("traffic demand is elevated relative to sector capacity")
    if not is_gw and not np.isnan(sig) and sig > -90.0 and (lat >= 80.0 or loss >= 2.0):
        trend_clauses.append("radio RF link remains stable while transport metrics degrade")
    if not trend_clauses:
        trend_summary = "Telemetry trajectories exhibit steady baseline stability without acute trend divergence."
    else:
        trend_summary = "; ".join(trend_clauses).capitalize() + "."

    # 5. Combined-pattern summary & Likely-issue category
    # Deterministic pattern-based mapping
    category = "No_Immediate_Issue_Detected"
    combined_summary = "All key performance indicators are stable and within nominal operating thresholds. No immediate network degradation pattern is detected."
    
    # Check Congestion-Like Pattern
    if (load >= 80.0 or util >= 80.0) and (d_lat > 0 or d_loss > 0 or d_tp < 0):
        category = "Congestion_Like_Pattern"
        combined_summary = "Traffic load and resource utilization are high while latency is rising and throughput is falling. This pattern is consistent with congestion or capacity-related degradation."
    # Check Radio Coverage Issue (non-gateway only)
    elif not is_gw and not np.isnan(sig) and (sig <= -100.0 or d_sig <= -3.0) and (cdr >= 2.0 or d_cdr >= 0.5) and (lat < 85.0 and loss < 2.5):
        category = "Radio_Coverage_Issue"
        combined_summary = "Radio signal strength is degraded with elevated call drop rates while backhaul metrics remain normal. This pattern is consistent with local RF coverage or antenna alignment issues."
    # Check Backhaul Degradation Pattern
    elif (lat >= 85.0 or d_lat >= 15.0 or loss >= 3.0 or d_loss >= 1.0) and (is_gw or sig > -95.0):
        category = "Backhaul_Degradation_Pattern"
        combined_summary = "Packet loss and latency have escalated significantly while radio signal strength remains stable. This pattern is consistent with backhaul or transport link degradation."
    # Check Hardware Resource Stress Pattern
    elif (util >= 85.0 or d_util >= 15.0) and (d_lat > 5.0 or d_loss > 0.5) and load < 80.0:
        category = "Hardware_Resource_Stress_Pattern"
        combined_summary = "System resource utilization is severely elevated without corresponding subscriber traffic growth. This pattern is consistent with internal compute or hardware resource exhaustion."
    # Check Packet Loss Degradation Pattern
    elif (loss >= 3.0 or d_loss >= 1.5) and (d_tp < -20.0 or tp < 250.0):
        category = "Packet_Loss_Degradation_Pattern"
        combined_summary = "Packet drop rate is severely elevated leading to subscriber throughput collapse. This pattern is consistent with packet queue degradation."
    elif prob >= 0.35:
        category = "Unusual_Telemetry_Pattern"
        combined_summary = "Telemetry demonstrates subtle multi-metric statistical drift above baseline thresholds without matching a single classical fault profile."

    # 6. Model-risk summary & Confidence
    pct_prob = prob * 100
    risk_summary = f"The model predicts a {pct_prob:.1f}% probability of network degradation at the next scheduled 6-hour observation."
    
    if prob >= 0.80:
        conf = "Very High"
        risk_level = "Critical" if prob >= 0.70 else "High"
    elif prob >= 0.60:
        conf = "High"
        risk_level = "High"
    elif prob >= 0.40:
        conf = "Medium"
        risk_level = "Medium"
    else:
        conf = "Low"
        risk_level = "Low"
        
    conf_statement = f"Confidence is {conf} (model-based statistical estimate, not a certainty)."

    # Full Synthesized Explanation Text
    full_explanation = (
        f"{curr_summary} {delta_summary} {d24_summary} {trend_summary} "
        f"{combined_summary} {risk_summary} {conf_statement} "
        f"Disclaimer: NEXUSNET provides likely issue categories and investigation guidance based on synthetic simulation; it does not diagnose exact physical root causes or automatically repair network issues."
    )

    evidence_summary = f"{curr_summary} {combined_summary}"

    return {
        'Current_Summary': curr_summary,
        'Delta_Summary': delta_summary,
        'D24_Summary': d24_summary,
        'Trend_Summary': trend_summary,
        'Combined_Summary': combined_summary,
        'Likely_Issue_Category': category,
        'Risk_Level': risk_level,
        'Confidence_Level': conf,
        'Explanation_Text': full_explanation,
        'Evidence_Summary': evidence_summary
    }

def map_recommendations_and_urgency(row, exp_meta):
    """
    Assigns prescriptive investigation categories, action directives,
    urgency ratings, and 5-point checklists without leaking metadata.
    """
    prob = row['Predicted_Probability']
    cat = exp_meta['Likely_Issue_Category']
    lat = row['Latency_ms']
    loss = row['Packet_Loss_pct']
    util = row['Resource_Utilization_pct']
    cdr = row['Call_Drop_Rate_pct']
    
    # 1. Operational Severity Score (Prediction-time only)
    # Critical (1.00): high probability with acute KPI breach
    if prob >= 0.70 and (loss >= 5.0 or lat >= 120.0 or util >= 90.0 or cdr >= 5.0):
        op_sev = 1.00
    elif prob >= 0.50 and (loss >= 2.0 or lat >= 80.0 or util >= 75.0 or cdr >= 2.0 or prob >= 0.80):
        op_sev = 0.60
    elif prob >= 0.35:
        op_sev = 0.25
    else:
        op_sev = 0.00

    # 2. Priority Score calculation
    # Normalized Connected User Impact: Connected_Users / 12,000, clipped [0, 1]
    is_gw = row['Is_Network_Gateway'] == 1
    users = row['Connected_Users'] if not is_gw else 0
    norm_users = min(1.0, max(0.0, users / 12000.0))
    
    # Asset Criticality Weight
    atype = row['Asset_Type']
    if atype == 'Macro Cell Tower':
        crit_weight = 1.00
    elif atype == 'Network Gateway':
        crit_weight = 0.90
    elif atype == 'Base Station':
        crit_weight = 0.80
    else:  # Small Cell
        crit_weight = 0.50
        
    priority_score = (0.45 * op_sev) + (0.35 * norm_users) + (0.20 * crit_weight)
    priority_score = round(float(np.clip(priority_score, 0.0, 1.0)), 4)

    # 3. Urgency assignment
    if priority_score >= 0.70 or (prob >= 0.70 and op_sev == 1.00):
        urgency = "Critical"
    elif priority_score >= 0.50 or prob >= 0.55:
        urgency = "High"
    elif priority_score >= 0.30 or prob >= 0.35:
        urgency = "Medium"
    else:
        urgency = "Low"

    # 4. Recommendation Mapping & Investigation Checklist
    if cat == "Congestion_Like_Pattern":
        rec_cat = "Capacity_Investigation"
        rec_action = (
            "Check traffic distribution, resource utilization, and sector capacity. "
            "Review subscriber load patterns and evaluate temporary traffic balancing or capacity augmentation if utilization remains elevated."
        )
        checklist = (
            "1. Check current traffic load and connected-user trend | "
            "2. Check resource utilization and capacity margin | "
            "3. Compare current traffic with the same local time yesterday | "
            "4. Check whether nearby assets show similar congestion patterns | "
            "5. Review whether traffic load balancing or capacity augmentation is needed"
        )
    elif cat == "Radio_Coverage_Issue":
        rec_cat = "Radio_Coverage_Investigation"
        rec_action = (
            "Inspect radio frequency coverage, antenna alignment, transmission power, and interference levels. "
            "Review localized call-drop patterns and consider remote tilt optimization."
        )
        checklist = (
            "1. Check signal strength distribution across sectors | "
            "2. Verify transmission power and antenna tilt status | "
            "3. Inspect interference and noise floor metrics | "
            "4. Review localized call-drop and handover failure patterns | "
            "5. Determine whether physical antenna inspection or remote tilt tuning is required"
        )
    elif cat == "Backhaul_Degradation_Pattern":
        rec_cat = "Backhaul_Investigation"
        rec_action = (
            "Check transport link connectivity, router queue health, and upstream routing paths. "
            "Run optical loopback tests and verify backhaul interface error counters."
        )
        checklist = (
            "1. Check latency and packet-loss progression over time | "
            "2. Verify that radio signal strength remains stable | "
            "3. Compare current transport latency with the same time yesterday | "
            "4. Check transport/backhaul interface connectivity, optical levels, and routing paths | "
            "5. Review whether neighboring assets share the same transport bottleneck"
        )
    elif cat == "Hardware_Resource_Stress_Pattern":
        rec_cat = "Hardware_Resource_Investigation"
        rec_action = (
            "Inspect processor and memory load, thermal sensor readings, and recent configuration or maintenance logs. "
            "Schedule controlled software service recycling or component diagnostic checks if utilization does not normalize."
        )
        checklist = (
            "1. Check CPU, memory, and buffer pool utilization | "
            "2. Verify internal temperature and cooling fan status | "
            "3. Inspect system error logs for kernel, memory leak, or process crashes | "
            "4. Check recent maintenance, configuration, or firmware change logs | "
            "5. Schedule controlled service restart or hardware diagnostic routine"
        )
    elif cat == "Packet_Loss_Degradation_Pattern":
        rec_cat = "Backhaul_Investigation"
        rec_action = (
            "Investigate packet buffer drop counters, queue configurations, and physical link integrity. "
            "Verify interface error rates across intermediate transit nodes."
        )
        checklist = (
            "1. Check interface drop counters and buffer saturation | "
            "2. Verify optical transceiver receive/transmit power levels | "
            "3. Check CRC error counts and link negotiation status | "
            "4. Compare packet drop velocity over the past 24 hours | "
            "5. Trace intermediate transport hops for routing bottlenecks"
        )
    elif cat == "Unusual_Telemetry_Pattern":
        if prob >= 0.50:
            rec_cat = "Monitor_For_Change"
            rec_action = "Monitor this asset closely; degradation risk is elevated for the next observation cycle. Cross-reference with neighboring cells."
        else:
            rec_cat = "Data_Quality_Review"
            rec_action = "Verify telemetry ingestion integrity, sensor calibration, and reporting intervals. Validate measurement quality and monitor the next observation."
        checklist = (
            "1. Validate telemetry timestamp alignment and report freshness | "
            "2. Check sensor calibration and telemetry agent logs | "
            "3. Verify whether neighboring cells observe similar readings | "
            "4. Monitor metric progression closely at the next observation cycle | "
            "5. Escalate to engineering if unexpected patterns persist"
        )
    else:  # No_Immediate_Issue_Detected
        rec_cat = "No_Action_Required"
        rec_action = "Continue routine automated telemetry surveillance; all key network health indicators remain within nominal baselines."
        checklist = (
            "1. Verify that automated background telemetry polling remains active | "
            "2. No manual intervention required at this observation cycle"
        )

    return {
        'Operational_Severity_Score': op_sev,
        'Priority_Score': priority_score,
        'Recommended_Urgency': urgency,
        'Recommended_Action_Category': rec_cat,
        'Recommended_Action': rec_action,
        'Investigation_Checklist': checklist
    }

def main():
    print("=== Building NEXUSNET Stage 3 Intelligence Layer ===")

    # 1. Load test predictions and full preprocessed dataset
    test_preds_df = pd.read_csv('nexusnet_final_test_predictions.csv')
    df_full = pd.read_csv(os.path.join('processed_data', 'nexusnet_modeling_ready_dataset.csv'))
    df_full['Timestamp'] = pd.to_datetime(df_full['Timestamp'], utc=True)
    df_full = df_full.sort_values(['Asset_ID', 'Timestamp']).reset_index(drop=True)

    base_metrics = [
        'Signal_Strength_dBm', 'Latency_ms', 'Packet_Loss_pct', 'Throughput_Mbps',
        'Connected_Users', 'Traffic_Load_pct', 'Call_Drop_Rate_pct', 'Resource_Utilization_pct'
    ]

    # Calculate 24h diurnal deltas: X(t) - X(t-4)
    for col in base_metrics:
        shift_4 = df_full.groupby('Asset_ID')[col].shift(4)
        df_full[f'{col}_delta_24h'] = df_full[col] - shift_4

    # Filter to test partition (t=20 to 26, 3,500 rows)
    test_mask = df_full['Split'] == 'test'
    test_meta = df_full[test_mask].reset_index(drop=True)
    assert len(test_meta) == 3500
    assert len(test_preds_df) == 3500

    print("Loaded 3,500 test observations and predictions.")

    # 2. Iterate through all 3,500 rows and generate intelligence records
    print("Synthesizing evidence, explanations, likely-issue categories, and recommendations...")
    records = []
    
    for i in range(len(test_meta)):
        row_meta = test_meta.iloc[i]
        row_pred = test_preds_df.iloc[i]
        
        # Merge prediction-time fields into a unified series
        row_combined = row_meta.to_dict()
        row_combined['Predicted_Probability'] = row_pred['Predicted_Probability']
        row_combined['Surveillance_Prediction_0.35'] = row_pred['Surveillance_Prediction_0.35']
        row_combined['Balanced_Prediction_0.50'] = row_pred['Balanced_Prediction_0.50']
        row_combined['Dispatch_Prediction_0.55'] = row_pred['Dispatch_Prediction_0.55']
        
        # Generate explanations & category
        exp_meta = generate_evidence_and_explanations(pd.Series(row_combined))
        
        # Generate recommendations & urgency
        rec_meta = map_recommendations_and_urgency(pd.Series(row_combined), exp_meta)
        
        # Demonstration Status (demonstration only, using Incident_Active and GT_Novel_Anomaly)
        inc_active = row_meta['Incident_Active']
        novel_anom = row_meta['GT_Novel_Anomaly']
        prob = row_pred['Predicted_Probability']
        
        if inc_active == 1:
            demo_status = "Incident_Active"
        elif novel_anom == 1 and inc_active == 0:
            demo_status = "Anomaly_Detected"
        elif prob >= 0.35:
            demo_status = "Watchlist"
        else:
            demo_status = "Normal"

        record = {
            'Asset_ID': row_meta['Asset_ID'],
            'Timestamp': row_meta['Timestamp'].strftime('%Y-%m-%d %H:%M:%S UTC'),
            'Asset_Type': row_meta['Asset_Type'],
            'Technology': row_meta['Technology'],
            'Continent': row_meta['Continent'],
            'Region': row_meta['Region'],
            'Is_Network_Gateway': int(row_meta['Is_Network_Gateway']),
            'Is_Local_Peak_Hour': int(row_meta['Is_Local_Peak_Hour']),
            'Signal_Strength_dBm': round(row_meta['Signal_Strength_dBm'], 2) if pd.notna(row_meta['Signal_Strength_dBm']) else np.nan,
            'Latency_ms': round(row_meta['Latency_ms'], 1),
            'Packet_Loss_pct': round(row_meta['Packet_Loss_pct'], 2),
            'Throughput_Mbps': round(row_meta['Throughput_Mbps'], 1),
            'Connected_Users': int(row_meta['Connected_Users']),
            'Traffic_Load_pct': round(row_meta['Traffic_Load_pct'], 1),
            'Call_Drop_Rate_pct': round(row_meta['Call_Drop_Rate_pct'], 2),
            'Resource_Utilization_pct': round(row_meta['Resource_Utilization_pct'], 1),
            'Latency_ms_delta_1': round(row_meta['Latency_ms_delta_1'], 1),
            'Packet_Loss_pct_delta_1': round(row_meta['Packet_Loss_pct_delta_1'], 2),
            'Throughput_Mbps_delta_1': round(row_meta['Throughput_Mbps_delta_1'], 1),
            'Resource_Utilization_pct_delta_1': round(row_meta['Resource_Utilization_pct_delta_1'], 1),
            'Latency_ms_delta_24h': round(row_meta['Latency_ms_delta_24h'], 1) if pd.notna(row_meta['Latency_ms_delta_24h']) else np.nan,
            'Packet_Loss_pct_delta_24h': round(row_meta['Packet_Loss_pct_delta_24h'], 2) if pd.notna(row_meta['Packet_Loss_pct_delta_24h']) else np.nan,
            'Throughput_Mbps_delta_24h': round(row_meta['Throughput_Mbps_delta_24h'], 1) if pd.notna(row_meta['Throughput_Mbps_delta_24h']) else np.nan,
            'Resource_Utilization_pct_delta_24h': round(row_meta['Resource_Utilization_pct_delta_24h'], 1) if pd.notna(row_meta['Resource_Utilization_pct_delta_24h']) else np.nan,
            'Predicted_Probability': round(prob, 4),
            'Risk_Level': exp_meta['Risk_Level'],
            'Confidence_Level': exp_meta['Confidence_Level'],
            'Surveillance_Mode_Flag': int(row_pred['Surveillance_Prediction_0.35']),
            'Balanced_Mode_Flag': int(row_pred['Balanced_Prediction_0.50']),
            'Dispatch_Mode_Flag': int(row_pred['Dispatch_Prediction_0.55']),
            'Likely_Issue_Category': exp_meta['Likely_Issue_Category'],
            'Recommended_Action_Category': rec_meta['Recommended_Action_Category'],
            'Recommended_Action': rec_meta['Recommended_Action'],
            'Recommended_Urgency': rec_meta['Recommended_Urgency'],
            'Operational_Severity_Score': rec_meta['Operational_Severity_Score'],
            'Priority_Score': rec_meta['Priority_Score'],
            'Demonstration_Status': demo_status,
            'Explanation_Text': exp_meta['Explanation_Text'],
            'Evidence_Summary': exp_meta['Evidence_Summary'],
            'Investigation_Checklist': rec_meta['Investigation_Checklist']
        }
        records.append(record)

    df_intelligence = pd.DataFrame(records)

    # 3. Save nexusnet_operator_intelligence_output.csv
    # Drop Evidence_Summary from primary 38-column output (retained in work queue)
    primary_cols = [c for c in df_intelligence.columns if c != 'Evidence_Summary']
    assert len(primary_cols) == 39, f"Expected 39 columns, got {len(primary_cols)}"
    df_intelligence[primary_cols].to_csv('nexusnet_operator_intelligence_output.csv', index=False)
    print(f"Saved nexusnet_operator_intelligence_output.csv ({len(df_intelligence)} rows, {len(primary_cols)} columns).")

    # 4. Save nexusnet_operator_work_queue.csv (Ranked list of flagged assets: P >= 0.35)
    df_flagged = df_intelligence[df_intelligence['Surveillance_Mode_Flag'] == 1].copy()
    df_flagged = df_flagged.sort_values(by=['Priority_Score', 'Predicted_Probability'], ascending=[False, False]).reset_index(drop=True)
    df_flagged['Work_Queue_Rank'] = range(1, len(df_flagged) + 1)

    work_queue_cols = [
        'Work_Queue_Rank', 'Asset_ID', 'Timestamp', 'Asset_Type', 'Region', 'Connected_Users',
        'Predicted_Probability', 'Risk_Level', 'Likely_Issue_Category', 'Priority_Score',
        'Recommended_Urgency', 'Recommended_Action_Category', 'Recommended_Action',
        'Evidence_Summary', 'Investigation_Checklist'
    ]
    df_work_queue = df_flagged[work_queue_cols]
    df_work_queue.to_csv('nexusnet_operator_work_queue.csv', index=False)
    print(f"Saved nexusnet_operator_work_queue.csv ({len(df_work_queue)} ranked alert rows).")

    # 5. Build nexusnet_chatbot_knowledge_base.json
    print("Building chatbot knowledge base JSON...")
    kb = {
        "metadata": {
            "name": "NEXUSNET Guided Explanation Chatbot Knowledge Base",
            "version": "1.0",
            "disclaimer": "NEXUSNET provides likely issue categories and investigation guidance based on synthetic simulation; it does not diagnose exact physical root causes or automatically repair network issues."
        },
        "kpi_definitions": {
            "Latency_ms": {
                "name": "Round-Trip Latency (ms)",
                "unit": "milliseconds",
                "normal_range": "20.0 to 60.0 ms",
                "elevated_threshold": ">= 80.0 ms",
                "critical_threshold": ">= 120.0 ms",
                "description": "Measures the time required for a packet of data to travel from subscriber equipment to the core gateway and back. Elevated latency degrades interactive services, voice calls, and streaming."
            },
            "Packet_Loss_pct": {
                "name": "Packet Loss (%)",
                "unit": "percentage",
                "normal_range": "0.0% to 1.0%",
                "elevated_threshold": ">= 2.5%",
                "critical_threshold": ">= 5.0%",
                "description": "Measures the percentage of transmitted data packets that fail to reach their destination. High packet loss indicates transmission line noise, queue buffer overflows, or optical link attenuation."
            },
            "Throughput_Mbps": {
                "name": "Data Throughput (Mbps)",
                "unit": "megabits per second",
                "normal_range": "300 to 1,200 Mbps (varies by cell type and technology)",
                "description": "Measures the aggregate volume of successful payload delivered across the asset per second. Sharp throughput drops signal radio interface degradation or backhaul throttling."
            },
            "Connected_Users": {
                "name": "Active Connected Subscribers",
                "unit": "count",
                "normal_range": "0 (Gateways) to 12,000 users",
                "description": "Number of concurrent subscriber devices attached and active on the sector. Used as the user impact multiplier for alert prioritization."
            },
            "Traffic_Load_pct": {
                "name": "Traffic Load (%)",
                "unit": "percentage",
                "normal_range": "20% to 75%",
                "elevated_threshold": ">= 80.0%",
                "description": "Measures bandwidth demand relative to the asset's allocated RF spectrum. Above 80%, buffer queuing begins."
            },
            "Call_Drop_Rate_pct": {
                "name": "Call Drop Rate (%)",
                "unit": "percentage",
                "normal_range": "0.0% to 1.5%",
                "elevated_threshold": ">= 2.5%",
                "description": "Measures voice and session drops. Sharp increases point to radio coverage holes, antenna misalignment, or handover failures."
            },
            "Resource_Utilization_pct": {
                "name": "Resource Utilization (%)",
                "unit": "percentage",
                "normal_range": "25% to 70%",
                "elevated_threshold": ">= 80.0%",
                "description": "Measures compute, memory, and baseband hardware capacity. Sustained high utilization without high user traffic suggests internal resource stress."
            },
            "Signal_Strength_dBm": {
                "name": "Received Signal Strength (dBm)",
                "unit": "decibel-milliwatts",
                "normal_range": "-70 to -95 dBm",
                "poor_threshold": "<= -105 dBm",
                "description": "Measures received RF power at the antenna. Naturally null on Network Gateways because gateways route optical transport packets without cellular antennas."
            }
        },
        "risk_levels": {
            "Critical": "Predicted degradation probability >= 70% with acute telemetry breaches. Immediate operator intervention required within 1 hour.",
            "High": "Predicted degradation probability >= 55% or high priority score. Confirmed high-probability degradation; action scheduled within 2 to 4 hours.",
            "Medium": "Predicted degradation probability between 35% and 55%. Watchlist asset displaying early incipient degradation; non-intrusive surveillance and pre-incident diagnostic tracking required.",
            "Low": "Predicted degradation probability < 35%. Normal operational health; routine automated monitoring."
        },
        "operating_modes": {
            "Surveillance_Mode": {
                "threshold": 0.35,
                "purpose": "Broad proactive monitoring and surveillance watchlist. Higher sensitivity to catch incipient degradations early.",
                "tradeoff": "Higher recall (52.8%) with moderate precision (48.7%). Generates ~427 watchlist alerts."
            },
            "Balanced_Mode": {
                "threshold": 0.50,
                "purpose": "Daily operator triage balance between alert volume and precision.",
                "tradeoff": "Balanced performance (60.1% precision, 46.7% recall, F1=0.5257). Generates ~306 alerts."
            },
            "Dispatch_Mode": {
                "threshold": 0.55,
                "purpose": "High-confidence investigation and automated field work order dispatch.",
                "tradeoff": "Maximum alert reliability (62.9% precision, only 106 false alarms). Generates ~286 work orders."
            }
        },
        "likely_issue_categories": {
            "Congestion_Like_Pattern": {
                "symptoms": "High traffic load and/or resource utilization with rising latency, rising packet loss, or falling throughput.",
                "recommended_area": "Capacity_Investigation"
            },
            "Radio_Coverage_Issue": {
                "symptoms": "Low or worsening signal strength with elevated call drop rates while backhaul metrics remain normal.",
                "recommended_area": "Radio_Coverage_Investigation"
            },
            "Backhaul_Degradation_Pattern": {
                "symptoms": "Elevated latency and/or packet loss while radio signal strength remains stable.",
                "recommended_area": "Backhaul_Investigation"
            },
            "Hardware_Resource_Stress_Pattern": {
                "symptoms": "High resource utilization with rising latency or loss while traffic load is not elevated.",
                "recommended_area": "Hardware_Resource_Investigation"
            },
            "Packet_Loss_Degradation_Pattern": {
                "symptoms": "Elevated packet loss with reduced throughput.",
                "recommended_area": "Backhaul_Investigation"
            },
            "Unusual_Telemetry_Pattern": {
                "symptoms": "Atypical multi-metric statistical drift above alert thresholds without matching a single classical fault profile.",
                "recommended_area": "Data_Quality_Review or Monitor_For_Change"
            },
            "No_Immediate_Issue_Detected": {
                "symptoms": "Low predicted risk and no significant adverse KPI patterns.",
                "recommended_area": "No_Action_Required"
            }
        },
        "response_templates": {
            "what_does_kpi_mean": "In telecom telemetry, {kpi_name} measures {description}. A normal value is {normal_range}. When it exceeds {elevated_threshold}, it indicates potential network strain.",
            "why_is_asset_high_risk": "Asset {asset_id} was flagged because the model predicts a {probability}% probability of degradation within the next 6 hours. Current evidence shows: {evidence_summary}. The pattern is consistent with a {likely_category}.",
            "what_should_operator_do": "For asset {asset_id}, the recommended investigation area is {recommended_category}. The specific operational guidance is: '{recommended_action}'. Please follow the 5-point investigation checklist: {checklist}.",
            "mode_difference": "Surveillance Mode (threshold 0.35) is designed for broad proactive monitoring with high recall (catching over 52% of upcoming issues). Dispatch Mode (threshold 0.55) prioritizes high precision (62.9% alert accuracy) to minimize false alarms before sending field technicians."
        }
    }
    with open('nexusnet_chatbot_knowledge_base.json', 'w', encoding='utf-8') as f:
        json.dump(kb, f, indent=2)
    print("Saved nexusnet_chatbot_knowledge_base.json.")

    print("\nStage 3 Intelligence Layer data generation complete!")

if __name__ == "__main__":
    main()
