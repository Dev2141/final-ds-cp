"""
NEXUSNET Supabase / PostgreSQL Database Seeding Script
======================================================
Usage:
    python scripts/seed_supabase.py --db-url "postgresql://postgres:PASSWORD@db.xxx.supabase.co:5432/postgres"

Or with environment variable:
    export DATABASE_URL="postgresql://postgres:PASSWORD@db.xxx.supabase.co:5432/postgres"
    python scripts/seed_supabase.py
"""

import os
import sys
import argparse
import urllib.parse
import pandas as pd
import psycopg2
from psycopg2.extras import execute_batch

def sanitize_db_url(url: str) -> str:
    if not url:
        return url
    prefix = 'postgresql://' if url.startswith('postgresql://') else ('postgres://' if url.startswith('postgres://') else '')
    if not prefix:
        return url
    rest = url[len(prefix):]
    if '@' in rest:
        creds, host_part = rest.rsplit('@', 1)
        if ':' in creds:
            user, pwd = creds.split(':', 1)
            if pwd.startswith('[') and pwd.endswith(']'):
                pwd = pwd[1:-1]
            pwd = urllib.parse.quote_plus(pwd)
            return f'{prefix}{user}:{pwd}@{host_part}'
    return url

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCHEMA_FILE = os.path.join(BASE_DIR, "database", "schema.sql")
ASSETS_CSV = os.path.join(BASE_DIR, "data", "raw", "nexusnet_worldwide_network_assets_14000.csv")
INTEL_CSV = os.path.join(BASE_DIR, "outputs", "intelligence", "nexusnet_operator_intelligence_output.csv")
HISTORY_CSV = os.path.join(BASE_DIR, "data", "samples", "sample_asset_histories.csv")

def run_seed(db_url: str):
    print("=" * 65)
    print(" NEXUSNET DATABASE SEED PIPELINE (SUPABASE / POSTGRESQL)")
    print("=" * 65)

    if not db_url:
        print("[ERROR] No DATABASE_URL provided. Pass --db-url or set DATABASE_URL environment variable.")
        sys.exit(1)

    db_url = sanitize_db_url(db_url)
    print(f"[1/4] Connecting to PostgreSQL database...")
    try:
        conn = psycopg2.connect(db_url)
        conn.autocommit = True
        cur = conn.cursor()
        print("  -> Connected successfully!")
    except Exception as e:
        print(f"  -> [FAILED] Connection error: {e}")
        sys.exit(1)

    print(f"[2/4] Initializing database tables from schema.sql...")
    try:
        with open(SCHEMA_FILE, "r", encoding="utf-8") as f:
            schema_sql = f.read()
        cur.execute(schema_sql)
        print("  -> Schema initialized successfully.")
    except Exception as e:
        print(f"  -> [FAILED] Schema initialization error: {e}")
        sys.exit(1)

    # Seed Assets
    print(f"[3/4] Seeding master assets from {os.path.basename(ASSETS_CSV)}...")
    if os.path.exists(ASSETS_CSV):
        df_assets = pd.read_csv(ASSETS_CSV)
        # Clean null values
        df_assets = df_assets.where(pd.notnull(df_assets), None)

        asset_sql = """
        INSERT INTO assets (
            asset_id, asset_type, continent, country, city, region,
            latitude, longitude, signal_strength_dbm, latency_ms,
            packet_loss_pct, throughput_mbps, connected_users,
            traffic_load_pct, call_drop_rate_pct, resource_utilization_pct, timestamp
        ) VALUES (
            %(Asset_ID)s, %(Asset_Type)s, %(Continent)s, %(Country)s, %(City)s, %(Region)s,
            %(Latitude)s, %(Longitude)s, %(Signal_Strength_dBm)s, %(Latency_ms)s,
            %(Packet_Loss_pct)s, %(Throughput_Mbps)s, %(Connected_Users)s,
            %(Traffic_Load_pct)s, %(Call_Drop_Rate_pct)s, %(Resource_Utilization_pct)s, %(Timestamp)s
        )
        ON CONFLICT (asset_id) DO UPDATE SET
            signal_strength_dbm = EXCLUDED.signal_strength_dbm,
            latency_ms = EXCLUDED.latency_ms,
            packet_loss_pct = EXCLUDED.packet_loss_pct,
            throughput_mbps = EXCLUDED.throughput_mbps,
            connected_users = EXCLUDED.connected_users,
            traffic_load_pct = EXCLUDED.traffic_load_pct,
            call_drop_rate_pct = EXCLUDED.call_drop_rate_pct,
            resource_utilization_pct = EXCLUDED.resource_utilization_pct,
            timestamp = EXCLUDED.timestamp;
        """
        records = df_assets.to_dict(orient="records")
        execute_batch(cur, asset_sql, records, page_size=1000)
        print(f"  -> Successfully seeded {len(records)} network assets.")
    else:
        print(f"  -> [WARNING] {ASSETS_CSV} not found, skipping assets seed.")

    # Seed Operator Intelligence
    print(f"[4/4] Seeding operator intelligence from {os.path.basename(INTEL_CSV)}...")
    if os.path.exists(INTEL_CSV):
        df_intel = pd.read_csv(INTEL_CSV)
        df_intel = df_intel.where(pd.notnull(df_intel), None)

        intel_sql = """
        INSERT INTO operator_intelligence (
            asset_id, timestamp, predicted_probability, risk_level, confidence_level,
            surveillance_mode_flag, balanced_mode_flag, dispatch_mode_flag,
            likely_issue_category, recommended_action_category, recommended_action,
            recommended_urgency, operational_severity_score, priority_score,
            demonstration_status, explanation_text, investigation_checklist
        ) VALUES (
            %(Asset_ID)s, %(Timestamp)s, %(Predicted_Probability)s, %(Risk_Level)s, %(Confidence_Level)s,
            %(Surveillance_Mode_Flag)s, %(Balanced_Mode_Flag)s, %(Dispatch_Mode_Flag)s,
            %(Likely_Issue_Category)s, %(Recommended_Action_Category)s, %(Recommended_Action)s,
            %(Recommended_Urgency)s, %(Operational_Severity_Score)s, %(Priority_Score)s,
            %(Demonstration_Status)s, %(Explanation_Text)s, %(Investigation_Checklist)s
        );
        """
        # Ensure only assets that exist in the assets table are inserted
        cur.execute("SELECT asset_id FROM assets;")
        valid_asset_ids = set(r[0] for r in cur.fetchall())
        valid_intel_records = [
            r for r in df_intel.to_dict(orient="records")
            if str(r.get("Asset_ID")) in valid_asset_ids
        ]
        execute_batch(cur, intel_sql, valid_intel_records, page_size=500)
        print(f"  -> Successfully seeded {len(valid_intel_records)} operator intelligence records.")
    else:
        print(f"  -> [WARNING] {INTEL_CSV} not found, skipping intelligence seed.")

    # Seed Sample Asset Histories if available
    if os.path.exists(HISTORY_CSV):
        print(f"[*] Seeding asset histories from {os.path.basename(HISTORY_CSV)}...")
        df_hist = pd.read_csv(HISTORY_CSV)
        df_hist = df_hist.where(pd.notnull(df_hist), None)

        hist_sql = """
        INSERT INTO sample_asset_histories (
            asset_id, timestamp, latency_ms, packet_loss_pct, throughput_mbps,
            connected_users, resource_utilization_pct, operating_scenario,
            scenario_description, incident_id, incident_cause, incident_severity,
            incident_active, gt_incident_next_6h, gt_degradation_next_6h, priority_score
        ) VALUES (
            %(Asset_ID)s, %(Timestamp)s, %(Latency_ms)s, %(Packet_Loss_pct)s, %(Throughput_Mbps)s,
            %(Connected_Users)s, %(Resource_Utilization_pct)s, %(Operating_Scenario)s,
            %(Scenario_Description)s, %(Incident_ID)s, %(Incident_Cause)s, %(Incident_Severity)s,
            %(Incident_Active)s, %(GT_Incident_Next_6h)s, %(GT_Degradation_Next_6h)s, %(Priority_Score)s
        );
        """
        records = df_hist.to_dict(orient="records")
        execute_batch(cur, hist_sql, records, page_size=1000)
        print(f"  -> Successfully seeded {len(records)} historical telemetry rows.")

    cur.close()
    conn.close()
    print("=" * 65)
    print(" [COMPLETED] Database seeding finished successfully!")
    print("=" * 65)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="NEXUSNET Database Seeder")
    parser.add_argument("--db-url", type=str, default=os.getenv("DATABASE_URL"), help="PostgreSQL connection URI")
    args = parser.parse_args()
    run_seed(args.db_url)
