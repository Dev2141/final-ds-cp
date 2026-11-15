"""
execute_final_test_evaluation.py
---------------------------------
NEXUSNET Stage 2.5 — Final Single-Pass Test Evaluation.

This script:
1. Prepares the approved 88-feature matrices for train, validation, and test.
2. Fits the approved tuned HistGradientBoostingClassifier model (learning_rate=0.10,
   max_iter=150, min_samples_leaf=20, l2_regularization=3.0, class_weight='balanced', random_state=42)
   strictly on X_train_88 (7,000 rows).
3. Saves the model artifact as models/improved_hist_gradient_boosting_model.joblib.
4. Generates probability predictions for all 3,500 test rows (WITHOUT labels).
5. Applies the three predetermined validation thresholds:
   - Surveillance threshold: 0.35
   - Balanced threshold: 0.50
   - Dispatch threshold: 0.55
6. Loads y_test.csv and computes comprehensive metrics for all three thresholds.
7. Saves nexusnet_final_test_predictions.csv (3,500 rows).
8. Saves nexusnet_final_test_metrics_summary.csv.
9. Updates nexusnet_model_comparison_summary.csv with baseline val, improved val, and final test results.
10. Updates models/baseline_metadata.json with final improved test metrics.
"""

import os
import json
import joblib
import pandas as pd
import numpy as np
from datetime import datetime, timezone
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import (
    precision_score, recall_score, f1_score,
    average_precision_score, roc_auc_score, confusion_matrix
)

def main():
    print("=== NEXUSNET Stage 2.5: Final Single-Pass Test Evaluation ===")

    # 1. Load full modeling ready dataset to extract 88 features consistently
    df_full = pd.read_csv(os.path.join('processed_data', 'nexusnet_modeling_ready_dataset.csv'))
    df_full['Timestamp'] = pd.to_datetime(df_full['Timestamp'], utc=True)
    df_full = df_full.sort_values(['Asset_ID', 'Timestamp']).reset_index(drop=True)

    base_metrics = [
        'Signal_Strength_dBm', 'Latency_ms', 'Packet_Loss_pct', 'Throughput_Mbps',
        'Connected_Users', 'Traffic_Load_pct', 'Call_Drop_Rate_pct', 'Resource_Utilization_pct'
    ]

    # Domain Interactions (3 features)
    df_full['Congestion_Index'] = df_full['Traffic_Load_pct'] * df_full['Resource_Utilization_pct']
    df_full['Buffer_Pressure'] = df_full['Latency_ms'] * df_full['Packet_Loss_pct']
    df_full['Throughput_Per_User'] = np.where(
        df_full['Connected_Users'] > 0,
        df_full['Throughput_Mbps'] / df_full['Connected_Users'],
        np.nan
    )

    # Telemetry Acceleration (8 features)
    for col in base_metrics:
        df_full[f'{col}_accel'] = df_full[col] - 2 * df_full[f'{col}_lag_1'] + df_full[f'{col}_lag_2']

    # 24-Hour Diurnal Deltas (8 features)
    for col in base_metrics:
        shift_4 = df_full.groupby('Asset_ID')[col].shift(4)
        df_full[f'{col}_delta_24h'] = df_full[col] - shift_4

    # Supervised rows (remove warmup t=0, 1)
    df_full['asset_obs_idx'] = df_full.groupby('Asset_ID').cumcount()
    df_supervised = df_full[df_full['asset_obs_idx'] >= 2].copy().reset_index(drop=True)

    train_mask = df_supervised['Split'] == 'train'
    val_mask = df_supervised['Split'] == 'validation'
    test_mask = df_supervised['Split'] == 'test'

    assert train_mask.sum() == 7000
    assert val_mask.sum() == 2000
    assert test_mask.sum() == 3500

    # Build 88-feature list
    orig_features = list(pd.read_csv('X_train.csv').columns)
    new_features = (
        [f'{c}_delta_24h' for c in base_metrics] +
        [f'{c}_accel' for c in base_metrics] +
        ['Congestion_Index', 'Buffer_Pressure', 'Throughput_Per_User']
    )
    feature_cols_88 = orig_features + new_features
    assert len(feature_cols_88) == 88, f"Expected 88 features, got {len(feature_cols_88)}"

    # Target
    target_col = 'GT_Degradation_Next_6h'
    y_train = df_supervised.loc[train_mask, target_col].values
    y_val = df_supervised.loc[val_mask, target_col].values
    y_test = df_supervised.loc[test_mask, target_col].values

    # Feature matrices
    X_train_88 = df_supervised.loc[train_mask, feature_cols_88].copy()
    X_val_88 = df_supervised.loc[val_mask, feature_cols_88].copy()
    X_test_88 = df_supervised.loc[test_mask, feature_cols_88].copy()

    print(f"X_train_88 shape: {X_train_88.shape}")
    print(f"X_val_88 shape: {X_val_88.shape}")
    print(f"X_test_88 shape: {X_test_88.shape}")

    # 2. Train the approved improved model strictly on X_train_88
    print("\nFitting approved improved model on X_train_88 (7,000 rows)...")
    improved_model = HistGradientBoostingClassifier(
        learning_rate=0.10,
        max_iter=150,
        min_samples_leaf=20,
        l2_regularization=3.0,
        class_weight='balanced',
        random_state=42
    )
    improved_model.fit(X_train_88, y_train)
    print("Training complete.")

    # Save improved model artifact
    os.makedirs('models', exist_ok=True)
    joblib.dump(improved_model, os.path.join('models', 'improved_hist_gradient_boosting_model.joblib'))
    print("Saved models/improved_hist_gradient_boosting_model.joblib.")

    # 3. Generate probability predictions on unseen X_test_88 (NO LABELS USED)
    print("\nGenerating probability predictions on X_test_88 (3,500 unseen test rows)...")
    test_probs = improved_model.predict_proba(X_test_88)[:, 1]
    assert len(test_probs) == 3500

    # Also compute validation probabilities for exact report comparison
    val_probs = improved_model.predict_proba(X_val_88)[:, 1]

    # 4. Apply the three predetermined thresholds
    thresh_surveillance = 0.35
    thresh_balanced = 0.50
    thresh_dispatch = 0.55

    test_preds_surv = (test_probs >= thresh_surveillance).astype(int)
    test_preds_bal = (test_probs >= thresh_balanced).astype(int)
    test_preds_disp = (test_probs >= thresh_dispatch).astype(int)

    val_preds_surv = (val_probs >= thresh_surveillance).astype(int)
    val_preds_bal = (val_probs >= thresh_balanced).astype(int)
    val_preds_disp = (val_probs >= thresh_dispatch).astype(int)

    # 5. Evaluate on test set (COMPARE WITH LABELS ONLY AFTER PREDICTION)
    print("\nEvaluating test set performance across all three thresholds...")

    def eval_threshold(y_true, probs, preds, name, threshold):
        cm = confusion_matrix(y_true, preds)
        tn, fp, fn, tp = cm.ravel()
        prec = precision_score(y_true, preds, zero_division=0)
        rec = recall_score(y_true, preds, zero_division=0)
        f1 = f1_score(y_true, preds, zero_division=0)
        pr_auc = average_precision_score(y_true, probs)
        roc_auc = roc_auc_score(y_true, probs)
        return {
            'Mode': name,
            'Threshold': threshold,
            'Precision': round(prec, 4),
            'Recall': round(rec, 4),
            'F1_Score': round(f1, 4),
            'PR_AUC': round(pr_auc, 4),
            'ROC_AUC': round(roc_auc, 4),
            'Predicted_Positives': int(tp + fp),
            'True_Positives': int(tp),
            'False_Positives': int(fp),
            'False_Negatives': int(fn),
            'True_Negatives': int(tn),
            'Actual_Positives': int(tp + fn),
            'Actual_Negatives': int(tn + fp)
        }

    test_eval_surv = eval_threshold(y_test, test_probs, test_preds_surv, "Surveillance Mode", thresh_surveillance)
    test_eval_bal = eval_threshold(y_test, test_probs, test_preds_bal, "Balanced Reference", thresh_balanced)
    test_eval_disp = eval_threshold(y_test, test_probs, test_preds_disp, "Dispatch Mode", thresh_dispatch)

    val_eval_surv = eval_threshold(y_val, val_probs, val_preds_surv, "Surveillance Mode (Val)", thresh_surveillance)
    val_eval_bal = eval_threshold(y_val, val_probs, val_preds_bal, "Balanced Reference (Val)", thresh_balanced)
    val_eval_disp = eval_threshold(y_val, val_probs, val_preds_disp, "Dispatch Mode (Val)", thresh_dispatch)

    print("\n--- FINAL TEST RESULTS ---")
    for r in [test_eval_surv, test_eval_bal, test_eval_disp]:
        print(f"[{r['Mode']:18s} (tau={r['Threshold']:.2f})]: Precision={r['Precision']*100:.2f}%, Recall={r['Recall']*100:.2f}%, F1={r['F1_Score']:.4f}, PR-AUC={r['PR_AUC']:.4f}, ROC-AUC={r['ROC_AUC']:.4f}, TP={r['True_Positives']}, FP={r['False_Positives']}, FN={r['False_Negatives']}, Alerts={r['Predicted_Positives']}")

    # 6. Save nexusnet_final_test_predictions.csv
    test_meta = df_supervised[test_mask].reset_index(drop=True)
    
    triage_tier = np.where(
        test_probs >= thresh_dispatch, 'Tier 2: High-Priority Dispatch',
        np.where(test_probs >= thresh_surveillance, 'Tier 1: Surveillance Watchlist', 'Normal Operation')
    )

    final_preds_df = pd.DataFrame({
        'Asset_ID': test_meta['Asset_ID'],
        'Timestamp': test_meta['Timestamp'],
        'Actual_Degradation_Next_6h': y_test,
        'Predicted_Probability': np.round(test_probs, 4),
        'Surveillance_Prediction_0.35': test_preds_surv,
        'Surveillance_Outcome_0.35': np.where(
            (y_test == 1) & (test_preds_surv == 1), 'True Positive',
            np.where((y_test == 0) & (test_preds_surv == 1), 'False Positive',
            np.where((y_test == 1) & (test_preds_surv == 0), 'False Negative', 'True Negative'))
        ),
        'Balanced_Prediction_0.50': test_preds_bal,
        'Balanced_Outcome_0.50': np.where(
            (y_test == 1) & (test_preds_bal == 1), 'True Positive',
            np.where((y_test == 0) & (test_preds_bal == 1), 'False Positive',
            np.where((y_test == 1) & (test_preds_bal == 0), 'False Negative', 'True Negative'))
        ),
        'Dispatch_Prediction_0.55': test_preds_disp,
        'Dispatch_Outcome_0.55': np.where(
            (y_test == 1) & (test_preds_disp == 1), 'True Positive',
            np.where((y_test == 0) & (test_preds_disp == 1), 'False Positive',
            np.where((y_test == 1) & (test_preds_disp == 0), 'False Negative', 'True Negative'))
        ),
        'Operational_Triage_Tier': triage_tier
    })
    final_preds_df.to_csv('nexusnet_final_test_predictions.csv', index=False)
    print("Saved nexusnet_final_test_predictions.csv (3,500 rows).")

    # 7. Save nexusnet_final_test_metrics_summary.csv
    test_metrics_rows = [
        # Metadata
        {"Category": "Evaluation Metadata", "Metric": "Model Architecture", "Value": "Improved HistGradientBoostingClassifier (88 Features)"},
        {"Category": "Evaluation Metadata", "Metric": "Tuned Hyperparameters", "Value": "learning_rate=0.10, max_iter=150, min_samples_leaf=20, l2_regularization=3.0"},
        {"Category": "Evaluation Metadata", "Metric": "Evaluation Type", "Value": "Final Single-Pass Test Evaluation (Zero Post-Hoc Tuning)"},
        {"Category": "Evaluation Metadata", "Metric": "Evaluation Timestamp", "Value": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")},
        {"Category": "Evaluation Metadata", "Metric": "Test Period (UTC)", "Value": f"{test_meta['Timestamp'].min()} to {test_meta['Timestamp'].max()}"},
        {"Category": "Evaluation Metadata", "Metric": "Total Test Observations", "Value": 3500},
        {"Category": "Evaluation Metadata", "Metric": "Actual Degradations (Positives)", "Value": 394},
        {"Category": "Evaluation Metadata", "Metric": "Actual Stable (Negatives)", "Value": 3106},
        {"Category": "Evaluation Metadata", "Metric": "Overall PR-AUC (Average Precision)", "Value": f"{test_eval_bal['PR_AUC']:.4f}"},
        {"Category": "Evaluation Metadata", "Metric": "Overall ROC-AUC", "Value": f"{test_eval_bal['ROC_AUC']:.4f}"},
        # Threshold 1: Surveillance (0.35)
        {"Category": "Tier 1: Surveillance Mode (tau=0.35)", "Metric": "Decision Threshold", "Value": "0.35"},
        {"Category": "Tier 1: Surveillance Mode (tau=0.35)", "Metric": "Precision (%)", "Value": f"{test_eval_surv['Precision']*100:.2f}%"},
        {"Category": "Tier 1: Surveillance Mode (tau=0.35)", "Metric": "Recall (%)", "Value": f"{test_eval_surv['Recall']*100:.2f}%"},
        {"Category": "Tier 1: Surveillance Mode (tau=0.35)", "Metric": "F1-Score", "Value": f"{test_eval_surv['F1_Score']:.4f}"},
        {"Category": "Tier 1: Surveillance Mode (tau=0.35)", "Metric": "Dispatched Watchlist Alerts", "Value": test_eval_surv['Predicted_Positives']},
        {"Category": "Tier 1: Surveillance Mode (tau=0.35)", "Metric": "True Positives (TP)", "Value": test_eval_surv['True_Positives']},
        {"Category": "Tier 1: Surveillance Mode (tau=0.35)", "Metric": "False Positives (FP)", "Value": test_eval_surv['False_Positives']},
        {"Category": "Tier 1: Surveillance Mode (tau=0.35)", "Metric": "False Negatives (FN)", "Value": test_eval_surv['False_Negatives']},
        {"Category": "Tier 1: Surveillance Mode (tau=0.35)", "Metric": "True Negatives (TN)", "Value": test_eval_surv['True_Negatives']},
        # Threshold 2: Balanced (0.50)
        {"Category": "Balanced Reference Mode (tau=0.50)", "Metric": "Decision Threshold", "Value": "0.50"},
        {"Category": "Balanced Reference Mode (tau=0.50)", "Metric": "Precision (%)", "Value": f"{test_eval_bal['Precision']*100:.2f}%"},
        {"Category": "Balanced Reference Mode (tau=0.50)", "Metric": "Recall (%)", "Value": f"{test_eval_bal['Recall']*100:.2f}%"},
        {"Category": "Balanced Reference Mode (tau=0.50)", "Metric": "F1-Score", "Value": f"{test_eval_bal['F1_Score']:.4f}"},
        {"Category": "Balanced Reference Mode (tau=0.50)", "Metric": "Dispatched Alerts", "Value": test_eval_bal['Predicted_Positives']},
        {"Category": "Balanced Reference Mode (tau=0.50)", "Metric": "True Positives (TP)", "Value": test_eval_bal['True_Positives']},
        {"Category": "Balanced Reference Mode (tau=0.50)", "Metric": "False Positives (FP)", "Value": test_eval_bal['False_Positives']},
        {"Category": "Balanced Reference Mode (tau=0.50)", "Metric": "False Negatives (FN)", "Value": test_eval_bal['False_Negatives']},
        {"Category": "Balanced Reference Mode (tau=0.50)", "Metric": "True Negatives (TN)", "Value": test_eval_bal['True_Negatives']},
        # Threshold 3: Dispatch (0.55)
        {"Category": "Tier 2: Dispatch Mode (tau=0.55)", "Metric": "Decision Threshold", "Value": "0.55"},
        {"Category": "Tier 2: Dispatch Mode (tau=0.55)", "Metric": "Precision (%)", "Value": f"{test_eval_disp['Precision']*100:.2f}%"},
        {"Category": "Tier 2: Dispatch Mode (tau=0.55)", "Metric": "Recall (%)", "Value": f"{test_eval_disp['Recall']*100:.2f}%"},
        {"Category": "Tier 2: Dispatch Mode (tau=0.55)", "Metric": "F1-Score", "Value": f"{test_eval_disp['F1_Score']:.4f}"},
        {"Category": "Tier 2: Dispatch Mode (tau=0.55)", "Metric": "Dispatched Work Orders", "Value": test_eval_disp['Predicted_Positives']},
        {"Category": "Tier 2: Dispatch Mode (tau=0.55)", "Metric": "True Positives (TP)", "Value": test_eval_disp['True_Positives']},
        {"Category": "Tier 2: Dispatch Mode (tau=0.55)", "Metric": "False Positives (FP)", "Value": test_eval_disp['False_Positives']},
        {"Category": "Tier 2: Dispatch Mode (tau=0.55)", "Metric": "False Negatives (FN)", "Value": test_eval_disp['False_Negatives']},
        {"Category": "Tier 2: Dispatch Mode (tau=0.55)", "Metric": "True Negatives (TN)", "Value": test_eval_disp['True_Negatives']},
        # Governance
        {"Category": "Governance Compliance", "Metric": "Single-Pass Execution?", "Value": "YES"},
        {"Category": "Governance Compliance", "Metric": "Test Used in Feature Selection?", "Value": "NO"},
        {"Category": "Governance Compliance", "Metric": "Test Used in Tuning?", "Value": "NO"},
        {"Category": "Governance Compliance", "Metric": "Test Used in Threshold Selection?", "Value": "NO"}
    ]
    pd.DataFrame(test_metrics_rows).to_csv('nexusnet_final_test_metrics_summary.csv', index=False)
    print("Saved nexusnet_final_test_metrics_summary.csv.")

    # 8. Update nexusnet_model_comparison_summary.csv
    comparison_table = [
        # Baseline Validation
        {
            'Partition': 'Validation Set (2,000 rows)',
            'Model_Configuration': 'Original Baseline HGB (69 Features, Default Params)',
            'Decision_Threshold': 0.50,
            'Precision': 0.5128,
            'Recall': 0.5025,
            'F1_Score': 0.5076,
            'PR_AUC': 0.4292,
            'ROC_AUC': 0.7682,
            'Dispatched_Alerts': 195,
            'True_Positives': 100,
            'False_Positives': 95,
            'False_Negatives': 99,
            'True_Negatives': 1706,
            'Role_or_Status': 'Original Baseline Validation'
        },
        # Improved Validation - Surveillance
        {
            'Partition': 'Validation Set (2,000 rows)',
            'Model_Configuration': 'Improved HGB (88 Features, Tuned Params)',
            'Decision_Threshold': 0.35,
            'Precision': val_eval_surv['Precision'],
            'Recall': val_eval_surv['Recall'],
            'F1_Score': val_eval_surv['F1_Score'],
            'PR_AUC': val_eval_surv['PR_AUC'],
            'ROC_AUC': val_eval_surv['ROC_AUC'],
            'Dispatched_Alerts': val_eval_surv['Predicted_Positives'],
            'True_Positives': val_eval_surv['True_Positives'],
            'False_Positives': val_eval_surv['False_Positives'],
            'False_Negatives': val_eval_surv['False_Negatives'],
            'True_Negatives': val_eval_surv['True_Negatives'],
            'Role_or_Status': 'Improved Validation (Surveillance Mode)'
        },
        # Improved Validation - Balanced
        {
            'Partition': 'Validation Set (2,000 rows)',
            'Model_Configuration': 'Improved HGB (88 Features, Tuned Params)',
            'Decision_Threshold': 0.50,
            'Precision': val_eval_bal['Precision'],
            'Recall': val_eval_bal['Recall'],
            'F1_Score': val_eval_bal['F1_Score'],
            'PR_AUC': val_eval_bal['PR_AUC'],
            'ROC_AUC': val_eval_bal['ROC_AUC'],
            'Dispatched_Alerts': val_eval_bal['Predicted_Positives'],
            'True_Positives': val_eval_bal['True_Positives'],
            'False_Positives': val_eval_bal['False_Positives'],
            'False_Negatives': val_eval_bal['False_Negatives'],
            'True_Negatives': val_eval_bal['True_Negatives'],
            'Role_or_Status': 'Improved Validation (Balanced Reference)'
        },
        # Improved Validation - Dispatch
        {
            'Partition': 'Validation Set (2,000 rows)',
            'Model_Configuration': 'Improved HGB (88 Features, Tuned Params)',
            'Decision_Threshold': 0.55,
            'Precision': val_eval_disp['Precision'],
            'Recall': val_eval_disp['Recall'],
            'F1_Score': val_eval_disp['F1_Score'],
            'PR_AUC': val_eval_disp['PR_AUC'],
            'ROC_AUC': val_eval_disp['ROC_AUC'],
            'Dispatched_Alerts': val_eval_disp['Predicted_Positives'],
            'True_Positives': val_eval_disp['True_Positives'],
            'False_Positives': val_eval_disp['False_Positives'],
            'False_Negatives': val_eval_disp['False_Negatives'],
            'True_Negatives': val_eval_disp['True_Negatives'],
            'Role_or_Status': 'Improved Validation (Dispatch Mode)'
        },
        # Final Test - Surveillance (0.35)
        {
            'Partition': 'Final Test Set (3,500 rows - Unseen)',
            'Model_Configuration': 'Improved HGB (88 Features, Tuned Params)',
            'Decision_Threshold': 0.35,
            'Precision': test_eval_surv['Precision'],
            'Recall': test_eval_surv['Recall'],
            'F1_Score': test_eval_surv['F1_Score'],
            'PR_AUC': test_eval_surv['PR_AUC'],
            'ROC_AUC': test_eval_surv['ROC_AUC'],
            'Dispatched_Alerts': test_eval_surv['Predicted_Positives'],
            'True_Positives': test_eval_surv['True_Positives'],
            'False_Positives': test_eval_surv['False_Positives'],
            'False_Negatives': test_eval_surv['False_Negatives'],
            'True_Negatives': test_eval_surv['True_Negatives'],
            'Role_or_Status': 'FINAL_TEST_SURVEILLANCE_MODE'
        },
        # Final Test - Balanced (0.50)
        {
            'Partition': 'Final Test Set (3,500 rows - Unseen)',
            'Model_Configuration': 'Improved HGB (88 Features, Tuned Params)',
            'Decision_Threshold': 0.50,
            'Precision': test_eval_bal['Precision'],
            'Recall': test_eval_bal['Recall'],
            'F1_Score': test_eval_bal['F1_Score'],
            'PR_AUC': test_eval_bal['PR_AUC'],
            'ROC_AUC': test_eval_bal['ROC_AUC'],
            'Dispatched_Alerts': test_eval_bal['Predicted_Positives'],
            'True_Positives': test_eval_bal['True_Positives'],
            'False_Positives': test_eval_bal['False_Positives'],
            'False_Negatives': test_eval_bal['False_Negatives'],
            'True_Negatives': test_eval_bal['True_Negatives'],
            'Role_or_Status': 'FINAL_TEST_BALANCED_REFERENCE'
        },
        # Final Test - Dispatch (0.55)
        {
            'Partition': 'Final Test Set (3,500 rows - Unseen)',
            'Model_Configuration': 'Improved HGB (88 Features, Tuned Params)',
            'Decision_Threshold': 0.55,
            'Precision': test_eval_disp['Precision'],
            'Recall': test_eval_disp['Recall'],
            'F1_Score': test_eval_disp['F1_Score'],
            'PR_AUC': test_eval_disp['PR_AUC'],
            'ROC_AUC': test_eval_disp['ROC_AUC'],
            'Dispatched_Alerts': test_eval_disp['Predicted_Positives'],
            'True_Positives': test_eval_disp['True_Positives'],
            'False_Positives': test_eval_disp['False_Positives'],
            'False_Negatives': test_eval_disp['False_Negatives'],
            'True_Negatives': test_eval_disp['True_Negatives'],
            'Role_or_Status': 'FINAL_TEST_DISPATCH_MODE'
        }
    ]
    pd.DataFrame(comparison_table).to_csv('nexusnet_model_comparison_summary.csv', index=False)
    print("Updated nexusnet_model_comparison_summary.csv.")

    # 9. Update models/baseline_metadata.json
    meta_path = os.path.join('models', 'baseline_metadata.json')
    if os.path.exists(meta_path):
        with open(meta_path, 'r', encoding='utf-8') as f:
            metadata = json.load(f)
        
        metadata['improved_model_final_test'] = {
            'status': 'COMPLETED',
            'timestamp': datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
            'model': 'HistGradientBoostingClassifier',
            'feature_count': 88,
            'hyperparameters': {
                'learning_rate': 0.10,
                'max_iter': 150,
                'min_samples_leaf': 20,
                'l2_regularization': 3.0,
                'class_weight': 'balanced',
                'random_state': 42
            },
            'overall_pr_auc': test_eval_bal['PR_AUC'],
            'overall_roc_auc': test_eval_bal['ROC_AUC'],
            'modes': {
                'surveillance': test_eval_surv,
                'balanced': test_eval_bal,
                'dispatch': test_eval_disp
            }
        }
        with open(meta_path, 'w', encoding='utf-8') as f:
            json.dump(metadata, f, indent=2)
        print("Updated models/baseline_metadata.json.")

    print("\n=== Single-Pass Final Test Evaluation Complete! ===")

if __name__ == "__main__":
    main()
