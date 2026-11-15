"""
evaluate_test_set.py
--------------------
NEXUSNET Stage 2.3 — Final Single-Pass Test Evaluation.

This script:
1. Loads the saved trained HistGradientBoostingClassifier model from disk (NO RETRAINING).
2. Loads X_test.csv (3,500 rows, 69 features).
3. Generates probability predictions for all 3,500 test rows without using test labels.
4. Applies the fixed, predetermined threshold of 0.50 to generate binary predictions.
5. Loads y_test.csv (hidden ground-truth labels) and computes evaluation metrics:
   - Precision, Recall, F1-Score, PR-AUC, ROC-AUC
   - Confusion matrix (TN, FP, FN, TP), Predicted Positives, Actual Positives
6. Aligns test predictions with Asset_ID and Timestamp for operational transparency and saves nexusnet_test_predictions.csv.
7. Saves nexusnet_test_metrics_summary.csv.
8. Updates nexusnet_model_comparison_summary.csv with both validation and test metrics.
9. Updates models/baseline_metadata.json with final test metrics.
"""

import os
import json
import joblib
import pandas as pd
import numpy as np
from datetime import datetime, timezone
from sklearn.metrics import (
    precision_score, recall_score, f1_score,
    average_precision_score, roc_auc_score, confusion_matrix
)

def main():
    print("=== NEXUSNET Stage 2.3: Final Single-Pass Test Evaluation ===")

    # 1. Load trained model artifact (NO RETRAINING)
    model_path = os.path.join("models", "hist_gradient_boosting_model.joblib")
    assert os.path.exists(model_path), f"Trained model not found at {model_path}"
    model = joblib.load(model_path)
    print(f"Loaded trained model artifact: {type(model).__name__}")

    # 2. Load X_test.csv
    X_test = pd.read_csv("X_test.csv")
    print(f"Loaded X_test.csv: shape = {X_test.shape}")
    assert X_test.shape == (3500, 69), f"Expected (3500, 69), got {X_test.shape}"

    # 3. Predict probabilities on X_test (NO LABELS USED)
    print("Generating test probability predictions on unseen feature matrix...")
    test_probs = model.predict_proba(X_test)[:, 1]
    assert len(test_probs) == 3500, f"Expected 3500 probability scores, got {len(test_probs)}"

    # 4. Apply fixed validation threshold (0.50)
    selected_threshold = 0.50
    test_preds = (test_probs >= selected_threshold).astype(int)
    print(f"Applied fixed decision threshold = {selected_threshold:.2f}")

    # 5. Load y_test.csv ONLY AFTER predictions are generated
    y_test_df = pd.read_csv("y_test.csv")
    target_col = "GT_Degradation_Next_6h"
    assert target_col in y_test_df.columns
    y_test = y_test_df[target_col].copy()
    assert len(y_test) == 3500

    # Test class distribution
    neg_count = (y_test == 0).sum()
    pos_count = (y_test == 1).sum()
    pos_rate = pos_count / len(y_test) * 100
    print(f"\nTest-Set Class Distribution:")
    print(f"  Negatives (0): {neg_count} ({100-pos_rate:.2f}%)")
    print(f"  Positives (1): {pos_count} ({pos_rate:.2f}%)")
    print(f"  Total: {len(y_test)}")

    # 6. Compute Evaluation Metrics
    cm = confusion_matrix(y_test, test_preds)
    tn, fp, fn, tp = cm.ravel()
    prec = precision_score(y_test, test_preds, zero_division=0)
    rec = recall_score(y_test, test_preds, zero_division=0)
    f1 = f1_score(y_test, test_preds, zero_division=0)
    pr_auc = average_precision_score(y_test, test_probs)
    roc_auc = roc_auc_score(y_test, test_probs)
    pred_pos = int(tp + fp)
    actual_pos = int(tp + fn)

    print("\n--- Final Test Evaluation Results (Threshold = 0.50) ---")
    print(f"Precision: {prec:.4f}")
    print(f"Recall: {rec:.4f}")
    print(f"F1-Score: {f1:.4f}")
    print(f"PR-AUC (Average Precision): {pr_auc:.4f}")
    print(f"ROC-AUC: {roc_auc:.4f}")
    print(f"Confusion Matrix: TN={tn}, FP={fp}, FN={fn}, TP={tp}")
    print(f"Predicted Positives: {pred_pos}")
    print(f"Actual Positives: {actual_pos}")
    print(f"False Positives: {fp}")
    print(f"False Negatives: {fn}")

    # 7. Create nexusnet_test_predictions.csv
    # Align with Asset_ID and Timestamp
    df_full = pd.read_csv(os.path.join('processed_data', 'nexusnet_modeling_ready_dataset.csv'))
    df_full = df_full.sort_values(['Asset_ID', 'Timestamp']).reset_index(drop=True)
    df_full['asset_obs_idx'] = df_full.groupby('Asset_ID').cumcount()
    df_supervised = df_full[df_full['asset_obs_idx'] >= 2].reset_index(drop=True)
    test_meta = df_supervised[df_supervised['Split'] == 'test'].reset_index(drop=True)

    assert len(test_meta) == 3500
    assert (test_meta[target_col] == y_test).all()

    test_preds_df = pd.DataFrame({
        'Asset_ID': test_meta['Asset_ID'],
        'Timestamp': test_meta['Timestamp'],
        'Actual_Degradation_Next_6h': y_test,
        'Predicted_Probability': np.round(test_probs, 4),
        'Predicted_Degradation_Next_6h': test_preds,
        'Decision_Threshold': selected_threshold,
        'Classification_Outcome': np.where(
            (y_test == 1) & (test_preds == 1), 'True Positive',
            np.where((y_test == 0) & (test_preds == 1), 'False Positive',
            np.where((y_test == 1) & (test_preds == 0), 'False Negative', 'True Negative'))
        )
    })
    test_preds_df.to_csv('nexusnet_test_predictions.csv', index=False)
    print("Saved nexusnet_test_predictions.csv (3,500 rows).")

    # 8. Create nexusnet_test_metrics_summary.csv
    test_metrics = [
        {"Category": "Evaluation Metadata", "Metric": "Model Architecture", "Value": "HistGradientBoostingClassifier"},
        {"Category": "Evaluation Metadata", "Metric": "Evaluation Type", "Value": "Final Single-Pass Test Evaluation"},
        {"Category": "Evaluation Metadata", "Metric": "Decision Threshold", "Value": f"{selected_threshold:.2f} (Predetermined from Validation)"},
        {"Category": "Evaluation Metadata", "Metric": "Evaluation Timestamp", "Value": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")},
        {"Category": "Evaluation Metadata", "Metric": "Test Period (UTC)", "Value": f"{test_meta['Timestamp'].min()} to {test_meta['Timestamp'].max()}"},
        {"Category": "Evaluation Metadata", "Metric": "Total Test Observations", "Value": len(y_test)},
        {"Category": "Evaluation Metadata", "Metric": "Unique Assets Evaluated", "Value": test_meta['Asset_ID'].nunique()},
        {"Category": "Ground Truth Distribution", "Metric": "Actual Negatives (Stable)", "Value": int(tn + fp)},
        {"Category": "Ground Truth Distribution", "Metric": "Actual Positives (Degradation)", "Value": int(tp + fn)},
        {"Category": "Ground Truth Distribution", "Metric": "Test Positive Prevalence (%)", "Value": f"{pos_rate:.2f}%"},
        {"Category": "Classification Performance", "Metric": "Precision", "Value": f"{prec:.4f}"},
        {"Category": "Classification Performance", "Metric": "Recall", "Value": f"{rec:.4f}"},
        {"Category": "Classification Performance", "Metric": "F1-Score", "Value": f"{f1:.4f}"},
        {"Category": "Classification Performance", "Metric": "PR-AUC (Average Precision)", "Value": f"{pr_auc:.4f}"},
        {"Category": "Classification Performance", "Metric": "ROC-AUC", "Value": f"{roc_auc:.4f}"},
        {"Category": "Confusion Matrix", "Metric": "True Positives (TP)", "Value": int(tp)},
        {"Category": "Confusion Matrix", "Metric": "False Positives (FP)", "Value": int(fp)},
        {"Category": "Confusion Matrix", "Metric": "False Negatives (FN)", "Value": int(fn)},
        {"Category": "Confusion Matrix", "Metric": "True Negatives (TN)", "Value": int(tn)},
        {"Category": "Operational Dispatch", "Metric": "Total Dispatched Alerts", "Value": int(pred_pos)},
        {"Category": "Operational Dispatch", "Metric": "Alert Accuracy (Precision)", "Value": f"{prec * 100:.2f}%"},
        {"Category": "Operational Dispatch", "Metric": "Degradation Coverage (Recall)", "Value": f"{rec * 100:.2f}%"},
        {"Category": "Governance Confirmation", "Metric": "Test Used in Training?", "Value": "NO (Model trained strictly on Train split)"},
        {"Category": "Governance Confirmation", "Metric": "Test Used in Threshold Selection?", "Value": "NO (Threshold fixed at 0.50 from Validation)"},
        {"Category": "Governance Confirmation", "Metric": "Single-Pass Execution?", "Value": "YES (Single pass without re-evaluation or tuning)"}
    ]
    pd.DataFrame(test_metrics).to_csv('nexusnet_test_metrics_summary.csv', index=False)
    print("Saved nexusnet_test_metrics_summary.csv.")

    # 9. Update nexusnet_model_comparison_summary.csv with both Validation and Test results
    comparison_records = [
        {
            'Partition': 'Validation Set (2,000 rows)',
            'Model': 'Logistic Regression (Default)',
            'Decision_Threshold': 0.50,
            'Precision': 0.1956,
            'Recall': 0.7085,
            'F1_Score': 0.3065,
            'PR_AUC': 0.2907,
            'ROC_AUC': 0.7541,
            'Predicted_Positives': 721,
            'True_Positives': 141,
            'False_Positives': 580,
            'False_Negatives': 58,
            'True_Negatives': 1221,
            'Role_or_Status': 'Baseline Comparison'
        },
        {
            'Partition': 'Validation Set (2,000 rows)',
            'Model': 'Logistic Regression (Tuned Threshold)',
            'Decision_Threshold': 0.75,
            'Precision': 0.4839,
            'Recall': 0.3769,
            'F1_Score': 0.4237,
            'PR_AUC': 0.2907,
            'ROC_AUC': 0.7541,
            'Predicted_Positives': 155,
            'True_Positives': 75,
            'False_Positives': 80,
            'False_Negatives': 124,
            'True_Negatives': 1721,
            'Role_or_Status': 'Tuned Linear Baseline'
        },
        {
            'Partition': 'Validation Set (2,000 rows)',
            'Model': 'HistGradientBoostingClassifier',
            'Decision_Threshold': 0.50,
            'Precision': 0.5128,
            'Recall': 0.5025,
            'F1_Score': 0.5076,
            'PR_AUC': 0.4292,
            'ROC_AUC': 0.7682,
            'Predicted_Positives': 195,
            'True_Positives': 100,
            'False_Positives': 95,
            'False_Negatives': 99,
            'True_Negatives': 1706,
            'Role_or_Status': 'Selected Architecture & Threshold'
        },
        {
            'Partition': 'Test Set (3,500 rows - Unseen)',
            'Model': 'HistGradientBoostingClassifier (Final Test)',
            'Decision_Threshold': selected_threshold,
            'Precision': round(prec, 4),
            'Recall': round(rec, 4),
            'F1_Score': round(f1, 4),
            'PR_AUC': round(pr_auc, 4),
            'ROC_AUC': round(roc_auc, 4),
            'Predicted_Positives': pred_pos,
            'True_Positives': int(tp),
            'False_Positives': int(fp),
            'False_Negatives': int(fn),
            'True_Negatives': int(tn),
            'Role_or_Status': 'FINAL_EVALUATION_RESULT'
        }
    ]
    pd.DataFrame(comparison_records).to_csv('nexusnet_model_comparison_summary.csv', index=False)
    print("Updated nexusnet_model_comparison_summary.csv.")

    # 10. Update models/baseline_metadata.json
    with open('models/baseline_metadata.json', 'r', encoding='utf-8') as f:
        meta = json.load(f)

    meta['test_evaluation'] = {
        'status': 'COMPLETED',
        'evaluation_timestamp': datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
        'model': 'HistGradientBoostingClassifier',
        'threshold': selected_threshold,
        'test_rows': len(y_test),
        'metrics': {
            'precision': round(prec, 4),
            'recall': round(rec, 4),
            'f1_score': round(f1, 4),
            'pr_auc': round(pr_auc, 4),
            'roc_auc': round(roc_auc, 4),
            'true_positives': int(tp),
            'false_positives': int(fp),
            'false_negatives': int(fn),
            'true_negatives': int(tn),
            'predicted_positives': pred_pos,
            'actual_positives': actual_pos
        }
    }
    meta['status'] = 'FINAL_TEST_EVALUATION_COMPLETE'
    with open('models/baseline_metadata.json', 'w', encoding='utf-8') as f:
        json.dump(meta, f, indent=2)
    print("Updated models/baseline_metadata.json.")

if __name__ == "__main__":
    main()
