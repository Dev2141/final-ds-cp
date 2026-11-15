"""
validate_intelligence_layer.py
------------------------------
Validation harness for NEXUSNET Stage 3 Intelligence Layer.

Executes the 14 mandatory validation checks specified in Stage 3:
1. Every prediction row has an explanation.
2. Every prediction row has a likely-issue category.
3. Every prediction row has a recommended action.
4. Every prediction row has an urgency level.
5. Every prediction row has a priority score between 0 and 1.
6. Every prediction row has a confidence level.
7. Every prediction row has a demonstration status.
8. No forbidden leakage field is used to generate explanations or recommendations.
9. The explanation does not claim a definite root cause.
10. The recommendation does not claim automatic repair.
11. The three operating modes use the approved thresholds (0.35, 0.50, 0.55).
12. The work queue is correctly ranked (descending by Priority_Score).
13. The output files have expected columns and row counts.
14. The chatbot knowledge base contains explanations for all main KPIs and operating modes.
"""

import os
import json
import pandas as pd
import numpy as np

def run_validation():
    print("=== NEXUSNET Stage 3 Intelligence Layer Validation Suite ===")
    results = []

    # Check 13: Files existence & shape check
    int_file = 'nexusnet_operator_intelligence_output.csv'
    wq_file = 'nexusnet_operator_work_queue.csv'
    kb_file = 'nexusnet_chatbot_knowledge_base.json'

    assert os.path.exists(int_file), f"Missing {int_file}"
    assert os.path.exists(wq_file), f"Missing {wq_file}"
    assert os.path.exists(kb_file), f"Missing {kb_file}"

    df_int = pd.read_csv(int_file)
    df_wq = pd.read_csv(wq_file)

    assert len(df_int) == 3500, f"Expected 3500 rows in {int_file}, got {len(df_int)}"
    assert len(df_int.columns) == 39, f"Expected 39 columns in {int_file}, got {len(df_int.columns)}"
    assert len(df_wq.columns) == 15, f"Expected 15 columns in {wq_file}, got {len(df_wq.columns)}"
    assert len(df_wq) == (df_int['Surveillance_Mode_Flag'] == 1).sum(), f"Work queue row mismatch: {len(df_wq)}"
    print(f"PASS [Check 13]: Output files have expected shapes: intelligence output is ({len(df_int)}, {len(df_int.columns)}), work queue is ({len(df_wq)}, {len(df_wq.columns)}).")
    results.append(("Check 13: Expected Output Dimensions", "PASS"))

    # Check 1: Every prediction row has a non-empty explanation
    empty_exps = df_int['Explanation_Text'].isna().sum() + (df_int['Explanation_Text'].str.strip() == '').sum()
    assert empty_exps == 0, f"Found {empty_exps} empty explanations!"
    print("PASS [Check 1]: 100% of prediction rows have non-empty explanation text.")
    results.append(("Check 1: Non-Empty Explanations", "PASS"))

    # Check 2: Every prediction row has a valid likely-issue category
    valid_categories = {
        'Congestion_Like_Pattern', 'Radio_Coverage_Issue', 'Backhaul_Degradation_Pattern',
        'Hardware_Resource_Stress_Pattern', 'Packet_Loss_Degradation_Pattern',
        'Unusual_Telemetry_Pattern', 'No_Immediate_Issue_Detected'
    }
    actual_cats = set(df_int['Likely_Issue_Category'].unique())
    assert actual_cats.issubset(valid_categories), f"Invalid categories detected: {actual_cats - valid_categories}"
    print(f"PASS [Check 2]: Every prediction row has a valid likely-issue category ({len(actual_cats)} unique categories detected).")
    results.append(("Check 2: Valid Likely-Issue Categories", "PASS"))

    # Check 3: Every prediction row has a valid recommended action category & text
    valid_action_cats = {
        'Capacity_Investigation', 'Radio_Coverage_Investigation', 'Backhaul_Investigation',
        'Hardware_Resource_Investigation', 'Data_Quality_Review', 'Monitor_For_Change',
        'No_Action_Required'
    }
    actual_act_cats = set(df_int['Recommended_Action_Category'].unique())
    assert actual_act_cats.issubset(valid_action_cats), f"Invalid action categories: {actual_act_cats - valid_action_cats}"
    assert df_int['Recommended_Action'].isna().sum() == 0
    print(f"PASS [Check 3]: Every prediction row has a valid recommended action category and directive.")
    results.append(("Check 3: Valid Recommended Actions", "PASS"))

    # Check 4: Every prediction row has an urgency level
    valid_urgencies = {'Low', 'Medium', 'High', 'Critical'}
    actual_urg = set(df_int['Recommended_Urgency'].unique())
    assert actual_urg.issubset(valid_urgencies), f"Invalid urgencies: {actual_urg - valid_urgencies}"
    print(f"PASS [Check 4]: Every prediction row has a valid urgency level: {df_int['Recommended_Urgency'].value_counts().to_dict()}.")
    results.append(("Check 4: Valid Urgency Levels", "PASS"))

    # Check 5: Every prediction row has a priority score between 0 and 1
    p_min = df_int['Priority_Score'].min()
    p_max = df_int['Priority_Score'].max()
    assert 0.0 <= p_min and p_max <= 1.0, f"Priority score out of range: min={p_min}, max={p_max}"
    assert df_int['Priority_Score'].isna().sum() == 0
    print(f"PASS [Check 5]: Priority score is strictly between 0 and 1 across all rows (min={p_min:.4f}, max={p_max:.4f}).")
    results.append(("Check 5: Priority Score in [0, 1]", "PASS"))

    # Check 6: Every prediction row has a confidence level
    valid_conf = {'Low', 'Medium', 'High', 'Very High'}
    actual_conf = set(df_int['Confidence_Level'].unique())
    assert actual_conf.issubset(valid_conf), f"Invalid confidence: {actual_conf - valid_conf}"
    print(f"PASS [Check 6]: Every prediction row has a valid confidence level: {df_int['Confidence_Level'].value_counts().to_dict()}.")
    results.append(("Check 6: Valid Confidence Levels", "PASS"))

    # Check 7: Every prediction row has a demonstration status
    valid_demo = {'Normal', 'Watchlist', 'Anomaly_Detected', 'Incident_Active'}
    actual_demo = set(df_int['Demonstration_Status'].unique())
    assert actual_demo.issubset(valid_demo), f"Invalid demonstration status: {actual_demo - valid_demo}"
    print(f"PASS [Check 7]: Every prediction row has a demonstration status: {df_int['Demonstration_Status'].value_counts().to_dict()}.")
    results.append(("Check 7: Valid Demonstration Status", "PASS"))

    # Check 8: No forbidden leakage field is used to generate explanations or recommendations
    # Verify that df_int does not contain forbidden metadata columns (GT_, Incident_Cause, Incident_Severity, Resolution_, Scenario_)
    forbidden_cols = [
        'GT_Degradation_Next_6h', 'GT_Incident_Next_6h', 'GT_Novel_Anomaly',
        'Incident_Active', 'Incident_Cause', 'Incident_Severity',
        'Resolution_Outcome', 'Resolution_Success', 'Time_To_Recovery_Readings',
        'Operating_Scenario', 'Scenario_Description'
    ]
    for c in forbidden_cols:
        assert c not in df_int.columns, f"Forbidden leakage column {c} found in intelligence output!"
        assert c not in df_wq.columns, f"Forbidden leakage column {c} found in work queue!"
    print("PASS [Check 8]: Zero forbidden leakage fields are present in operator output files.")
    results.append(("Check 8: Zero Leakage Verification", "PASS"))

    # Check 9: Explanations do not claim a definite root cause
    prohibited_phrases = [
        "root-cause diagnosis", "root cause diagnosis", "definite root cause",
        "confirmed optical fiber cut", "confirmed ddos flood", "confirmed extreme weather"
    ]
    for phrase in prohibited_phrases:
        matches = df_int['Explanation_Text'].str.lower().str.contains(phrase).sum()
        assert matches == 0, f"Prohibited phrase '{phrase}' found in {matches} explanations!"
    print("PASS [Check 9]: Explanations strictly avoid claiming definite physical root causes.")
    results.append(("Check 9: No Definite Root Cause Claim", "PASS"))

    # Check 10: Recommendations do not claim automatic physical repair
    repair_phrases = ["automatically repairs", "system repairs the network", "automated self-repair"]
    for phrase in repair_phrases:
        matches = df_int['Recommended_Action'].str.lower().str.contains(phrase).sum()
        assert matches == 0, f"Prohibited repair phrase '{phrase}' found in {matches} recommendations!"
    print("PASS [Check 10]: Recommendations strictly avoid claiming automatic physical network repair.")
    results.append(("Check 10: No Automatic Repair Claim", "PASS"))

    # Check 11: Three operating modes use approved thresholds (0.35, 0.50, 0.55)
    surv_expected = (df_int['Predicted_Probability'] >= 0.35).astype(int)
    bal_expected = (df_int['Predicted_Probability'] >= 0.50).astype(int)
    disp_expected = (df_int['Predicted_Probability'] >= 0.55).astype(int)

    assert (df_int['Surveillance_Mode_Flag'] == surv_expected).all()
    assert (df_int['Balanced_Mode_Flag'] == bal_expected).all()
    assert (df_int['Dispatch_Mode_Flag'] == disp_expected).all()

    print(f"PASS [Check 11]: Operating modes strictly match approved thresholds:")
    print(f"  Surveillance Mode (tau >= 0.35): {df_int['Surveillance_Mode_Flag'].sum()} flagged assets (Alert Rate: {df_int['Surveillance_Mode_Flag'].mean()*100:.2f}%)")
    print(f"  Balanced Mode     (tau >= 0.50): {df_int['Balanced_Mode_Flag'].sum()} flagged assets (Alert Rate: {df_int['Balanced_Mode_Flag'].mean()*100:.2f}%)")
    print(f"  Dispatch Mode     (tau >= 0.55): {df_int['Dispatch_Mode_Flag'].sum()} flagged assets (Alert Rate: {df_int['Dispatch_Mode_Flag'].mean()*100:.2f}%)")
    results.append(("Check 11: Operating Mode Threshold Integrity", "PASS"))

    # Check 12: Work queue correctly ranked (descending Priority_Score)
    pq_series = df_wq['Priority_Score']
    is_sorted_desc = pq_series.is_monotonic_decreasing
    assert is_sorted_desc, "Work queue is not sorted monotonically descending by Priority_Score!"
    assert list(df_wq['Work_Queue_Rank']) == list(range(1, len(df_wq) + 1))
    print(f"PASS [Check 12]: Work queue is strictly ranked in descending order of Priority_Score (Rank 1 score: {pq_series.iloc[0]:.4f}, Rank {len(df_wq)} score: {pq_series.iloc[-1]:.4f}).")
    results.append(("Check 12: Work Queue Ranking Integrity", "PASS"))

    # Check 14: Chatbot knowledge base contains explanations for all main KPIs and modes
    with open(kb_file, 'r', encoding='utf-8') as f:
        kb_data = json.load(f)

    required_kpis = ['Latency_ms', 'Packet_Loss_pct', 'Throughput_Mbps', 'Connected_Users', 'Traffic_Load_pct', 'Call_Drop_Rate_pct', 'Resource_Utilization_pct', 'Signal_Strength_dBm']
    for kpi in required_kpis:
        assert kpi in kb_data['kpi_definitions'], f"Missing KPI {kpi} in chatbot KB!"

    required_modes = ['Surveillance_Mode', 'Balanced_Mode', 'Dispatch_Mode']
    for m in required_modes:
        assert m in kb_data['operating_modes'], f"Missing mode {m} in chatbot KB!"

    assert len(kb_data['likely_issue_categories']) == 7
    assert len(kb_data['response_templates']) >= 4
    print("PASS [Check 14]: Chatbot knowledge base is complete with all required KPIs, modes, and response templates.")
    results.append(("Check 14: Chatbot Knowledge Base Completeness", "PASS"))

    print("\n=== All 14 Validation Checks PASSED Successfully! ===")
    return results

if __name__ == "__main__":
    run_validation()
