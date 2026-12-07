"""
NEXUSNET FastAPI Backend Service
=================================
Serves live operator intelligence data from Stage 3 artifacts:
- nexusnet_operator_intelligence_output.csv
- nexusnet_operator_work_queue.csv
- nexusnet_chatbot_knowledge_base.json
- nexusnet_worldwide_network_assets_14000.csv
- sample_asset_histories.csv

Strict governance:
- Zero live display of ground-truth fields (Incident_Active, GT_*, Demonstration_Status)
- No physical root cause claims
- Serves verified precomputed intelligence data
"""

import re
import json
import os
import math
import uuid
import io
import urllib.parse
from datetime import datetime, timezone
from typing import Dict, List, Optional, Any

import pandas as pd
import numpy as np
from fastapi import FastAPI, Query, HTTPException, Path as FastAPIPath, UploadFile, File, Form, Response, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# -----------------------------------------------------------------------------
# App Setup & CORS
# -----------------------------------------------------------------------------
app = FastAPI(
    title="NEXUSNET Intelligence & Decision-Support API",
    version="3.0.0",
    description="Backend API for NEXUSNET AI Telecom Decision Support Platform"
)

ALLOWED_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "*").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS if "*" not in ALLOWED_ORIGINS else ["*"],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(BASE_DIR)

# -----------------------------------------------------------------------------
# Data Loading & In-Memory Stores
# -----------------------------------------------------------------------------
def resolve_path(filename: str, subdirs: list) -> str:
    # First check BASE_DIR, then ROOT_DIR, then specific subdirs
    candidates = [
        os.path.join(BASE_DIR, filename),
        os.path.join(ROOT_DIR, filename),
    ]
    for sd in subdirs:
        candidates.append(os.path.join(ROOT_DIR, sd, filename))
    for c in candidates:
        if os.path.exists(c):
            return c
    return candidates[0]

INTELLIGENCE_CSV = resolve_path("nexusnet_operator_intelligence_output.csv", ["outputs/intelligence", "outputs"])
WORK_QUEUE_CSV = resolve_path("nexusnet_operator_work_queue.csv", ["outputs/intelligence", "outputs"])
KNOWLEDGE_BASE_JSON = resolve_path("nexusnet_chatbot_knowledge_base.json", ["outputs/intelligence", "outputs"])
ASSETS_CSV = resolve_path("nexusnet_worldwide_network_assets_14000.csv", ["data/raw", "data"])
HISTORY_CSV = resolve_path("sample_asset_histories.csv", ["data/samples", "data"])

print("[STARTUP] Loading NEXUSNET datasets...")
df_intel = pd.read_csv(INTELLIGENCE_CSV) if os.path.exists(INTELLIGENCE_CSV) else pd.DataFrame()
df_work_queue = pd.read_csv(WORK_QUEUE_CSV) if os.path.exists(WORK_QUEUE_CSV) else pd.DataFrame()
df_assets_all = pd.read_csv(ASSETS_CSV) if os.path.exists(ASSETS_CSV) else pd.DataFrame()
df_history = pd.read_csv(HISTORY_CSV) if os.path.exists(HISTORY_CSV) else pd.DataFrame()

def sanitize_db_url(url: Optional[str]) -> Optional[str]:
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


def build_db_candidates(raw_url: Optional[str]) -> List[str]:
    """
    Build connection candidates starting with DATABASE_URL and falling back to
    Supabase Supavisor IPv4 Session Pooler URLs if the direct db.<ref>.supabase.co
    IPv6-only hostname fails DNS resolution on IPv4-only hosts like Render.
    """
    if not raw_url:
        return []
    candidates: List[str] = []

    def with_ssl(dsn: str) -> str:
        if "supabase." in dsn and "sslmode=" not in dsn:
            sep = "&" if "?" in dsn else "?"
            return f"{dsn}{sep}sslmode=require"
        return dsn

    candidates.append(with_ssl(raw_url))

    try:
        parsed = urllib.parse.urlparse(raw_url)
        host = parsed.hostname or ""
        m = re.match(r"^db\.([a-z0-9]+)\.supabase\.co$", host)
        if m:
            project_ref = m.group(1)
            user = parsed.username or "postgres"
            pwd = parsed.password or ""
            dbname = (parsed.path or "/postgres").lstrip("/") or "postgres"
            pooler_user = user if f".{project_ref}" in user else f"{user}.{project_ref}"
            env_region = os.getenv("SUPABASE_REGION", "").strip()
            regions = []
            for r in [
                env_region,
                "ap-northeast-1",
                "ap-south-1",
                "ap-southeast-1",
                "us-east-1",
                "us-west-1",
                "eu-west-1",
                "eu-central-1",
            ]:
                if r and r not in regions:
                    regions.append(r)

            for reg in regions:
                for shard in ("aws-0", "aws-1"):
                    pool_host = f"{shard}-{reg}.pooler.supabase.com"
                    candidates.append(
                        f"postgresql://{pooler_user}:{pwd}@{pool_host}:5432/{dbname}?sslmode=require"
                    )
    except Exception:
        pass

    return candidates


RAW_DATABASE_URL = sanitize_db_url(os.getenv("DATABASE_URL"))
ACTIVE_DATABASE_URL: Optional[str] = None
DB_CONNECTION_ERROR: Optional[str] = None
DB_CONNECTION_HOST: Optional[str] = None


def get_db_connection(timeout: int = 4):
    """Connect to PostgreSQL using cached active DSN or fallback pooler candidates."""
    global ACTIVE_DATABASE_URL, DB_CONNECTION_ERROR, DB_CONNECTION_HOST
    if not RAW_DATABASE_URL:
        return None
    try:
        import psycopg2
    except ImportError:
        DB_CONNECTION_ERROR = "psycopg2 not installed"
        return None

    if ACTIVE_DATABASE_URL:
        try:
            conn = psycopg2.connect(ACTIVE_DATABASE_URL, connect_timeout=timeout)
            DB_CONNECTION_ERROR = None
            return conn
        except Exception:
            ACTIVE_DATABASE_URL = None

    last_err = None
    for candidate in build_db_candidates(RAW_DATABASE_URL):
        try:
            conn = psycopg2.connect(candidate, connect_timeout=timeout)
            ACTIVE_DATABASE_URL = candidate
            DB_CONNECTION_ERROR = None
            try:
                DB_CONNECTION_HOST = urllib.parse.urlparse(candidate).hostname
            except Exception:
                DB_CONNECTION_HOST = "postgresql"
            return conn
        except Exception as e:
            last_err = str(e)
            continue

    DB_CONNECTION_ERROR = last_err
    return None


def build_geo_lookup_from_df(df_src: pd.DataFrame) -> Dict[str, Dict[str, Any]]:
    lookup: Dict[str, Dict[str, Any]] = {}
    if not df_src.empty and "Asset_ID" in df_src.columns:
        geo_dedup = df_src.drop_duplicates(subset=["Asset_ID"], keep="last")
        for _, row in geo_dedup.iterrows():
            lat_val = row.get("Latitude")
            lng_val = row.get("Longitude")
            lookup[str(row["Asset_ID"])] = {
                "latitude": float(lat_val) if pd.notna(lat_val) else None,
                "longitude": float(lng_val) if pd.notna(lng_val) else None,
                "city": str(row.get("City") or "NOC Node"),
                "country": str(row.get("Country") or "Global"),
                "continent": str(row.get("Continent") or "Global"),
                "region": str(row.get("Region") or "Global"),
            }
    return lookup


# Build initial coordinate lookup from CSV assets
ASSET_GEO_LOOKUP = build_geo_lookup_from_df(df_assets_all)

kb_data = {}
if os.path.exists(KNOWLEDGE_BASE_JSON):
    with open(KNOWLEDGE_BASE_JSON, "r", encoding="utf-8") as f:
        kb_data = json.load(f)

# In-memory stores (synced with PostgreSQL when DATABASE_URL is configured)
ACTION_TICKETS: List[Dict[str, Any]] = []
PROVISIONED_ASSETS: List[Dict[str, Any]] = []
SAVED_BATCH_UPLOADS: List[Dict[str, Any]] = []


def _format_ts_str(val: Any) -> str:
    try:
        if val is None or val is pd.NaT or pd.isna(val):
            return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    except Exception:
        pass
    if isinstance(val, datetime):
        dt = val.astimezone(timezone.utc) if val.tzinfo else val.replace(tzinfo=timezone.utc)
        return dt.strftime("%Y-%m-%d %H:%M:%S UTC")
    s = str(val)
    if s.endswith("+00:00"):
        return s[:-6] + " UTC"
    return s


def ensure_db_schema(conn) -> None:
    """Idempotently ensure all tables & columns exist in PostgreSQL."""
    ddl_statements = [
        """CREATE TABLE IF NOT EXISTS assets (
            asset_id VARCHAR(50) PRIMARY KEY,
            asset_name VARCHAR(150),
            asset_type VARCHAR(100),
            technology VARCHAR(50),
            continent VARCHAR(100),
            country VARCHAR(100),
            city VARCHAR(100),
            region VARCHAR(50),
            latitude NUMERIC(10, 6),
            longitude NUMERIC(10, 6),
            local_timezone VARCHAR(50) DEFAULT 'UTC',
            connected_user_capacity INT DEFAULT 5000,
            criticality_level VARCHAR(50) DEFAULT 'Medium',
            criticality_weight NUMERIC(5, 2) DEFAULT 1.0,
            has_telemetry BOOLEAN DEFAULT TRUE,
            is_provisioned BOOLEAN DEFAULT FALSE,
            signal_strength_dbm NUMERIC(8, 2),
            latency_ms NUMERIC(8, 2),
            packet_loss_pct NUMERIC(6, 2),
            throughput_mbps NUMERIC(10, 2),
            connected_users INT,
            traffic_load_pct NUMERIC(6, 2),
            call_drop_rate_pct NUMERIC(6, 2),
            resource_utilization_pct NUMERIC(6, 2),
            timestamp TIMESTAMPTZ DEFAULT NOW(),
            created_at TIMESTAMPTZ DEFAULT NOW()
        );""",
        """ALTER TABLE assets
            ADD COLUMN IF NOT EXISTS asset_name VARCHAR(150),
            ADD COLUMN IF NOT EXISTS technology VARCHAR(50),
            ADD COLUMN IF NOT EXISTS local_timezone VARCHAR(50) DEFAULT 'UTC',
            ADD COLUMN IF NOT EXISTS connected_user_capacity INT DEFAULT 5000,
            ADD COLUMN IF NOT EXISTS criticality_level VARCHAR(50) DEFAULT 'Medium',
            ADD COLUMN IF NOT EXISTS criticality_weight NUMERIC(5, 2) DEFAULT 1.0,
            ADD COLUMN IF NOT EXISTS has_telemetry BOOLEAN DEFAULT TRUE,
            ADD COLUMN IF NOT EXISTS is_provisioned BOOLEAN DEFAULT FALSE;""",
        """CREATE TABLE IF NOT EXISTS operator_intelligence (
            id SERIAL PRIMARY KEY,
            asset_id VARCHAR(50) NOT NULL REFERENCES assets(asset_id) ON DELETE CASCADE,
            timestamp TIMESTAMPTZ DEFAULT NOW(),
            predicted_probability NUMERIC(6, 4),
            risk_level VARCHAR(50),
            confidence_level VARCHAR(50),
            surveillance_mode_flag BOOLEAN DEFAULT FALSE,
            balanced_mode_flag BOOLEAN DEFAULT FALSE,
            dispatch_mode_flag BOOLEAN DEFAULT FALSE,
            likely_issue_category VARCHAR(100),
            recommended_action_category VARCHAR(100),
            recommended_action TEXT,
            recommended_urgency VARCHAR(50),
            operational_severity_score NUMERIC(6, 4),
            priority_score NUMERIC(8, 4),
            demonstration_status VARCHAR(100),
            explanation_text TEXT,
            investigation_checklist TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );""",
        """ALTER TABLE operator_intelligence
            ADD COLUMN IF NOT EXISTS asset_type VARCHAR(100),
            ADD COLUMN IF NOT EXISTS technology VARCHAR(50),
            ADD COLUMN IF NOT EXISTS continent VARCHAR(100),
            ADD COLUMN IF NOT EXISTS region VARCHAR(50),
            ADD COLUMN IF NOT EXISTS city VARCHAR(100),
            ADD COLUMN IF NOT EXISTS country VARCHAR(100),
            ADD COLUMN IF NOT EXISTS is_network_gateway INT DEFAULT 0,
            ADD COLUMN IF NOT EXISTS is_local_peak_hour INT DEFAULT 0,
            ADD COLUMN IF NOT EXISTS signal_strength_dbm NUMERIC(8, 2),
            ADD COLUMN IF NOT EXISTS latency_ms NUMERIC(8, 2),
            ADD COLUMN IF NOT EXISTS packet_loss_pct NUMERIC(6, 2),
            ADD COLUMN IF NOT EXISTS throughput_mbps NUMERIC(10, 2),
            ADD COLUMN IF NOT EXISTS connected_users INT,
            ADD COLUMN IF NOT EXISTS traffic_load_pct NUMERIC(6, 2),
            ADD COLUMN IF NOT EXISTS call_drop_rate_pct NUMERIC(6, 2),
            ADD COLUMN IF NOT EXISTS resource_utilization_pct NUMERIC(6, 2),
            ADD COLUMN IF NOT EXISTS latency_ms_delta_1 NUMERIC(8, 2) DEFAULT 0,
            ADD COLUMN IF NOT EXISTS packet_loss_pct_delta_1 NUMERIC(6, 2) DEFAULT 0,
            ADD COLUMN IF NOT EXISTS throughput_mbps_delta_1 NUMERIC(10, 2) DEFAULT 0,
            ADD COLUMN IF NOT EXISTS resource_utilization_pct_delta_1 NUMERIC(6, 2) DEFAULT 0,
            ADD COLUMN IF NOT EXISTS latency_ms_delta_24h NUMERIC(8, 2) DEFAULT 0,
            ADD COLUMN IF NOT EXISTS packet_loss_pct_delta_24h NUMERIC(6, 2) DEFAULT 0,
            ADD COLUMN IF NOT EXISTS throughput_mbps_delta_24h NUMERIC(10, 2) DEFAULT 0,
            ADD COLUMN IF NOT EXISTS resource_utilization_pct_delta_24h NUMERIC(6, 2) DEFAULT 0;""",
        """CREATE TABLE IF NOT EXISTS sample_asset_histories (
            id SERIAL PRIMARY KEY,
            asset_id VARCHAR(50) NOT NULL,
            timestamp TIMESTAMPTZ,
            latency_ms NUMERIC(8, 2),
            packet_loss_pct NUMERIC(6, 2),
            throughput_mbps NUMERIC(10, 2),
            connected_users INT,
            resource_utilization_pct NUMERIC(6, 2),
            operating_scenario VARCHAR(100),
            scenario_description TEXT,
            incident_id VARCHAR(100),
            incident_cause VARCHAR(100),
            incident_severity VARCHAR(50),
            incident_active BOOLEAN,
            gt_incident_next_6h BOOLEAN,
            gt_degradation_next_6h BOOLEAN,
            priority_score NUMERIC(8, 4),
            created_at TIMESTAMPTZ DEFAULT NOW()
        );""",
        """ALTER TABLE sample_asset_histories
            ADD COLUMN IF NOT EXISTS signal_strength_dbm NUMERIC(8, 2),
            ADD COLUMN IF NOT EXISTS traffic_load_pct NUMERIC(6, 2),
            ADD COLUMN IF NOT EXISTS call_drop_rate_pct NUMERIC(6, 2),
            ADD COLUMN IF NOT EXISTS reading_index INT,
            ADD COLUMN IF NOT EXISTS latency_ms_delta_24h NUMERIC(8, 2),
            ADD COLUMN IF NOT EXISTS predicted_probability NUMERIC(6, 4),
            ADD COLUMN IF NOT EXISTS is_flagged BOOLEAN DEFAULT FALSE;""",
        """CREATE TABLE IF NOT EXISTS action_tickets (
            ticket_id VARCHAR(100) PRIMARY KEY,
            asset_id VARCHAR(50) NOT NULL,
            action_type VARCHAR(100) NOT NULL,
            urgency VARCHAR(50),
            probability NUMERIC(6, 4),
            note TEXT,
            status VARCHAR(50) DEFAULT 'open',
            created_at TIMESTAMPTZ DEFAULT NOW()
        );""",
        """CREATE TABLE IF NOT EXISTS batch_uploads (
            upload_id VARCHAR(100) PRIMARY KEY,
            filename VARCHAR(255) NOT NULL,
            total_assets INT NOT NULL,
            critical_count INT DEFAULT 0,
            high_count INT DEFAULT 0,
            medium_count INT DEFAULT 0,
            healthy_count INT DEFAULT 0,
            avg_probability NUMERIC(6, 4),
            avg_latency_ms NUMERIC(8, 2),
            avg_packet_loss_pct NUMERIC(6, 2),
            summary_json JSONB,
            results_json JSONB,
            uploaded_at TIMESTAMPTZ DEFAULT NOW()
        );""",
        """ALTER TABLE batch_uploads
            ADD COLUMN IF NOT EXISTS summary_json JSONB,
            ADD COLUMN IF NOT EXISTS results_json JSONB;""",
    ]
    cur = conn.cursor()
    for stmt in ddl_statements:
        cur.execute(stmt)
    conn.commit()
    cur.close()


def ingest_batch_assets_into_fleet(
    processed: List[Dict[str, Any]],
    upload_id: str,
    conn=None,
) -> None:
    """
    Merge evaluated batch telemetry assets into the live fleet (`df_intel`,
    `df_assets_all`, `ASSET_GEO_LOOKUP`) and persist them to PostgreSQL
    (`assets` and `operator_intelligence`) so Overview, Work Queue, Map, and
    Asset Registry all reflect them permanently across restarts.
    """
    global df_intel, df_assets_all, ASSET_GEO_LOOKUP
    if not processed:
        return

    now_utc = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    demo_tag = f"Batch_Ingested:{upload_id}"
    batch_ids = [str(item["asset_id"]) for item in processed]

    new_intel_rows = []
    new_asset_rows = []
    for item in processed:
        aid = str(item["asset_id"])
        prob = float(item["predicted_probability"])
        atype = item["asset_type"]
        is_gw = 1 if atype == "Network Gateway" else 0
        d_lat_1 = float(item.get("latency_delta_1", 0.0) or 0.0)
        d_loss_1 = float(item.get("packet_loss_delta_1", 0.0) or 0.0)
        d_tp_1 = float(item.get("throughput_delta_1", 0.0) or 0.0)
        d_util_1 = float(item.get("resource_util_delta_1", 0.0) or 0.0)
        d_lat_24 = float(item.get("latency_delta_24h", 0.0) or 0.0)
        d_loss_24 = float(item.get("packet_loss_delta_24h", 0.0) or 0.0)
        d_tp_24 = float(item.get("throughput_delta_24h", 0.0) or 0.0)
        d_util_24 = float(item.get("resource_util_delta_24h", 0.0) or 0.0)

        explanation = item.get("explanation_text") or (
            f"What happened: Latency is {item['latency_ms']} ms, packet loss is {item['packet_loss_pct']}%, "
            f"and resource utilization is {item['resource_utilization_pct']}%. "
            f"What changed: 6h latency delta is {d_lat_1:+.1f} ms and 24h baseline delta is {d_lat_24:+.1f} ms. "
            f"Why may it have happened: Telemetry matches {item['likely_issue_category'].replace('_', ' ')}. "
            f"Model risk: Predicted degradation probability is {round(prob * 100, 1)}%."
        )
        checklist_str = "\n".join(item.get("checklist", [])) if isinstance(item.get("checklist"), list) else str(item.get("checklist", ""))
        action_cat = (
            "RF_Optimization" if "Radio" in item["likely_issue_category"]
            else "Transport_Investigation" if "Backhaul" in item["likely_issue_category"] or "Packet" in item["likely_issue_category"]
            else "Hardware_Maintenance" if "Hardware" in item["likely_issue_category"]
            else "Capacity_Investigation" if "Congestion" in item["likely_issue_category"]
            else "Routine_Surveillance"
        )

        new_intel_rows.append({
            "Asset_ID": aid,
            "Timestamp": item.get("timestamp") or now_utc,
            "Asset_Type": atype,
            "Technology": item["technology"],
            "Continent": item.get("continent", "Global"),
            "Region": item.get("region", item["city"]),
            "City": item["city"],
            "Country": item["country"],
            "Is_Network_Gateway": is_gw,
            "Is_Local_Peak_Hour": 0,
            "Signal_Strength_dBm": item["signal_strength_dbm"],
            "Latency_ms": item["latency_ms"],
            "Packet_Loss_pct": item["packet_loss_pct"],
            "Throughput_Mbps": item["throughput_mbps"],
            "Connected_Users": item["connected_users"],
            "Traffic_Load_pct": item["traffic_load_pct"],
            "Call_Drop_Rate_pct": item["call_drop_rate_pct"],
            "Resource_Utilization_pct": item["resource_utilization_pct"],
            "Latency_ms_delta_1": d_lat_1,
            "Packet_Loss_pct_delta_1": d_loss_1,
            "Throughput_Mbps_delta_1": d_tp_1,
            "Resource_Utilization_pct_delta_1": d_util_1,
            "Latency_ms_delta_24h": d_lat_24,
            "Packet_Loss_pct_delta_24h": d_loss_24,
            "Throughput_Mbps_delta_24h": d_tp_24,
            "Resource_Utilization_pct_delta_24h": d_util_24,
            "Predicted_Probability": prob,
            "Risk_Level": item["risk_level"],
            "Confidence_Level": "High" if prob >= 0.65 or prob <= 0.15 else "Medium",
            "Surveillance_Mode_Flag": 1 if prob >= 0.35 else 0,
            "Balanced_Mode_Flag": 1 if prob >= 0.50 else 0,
            "Dispatch_Mode_Flag": 1 if prob >= 0.55 else 0,
            "Likely_Issue_Category": item["likely_issue_category"],
            "Recommended_Action_Category": action_cat,
            "Recommended_Action": item["recommended_action"],
            "Recommended_Urgency": item["urgency"],
            "Operational_Severity_Score": item.get("operational_severity_score", 0.0),
            "Priority_Score": item["priority_score"],
            "Demonstration_Status": demo_tag,
            "Explanation_Text": explanation,
            "Investigation_Checklist": checklist_str,
        })

        new_asset_rows.append({
            "Asset_ID": aid,
            "Asset_Name": f"{item['city']} {atype}",
            "Asset_Type": atype,
            "Technology": item["technology"],
            "Continent": item.get("continent", "Global"),
            "Country": item["country"],
            "City": item["city"],
            "Region": item.get("region", item["city"]),
            "Latitude": item["latitude"],
            "Longitude": item["longitude"],
            "Signal_Strength_dBm": item["signal_strength_dbm"],
            "Latency_ms": item["latency_ms"],
            "Packet_Loss_pct": item["packet_loss_pct"],
            "Throughput_Mbps": item["throughput_mbps"],
            "Connected_Users": item["connected_users"],
            "Traffic_Load_pct": item["traffic_load_pct"],
            "Call_Drop_Rate_pct": item["call_drop_rate_pct"],
            "Resource_Utilization_pct": item["resource_utilization_pct"],
            "Timestamp": item.get("timestamp") or now_utc,
        })

        ASSET_GEO_LOOKUP[aid] = {
            "latitude": float(item["latitude"]),
            "longitude": float(item["longitude"]),
            "city": item["city"],
            "country": item["country"],
            "continent": item.get("continent", "Global"),
            "region": item.get("region", item["city"]),
        }

    df_new_intel = pd.DataFrame(new_intel_rows)
    df_new_assets = pd.DataFrame(new_asset_rows)

    if not df_intel.empty:
        df_intel = df_intel[~df_intel["Asset_ID"].astype(str).isin(batch_ids)]
        df_intel = pd.concat([df_new_intel, df_intel], ignore_index=True)
    else:
        df_intel = df_new_intel
    df_intel = df_intel.sort_values(by="Predicted_Probability", ascending=False).reset_index(drop=True)

    if not df_assets_all.empty:
        df_assets_all = df_assets_all[~df_assets_all["Asset_ID"].astype(str).isin(batch_ids)]
        df_assets_all = pd.concat([df_new_assets, df_assets_all], ignore_index=True)
    else:
        df_assets_all = df_new_assets

    own_conn = False
    if conn is None:
        conn = get_db_connection(timeout=5)
        own_conn = True

    if conn is not None:
        try:
            from psycopg2.extras import execute_batch
            cur = conn.cursor()

            asset_sql = """
            INSERT INTO assets (
                asset_id, asset_name, asset_type, technology, continent, country, city, region,
                latitude, longitude, has_telemetry, is_provisioned, signal_strength_dbm, latency_ms,
                packet_loss_pct, throughput_mbps, connected_users,
                traffic_load_pct, call_drop_rate_pct, resource_utilization_pct, timestamp
            ) VALUES (
                %(Asset_ID)s, %(Asset_Name)s, %(Asset_Type)s, %(Technology)s, %(Continent)s, %(Country)s, %(City)s, %(Region)s,
                %(Latitude)s, %(Longitude)s, TRUE, FALSE, %(Signal_Strength_dBm)s, %(Latency_ms)s,
                %(Packet_Loss_pct)s, %(Throughput_Mbps)s, %(Connected_Users)s,
                %(Traffic_Load_pct)s, %(Call_Drop_Rate_pct)s, %(Resource_Utilization_pct)s, %(Timestamp)s
            ) ON CONFLICT (asset_id) DO UPDATE SET
                asset_name = EXCLUDED.asset_name,
                asset_type = EXCLUDED.asset_type,
                technology = EXCLUDED.technology,
                continent = EXCLUDED.continent,
                country = EXCLUDED.country,
                city = EXCLUDED.city,
                region = EXCLUDED.region,
                latitude = EXCLUDED.latitude,
                longitude = EXCLUDED.longitude,
                has_telemetry = TRUE,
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
            execute_batch(cur, asset_sql, df_new_assets.where(pd.notnull(df_new_assets), None).to_dict(orient="records"), page_size=500)

            cur.execute("DELETE FROM operator_intelligence WHERE asset_id = ANY(%s);", (batch_ids,))
            df_intel_db = df_new_intel.copy()
            for fc in ("Surveillance_Mode_Flag", "Balanced_Mode_Flag", "Dispatch_Mode_Flag"):
                df_intel_db[fc] = df_intel_db[fc].astype(bool)

            intel_sql = """
            INSERT INTO operator_intelligence (
                asset_id, timestamp, asset_type, technology, continent, region, city, country,
                is_network_gateway, is_local_peak_hour,
                signal_strength_dbm, latency_ms, packet_loss_pct, throughput_mbps,
                connected_users, traffic_load_pct, call_drop_rate_pct, resource_utilization_pct,
                latency_ms_delta_1, packet_loss_pct_delta_1, throughput_mbps_delta_1, resource_utilization_pct_delta_1,
                latency_ms_delta_24h, packet_loss_pct_delta_24h, throughput_mbps_delta_24h, resource_utilization_pct_delta_24h,
                predicted_probability, risk_level, confidence_level,
                surveillance_mode_flag, balanced_mode_flag, dispatch_mode_flag,
                likely_issue_category, recommended_action_category, recommended_action,
                recommended_urgency, operational_severity_score, priority_score,
                demonstration_status, explanation_text, investigation_checklist
            ) VALUES (
                %(Asset_ID)s, %(Timestamp)s, %(Asset_Type)s, %(Technology)s, %(Continent)s, %(Region)s, %(City)s, %(Country)s,
                %(Is_Network_Gateway)s, %(Is_Local_Peak_Hour)s,
                %(Signal_Strength_dBm)s, %(Latency_ms)s, %(Packet_Loss_pct)s, %(Throughput_Mbps)s,
                %(Connected_Users)s, %(Traffic_Load_pct)s, %(Call_Drop_Rate_pct)s, %(Resource_Utilization_pct)s,
                %(Latency_ms_delta_1)s, %(Packet_Loss_pct_delta_1)s, %(Throughput_Mbps_delta_1)s, %(Resource_Utilization_pct_delta_1)s,
                %(Latency_ms_delta_24h)s, %(Packet_Loss_pct_delta_24h)s, %(Throughput_Mbps_delta_24h)s, %(Resource_Utilization_pct_delta_24h)s,
                %(Predicted_Probability)s, %(Risk_Level)s, %(Confidence_Level)s,
                %(Surveillance_Mode_Flag)s, %(Balanced_Mode_Flag)s, %(Dispatch_Mode_Flag)s,
                %(Likely_Issue_Category)s, %(Recommended_Action_Category)s, %(Recommended_Action)s,
                %(Recommended_Urgency)s, %(Operational_Severity_Score)s, %(Priority_Score)s,
                %(Demonstration_Status)s, %(Explanation_Text)s, %(Investigation_Checklist)s
            );
            """
            execute_batch(cur, intel_sql, df_intel_db.where(pd.notnull(df_intel_db), None).to_dict(orient="records"), page_size=500)
            conn.commit()
            cur.close()
        except Exception as e:
            print(f"[BATCH-FLEET-SYNC] DB sync note: {e}")
        finally:
            if own_conn:
                try:
                    conn.close()
                except Exception:
                    pass


def remove_batch_assets_from_fleet(upload_id: str, conn=None) -> None:
    """Remove assets belonging to a deleted batch upload from live fleet and PostgreSQL."""
    global df_intel, df_assets_all, ASSET_GEO_LOOKUP
    demo_tag = f"Batch_Ingested:{upload_id}"
    removed_ids: List[str] = []

    if not df_intel.empty and "Demonstration_Status" in df_intel.columns:
        mask = df_intel["Demonstration_Status"].astype(str) == demo_tag
        removed_ids.extend(df_intel.loc[mask, "Asset_ID"].astype(str).tolist())
        df_intel = df_intel[~mask].reset_index(drop=True)

    own_conn = False
    if conn is None:
        conn = get_db_connection(timeout=4)
        own_conn = True

    if conn is not None:
        try:
            cur = conn.cursor()
            cur.execute("SELECT results_json FROM batch_uploads WHERE upload_id = %s;", (upload_id,))
            row = cur.fetchone()
            if row and row[0]:
                res_list = row[0] if isinstance(row[0], list) else json.loads(row[0])
                for item in res_list:
                    aid = str(item.get("asset_id", ""))
                    if aid and not aid.startswith("NEX-") and aid not in removed_ids:
                        removed_ids.append(aid)

            cur.execute("DELETE FROM operator_intelligence WHERE demonstration_status = %s;", (demo_tag,))
            if removed_ids:
                cur.execute(
                    "DELETE FROM assets WHERE asset_id = ANY(%s) AND is_provisioned = FALSE;",
                    (removed_ids,),
                )
            conn.commit()
            cur.close()
        except Exception as e:
            print(f"[BATCH-FLEET-REMOVE] DB cleanup note: {e}")
        finally:
            if own_conn:
                try:
                    conn.close()
                except Exception:
                    pass

    if removed_ids:
        if not df_intel.empty:
            df_intel = df_intel[~df_intel["Asset_ID"].astype(str).isin(removed_ids)].reset_index(drop=True)
        if not df_assets_all.empty:
            df_assets_all = df_assets_all[~df_assets_all["Asset_ID"].astype(str).isin(removed_ids)].reset_index(drop=True)
        for aid in removed_ids:
            ASSET_GEO_LOOKUP.pop(aid, None)


def sync_and_seed_database():
    """Connect to Supabase/PostgreSQL, seed empty tables, and load persistent state."""
    global df_intel, df_assets_all, df_history, ASSET_GEO_LOOKUP, PROVISIONED_ASSETS, ACTION_TICKETS, SAVED_BATCH_UPLOADS
    if not RAW_DATABASE_URL:
        return

    _conn = get_db_connection(timeout=5)
    if _conn is None:
        print(f"[STARTUP] PostgreSQL connection note: {DB_CONNECTION_ERROR}. Continuing with local CSV files.")
        return

    try:
        print(f"[STARTUP] Connected to cloud PostgreSQL ({DB_CONNECTION_HOST}).")
        ensure_db_schema(_conn)
        from psycopg2.extras import execute_batch

        _col_map = {c.lower(): c for c in [
            'Asset_ID', 'Asset_Name', 'Timestamp', 'Asset_Type', 'Technology', 'Continent', 'Country', 'City', 'Region',
            'Latitude', 'Longitude', 'Local_Timezone', 'Connected_User_Capacity', 'Criticality_Level', 'Criticality_Weight',
            'Has_Telemetry', 'Is_Provisioned', 'Is_Network_Gateway', 'Is_Local_Peak_Hour',
            'Signal_Strength_dBm', 'Latency_ms', 'Packet_Loss_pct', 'Throughput_Mbps',
            'Connected_Users', 'Traffic_Load_pct', 'Call_Drop_Rate_pct', 'Resource_Utilization_pct',
            'Latency_ms_delta_1', 'Packet_Loss_pct_delta_1', 'Throughput_Mbps_delta_1', 'Resource_Utilization_pct_delta_1',
            'Latency_ms_delta_24h', 'Packet_Loss_pct_delta_24h', 'Throughput_Mbps_delta_24h', 'Resource_Utilization_pct_delta_24h',
            'Predicted_Probability', 'Risk_Level', 'Confidence_Level', 'Surveillance_Mode_Flag',
            'Balanced_Mode_Flag', 'Dispatch_Mode_Flag', 'Likely_Issue_Category', 'Recommended_Action_Category',
            'Recommended_Action', 'Recommended_Urgency', 'Operational_Severity_Score', 'Priority_Score',
            'Demonstration_Status', 'Explanation_Text', 'Investigation_Checklist',
            'Operating_Scenario', 'Scenario_Description', 'Incident_ID', 'Incident_Cause', 'Incident_Severity',
            'Incident_Active', 'GT_Incident_Next_6h', 'GT_Degradation_Next_6h',
            'Reading_Index', 'Is_Flagged'
        ]}

        _cur = _conn.cursor()

        # 1. Seed `assets` if empty (deduplicated to 500 unique assets)
        _cur.execute("SELECT COUNT(*) FROM assets;")
        assets_count = _cur.fetchone()[0]
        if assets_count == 0 and not df_assets_all.empty:
            print(f"[STARTUP] Seeding unique master assets to PostgreSQL...")
            tech_map = {}
            if not df_intel.empty and "Asset_ID" in df_intel.columns and "Technology" in df_intel.columns:
                tech_map = df_intel.drop_duplicates("Asset_ID").set_index("Asset_ID")["Technology"].to_dict()

            df_assets_seed = df_assets_all.drop_duplicates(subset=["Asset_ID"], keep="last").copy()
            df_assets_seed["Technology"] = df_assets_seed["Asset_ID"].map(tech_map).fillna("5G NR")
            df_assets_seed["Asset_Name"] = df_assets_seed.apply(
                lambda r: f"{r.get('City', 'NOC')} {r.get('Asset_Type', 'Asset')}", axis=1
            )
            df_assets_seed = df_assets_seed.where(pd.notnull(df_assets_seed), None)
            _asset_sql = """
            INSERT INTO assets (
                asset_id, asset_name, asset_type, technology, continent, country, city, region,
                latitude, longitude, has_telemetry, is_provisioned, signal_strength_dbm, latency_ms,
                packet_loss_pct, throughput_mbps, connected_users,
                traffic_load_pct, call_drop_rate_pct, resource_utilization_pct, timestamp
            ) VALUES (
                %(Asset_ID)s, %(Asset_Name)s, %(Asset_Type)s, %(Technology)s, %(Continent)s, %(Country)s, %(City)s, %(Region)s,
                %(Latitude)s, %(Longitude)s, TRUE, FALSE, %(Signal_Strength_dBm)s, %(Latency_ms)s,
                %(Packet_Loss_pct)s, %(Throughput_Mbps)s, %(Connected_Users)s,
                %(Traffic_Load_pct)s, %(Call_Drop_Rate_pct)s, %(Resource_Utilization_pct)s, %(Timestamp)s
            ) ON CONFLICT (asset_id) DO NOTHING;
            """
            _recs = df_assets_seed.to_dict(orient="records")
            execute_batch(_cur, _asset_sql, _recs, page_size=500)
            _conn.commit()
            print(f"[STARTUP] Seeded {len(_recs)} unique master assets to PostgreSQL.")

        # 2. Seed `operator_intelligence` if empty (or repair if incomplete legacy rows)
        _cur.execute("SELECT COUNT(*) FROM operator_intelligence;")
        intel_count = _cur.fetchone()[0]
        if intel_count == 0 and not df_intel.empty:
            print(f"[STARTUP] Seeding {len(df_intel)} intelligence records to PostgreSQL...")
            df_intel_seed = df_intel.copy()
            df_intel_seed["City"] = df_intel_seed["Asset_ID"].map(
                lambda aid: ASSET_GEO_LOOKUP.get(str(aid), {}).get("city", "NOC Node")
            )
            df_intel_seed["Country"] = df_intel_seed["Asset_ID"].map(
                lambda aid: ASSET_GEO_LOOKUP.get(str(aid), {}).get("country", "Network")
            )
            for flag_col in ["Surveillance_Mode_Flag", "Balanced_Mode_Flag", "Dispatch_Mode_Flag"]:
                if flag_col in df_intel_seed.columns:
                    df_intel_seed[flag_col] = df_intel_seed[flag_col].astype(bool)
            df_intel_seed = df_intel_seed.where(pd.notnull(df_intel_seed), None)
            _intel_sql = """
            INSERT INTO operator_intelligence (
                asset_id, timestamp, asset_type, technology, continent, region, city, country,
                is_network_gateway, is_local_peak_hour,
                signal_strength_dbm, latency_ms, packet_loss_pct, throughput_mbps,
                connected_users, traffic_load_pct, call_drop_rate_pct, resource_utilization_pct,
                latency_ms_delta_1, packet_loss_pct_delta_1, throughput_mbps_delta_1, resource_utilization_pct_delta_1,
                latency_ms_delta_24h, packet_loss_pct_delta_24h, throughput_mbps_delta_24h, resource_utilization_pct_delta_24h,
                predicted_probability, risk_level, confidence_level,
                surveillance_mode_flag, balanced_mode_flag, dispatch_mode_flag,
                likely_issue_category, recommended_action_category, recommended_action,
                recommended_urgency, operational_severity_score, priority_score,
                demonstration_status, explanation_text, investigation_checklist
            ) VALUES (
                %(Asset_ID)s, %(Timestamp)s, %(Asset_Type)s, %(Technology)s, %(Continent)s, %(Region)s, %(City)s, %(Country)s,
                %(Is_Network_Gateway)s, %(Is_Local_Peak_Hour)s,
                %(Signal_Strength_dBm)s, %(Latency_ms)s, %(Packet_Loss_pct)s, %(Throughput_Mbps)s,
                %(Connected_Users)s, %(Traffic_Load_pct)s, %(Call_Drop_Rate_pct)s, %(Resource_Utilization_pct)s,
                %(Latency_ms_delta_1)s, %(Packet_Loss_pct_delta_1)s, %(Throughput_Mbps_delta_1)s, %(Resource_Utilization_pct_delta_1)s,
                %(Latency_ms_delta_24h)s, %(Packet_Loss_pct_delta_24h)s, %(Throughput_Mbps_delta_24h)s, %(Resource_Utilization_pct_delta_24h)s,
                %(Predicted_Probability)s, %(Risk_Level)s, %(Confidence_Level)s,
                %(Surveillance_Mode_Flag)s, %(Balanced_Mode_Flag)s, %(Dispatch_Mode_Flag)s,
                %(Likely_Issue_Category)s, %(Recommended_Action_Category)s, %(Recommended_Action)s,
                %(Recommended_Urgency)s, %(Operational_Severity_Score)s, %(Priority_Score)s,
                %(Demonstration_Status)s, %(Explanation_Text)s, %(Investigation_Checklist)s
            );
            """
            _irecs = df_intel_seed.to_dict(orient="records")
            execute_batch(_cur, _intel_sql, _irecs, page_size=500)
            _conn.commit()
            print(f"[STARTUP] Seeded {len(_irecs)} intelligence records to PostgreSQL.")

        # 3. Seed `sample_asset_histories` if empty
        _cur.execute("SELECT COUNT(*) FROM sample_asset_histories;")
        hist_count = _cur.fetchone()[0]
        if hist_count == 0 and not df_history.empty:
            print(f"[STARTUP] Seeding {len(df_history)} history rows to PostgreSQL...")
            df_h_seed = df_history.copy()
            for bcol in ["Incident_Active", "GT_Incident_Next_6h", "GT_Degradation_Next_6h"]:
                if bcol in df_h_seed.columns:
                    df_h_seed[bcol] = df_h_seed[bcol].fillna(False).astype(bool)
            for opt_col in ["Signal_Strength_dBm", "Traffic_Load_pct", "Call_Drop_Rate_pct", "Priority_Score"]:
                if opt_col not in df_h_seed.columns:
                    df_h_seed[opt_col] = None
            df_h_seed = df_h_seed.where(pd.notnull(df_h_seed), None)
            _hist_sql = """
            INSERT INTO sample_asset_histories (
                asset_id, timestamp, signal_strength_dbm, latency_ms, packet_loss_pct, throughput_mbps,
                connected_users, traffic_load_pct, call_drop_rate_pct, resource_utilization_pct,
                operating_scenario, scenario_description, incident_id, incident_cause, incident_severity,
                incident_active, gt_incident_next_6h, gt_degradation_next_6h, priority_score
            ) VALUES (
                %(Asset_ID)s, %(Timestamp)s, %(Signal_Strength_dBm)s, %(Latency_ms)s, %(Packet_Loss_pct)s, %(Throughput_Mbps)s,
                %(Connected_Users)s, %(Traffic_Load_pct)s, %(Call_Drop_Rate_pct)s, %(Resource_Utilization_pct)s,
                %(Operating_Scenario)s, %(Scenario_Description)s, %(Incident_ID)s, %(Incident_Cause)s, %(Incident_Severity)s,
                %(Incident_Active)s, %(GT_Incident_Next_6h)s, %(GT_Degradation_Next_6h)s, %(Priority_Score)s
            );
            """
            _hrecs = df_h_seed.to_dict(orient="records")
            execute_batch(_cur, _hist_sql, _hrecs, page_size=500)
            _conn.commit()
            print(f"[STARTUP] Seeded {len(_hrecs)} historical telemetry rows to PostgreSQL.")

        _cur.close()

        # 4. Load assets & provisioned assets from PostgreSQL
        df_db_assets = pd.read_sql("SELECT * FROM assets;", _conn)
        if not df_db_assets.empty:
            df_db_assets_mapped = df_db_assets.rename(columns=lambda c: _col_map.get(c.lower(), c))
            ASSET_GEO_LOOKUP.update(build_geo_lookup_from_df(df_db_assets_mapped))

            # Separate provisioned assets created by operators via UI
            if "Is_Provisioned" in df_db_assets_mapped.columns:
                prov_mask = df_db_assets_mapped["Is_Provisioned"] == True
                df_prov_assets = df_db_assets_mapped[prov_mask]
            else:
                df_prov_assets = pd.DataFrame()
        else:
            df_prov_assets = pd.DataFrame()

        # 5. Load intelligence records from PostgreSQL (cast Decimal/bool/timestamp safely)
        df_db_intel = pd.read_sql(
            "SELECT * FROM operator_intelligence ORDER BY predicted_probability DESC;",
            _conn,
        )
        if not df_db_intel.empty:
            df_db_intel = df_db_intel.rename(columns=lambda c: _col_map.get(c.lower(), c))
            # Only swap in DB intelligence if telemetry columns are populated
            if "Asset_Type" in df_db_intel.columns and df_db_intel["Asset_Type"].notna().any():
                num_cols = [
                    "Latitude", "Longitude", "Signal_Strength_dBm", "Latency_ms", "Packet_Loss_pct",
                    "Throughput_Mbps", "Traffic_Load_pct", "Call_Drop_Rate_pct", "Resource_Utilization_pct",
                    "Latency_ms_delta_1", "Packet_Loss_pct_delta_1", "Throughput_Mbps_delta_1", "Resource_Utilization_pct_delta_1",
                    "Latency_ms_delta_24h", "Packet_Loss_pct_delta_24h", "Throughput_Mbps_delta_24h", "Resource_Utilization_pct_delta_24h",
                    "Predicted_Probability", "Operational_Severity_Score", "Priority_Score",
                ]
                for nc in num_cols:
                    if nc in df_db_intel.columns:
                        df_db_intel[nc] = pd.to_numeric(df_db_intel[nc], errors="coerce")
                for ic in ["Connected_Users", "Is_Network_Gateway", "Is_Local_Peak_Hour"]:
                    if ic in df_db_intel.columns:
                        df_db_intel[ic] = pd.to_numeric(df_db_intel[ic], errors="coerce").fillna(0).astype(int)
                for fc in ["Surveillance_Mode_Flag", "Balanced_Mode_Flag", "Dispatch_Mode_Flag"]:
                    if fc in df_db_intel.columns:
                        df_db_intel[fc] = df_db_intel[fc].fillna(False).astype(bool).astype(int)
                if "Timestamp" in df_db_intel.columns:
                    df_db_intel["Timestamp"] = df_db_intel["Timestamp"].apply(_format_ts_str)
                df_db_intel = df_db_intel.drop(columns=[c for c in ("id", "created_at") if c in df_db_intel.columns])

                prov_ids = set(df_prov_assets["Asset_ID"].astype(str)) if not df_prov_assets.empty else set()
                if prov_ids:
                    df_intel = df_db_intel[~df_db_intel["Asset_ID"].astype(str).isin(prov_ids)].copy()
                else:
                    df_intel = df_db_intel
                print(f"[STARTUP] Loaded {len(df_intel)} base intelligence records from PostgreSQL.")

        # Reconstruct provisioned assets from DB so newly added assets persist across restarts
        if not df_prov_assets.empty:
            db_prov_intel_map = {}
            if not df_db_intel.empty:
                for _, r in df_db_intel[df_db_intel["Asset_ID"].astype(str).isin(set(df_prov_assets["Asset_ID"].astype(str)))].iterrows():
                    db_prov_intel_map[str(r["Asset_ID"])] = r.to_dict()

            PROVISIONED_ASSETS = []
            for _, ar in df_prov_assets.iterrows():
                aid = str(ar["Asset_ID"])
                has_tel = bool(ar.get("Has_Telemetry")) if pd.notna(ar.get("Has_Telemetry")) else False
                obs = db_prov_intel_map.get(aid)
                if obs:
                    obs = {k: (None if pd.isna(v) else v) for k, v in obs.items()}
                    prob = float(obs.get("Predicted_Probability") or 0.0)
                    risk = str(obs.get("Risk_Level") or "Low")
                    urgency = str(obs.get("Recommended_Urgency") or "Low")
                    prio = float(obs.get("Priority_Score") or 0.0)
                    tl = float(obs.get("Traffic_Load_pct") or 0.0)
                    ru = float(obs.get("Resource_Utilization_pct") or 0.0)
                    pl = float(obs.get("Packet_Loss_pct") or 0.0)
                    cdr = float(obs.get("Call_Drop_Rate_pct") or 0.0)
                    stress = round((tl + ru + pl + cdr) / 4.0, 1)
                    obs["Network_Stress_Index"] = stress
                    obs["Confidence_Tier"] = obs.get("Confidence_Level", "Medium")
                    status = risk if prob >= 0.70 else ("Watchlist" if prob >= 0.35 else "Nominal")
                else:
                    prob, risk, urgency, prio, stress = None, None, None, None, None
                    status = "No Telemetry Yet"

                PROVISIONED_ASSETS.append({
                    "asset_id": aid,
                    "asset_name": str(ar.get("Asset_Name") or f"{ar.get('City', 'Site')} {ar.get('Asset_Type', 'Asset')}"),
                    "asset_type": str(ar.get("Asset_Type") or "Macro Cell Tower"),
                    "technology": str(ar.get("Technology") or "5G NR"),
                    "continent": str(ar.get("Continent") or "Global"),
                    "region": str(ar.get("Region") or "Global"),
                    "city": str(ar.get("City") or "Site"),
                    "country": str(ar.get("Country") or "Network"),
                    "latitude": float(ar["Latitude"]) if pd.notna(ar.get("Latitude")) else 20.0,
                    "longitude": float(ar["Longitude"]) if pd.notna(ar.get("Longitude")) else 10.0,
                    "local_timezone": str(ar.get("Local_Timezone") or "UTC"),
                    "connected_user_capacity": int(ar["Connected_User_Capacity"]) if pd.notna(ar.get("Connected_User_Capacity")) else 5000,
                    "criticality_level": str(ar.get("Criticality_Level") or "Medium"),
                    "criticality_weight": float(ar["Criticality_Weight"]) if pd.notna(ar.get("Criticality_Weight")) else 1.0,
                    "has_telemetry": has_tel and (obs is not None),
                    "status": status,
                    "predicted_probability": prob,
                    "risk_level": risk,
                    "urgency": urgency,
                    "priority_score": prio,
                    "likely_issue_category": obs.get("Likely_Issue_Category") if obs else None,
                    "recommended_action": obs.get("Recommended_Action") if obs else None,
                    "network_stress_index": stress,
                    "latest_observation": obs,
                })
            print(f"[STARTUP] Restored {len(PROVISIONED_ASSETS)} operator-provisioned assets from PostgreSQL.")

        # 6. Load saved batch uploads metadata from PostgreSQL & ensure uploaded batch assets are synced into live fleet
        try:
            _cur = _conn.cursor()
            _cur.execute("""
                SELECT upload_id, filename, total_assets, critical_count, high_count,
                       medium_count, healthy_count, avg_probability, avg_latency_ms,
                       avg_packet_loss_pct, uploaded_at, results_json
                FROM batch_uploads
                ORDER BY uploaded_at DESC
                LIMIT 50;
            """)
            SAVED_BATCH_UPLOADS = []
            pending_sync_batches = []
            existing_intel_ids = set(df_intel["Asset_ID"].astype(str)) if not df_intel.empty else set()
            for r in _cur.fetchall():
                SAVED_BATCH_UPLOADS.append({
                    "upload_id": r[0],
                    "filename": r[1],
                    "total_assets": int(r[2] or 0),
                    "critical_count": int(r[3] or 0),
                    "high_count": int(r[4] or 0),
                    "medium_count": int(r[5] or 0),
                    "healthy_count": int(r[6] or 0),
                    "avg_probability": float(r[7] or 0.0),
                    "avg_latency_ms": float(r[8] or 0.0),
                    "avg_packet_loss_pct": float(r[9] or 0.0),
                    "uploaded_at": _format_ts_str(r[10]),
                })
                if r[1] != "nexusnet_sample_batch_global.csv" and r[11]:
                    res_items = r[11] if isinstance(r[11], list) else json.loads(r[11])
                    if any(str(it.get("asset_id", "")) not in existing_intel_ids for it in res_items):
                        pending_sync_batches.append((r[0], res_items))
            _cur.close()

            # Sync oldest-to-newest so newer uploads take precedence on duplicate IDs
            for uid_sync, items_sync in reversed(pending_sync_batches):
                ingest_batch_assets_into_fleet(items_sync, uid_sync, conn=_conn)
                print(f"[STARTUP] Synced saved batch upload {uid_sync} ({len(items_sync)} assets) into live fleet & map.")
        except Exception as _be:
            print(f"[STARTUP] Batch uploads restore note: {_be}")

        # 7. Load action tickets from PostgreSQL
        try:
            _cur = _conn.cursor()
            _cur.execute("""
                SELECT ticket_id, asset_id, action_type, urgency, probability, note, status, created_at
                FROM action_tickets
                ORDER BY created_at DESC
                LIMIT 200;
            """)
            ACTION_TICKETS = []
            for r in _cur.fetchall():
                ACTION_TICKETS.append({
                    "ticket_id": r[0],
                    "asset_id": r[1],
                    "action_type": r[2],
                    "urgency": r[3],
                    "probability": float(r[4]) if r[4] is not None else None,
                    "operator_notes": r[5] or "",
                    "status": r[6] or "open",
                    "timestamp": _format_ts_str(r[7]),
                })
            _cur.close()
        except Exception as _ae:
            print(f"[STARTUP] Action tickets restore note: {_ae}")

        _conn.close()
    except Exception as _e:
        print(f"[STARTUP] PostgreSQL sync note: {_e}. Continuing with local CSV files.")
    print(f"[STARTUP] Indexed {len(ASSET_GEO_LOOKUP)} high-precision GPS coordinates from asset registry.")


sync_and_seed_database()

# Load Stage 3 ML model for on-the-fly initial observation evaluation
MODEL_PATH = resolve_path("improved_hist_gradient_boosting_model.joblib", ["models", "outputs/models", "outputs"])
ML_MODEL = None
try:
    import joblib
    if os.path.exists(MODEL_PATH):
        ML_MODEL = joblib.load(MODEL_PATH)
        print(f"[STARTUP] Loaded Stage 3 ML model from {MODEL_PATH}")
    else:
        print(f"[STARTUP] Model file not found at {MODEL_PATH}")
except Exception as e:
    print(f"[STARTUP] Could not load ML model: {e}")

print(f"[STARTUP] Ready with {len(df_intel)} intelligence records, {len(PROVISIONED_ASSETS)} provisioned assets, {len(df_work_queue)} work queue rows.")

# -----------------------------------------------------------------------------
# Helper Functions
# -----------------------------------------------------------------------------
def sanitize_val(val):
    if val is None or val is pd.NaT:
        return None
    try:
        if pd.isna(val):
            return None
    except Exception:
        pass
    if isinstance(val, datetime):
        return _format_ts_str(val)
    if isinstance(val, (np.floating, float)):
        if math.isnan(val) or math.isinf(val):
            return None
        return float(val)
    if isinstance(val, (np.integer, int)):
        return int(val)
    if isinstance(val, (np.bool_, bool)):
        return bool(val)
    try:
        from decimal import Decimal
        if isinstance(val, Decimal):
            return float(val)
    except Exception:
        pass
    return val

def clean_dict(d):
    return {k: sanitize_val(v) for k, v in d.items()}

# Threshold configuration for modes
MODE_THRESHOLDS = {
    "surveillance": 0.35,
    "balanced": 0.50,
    "dispatch": 0.55
}

# -----------------------------------------------------------------------------
# Endpoints
# -----------------------------------------------------------------------------

@app.get("/health")
@app.get("/api/health")
async def health_check():
    db_connected = False
    db_tables: Dict[str, int] = {}
    conn = get_db_connection(timeout=3)
    if conn is not None:
        try:
            db_connected = True
            cur = conn.cursor()
            for tbl in ("assets", "operator_intelligence", "sample_asset_histories", "batch_uploads", "action_tickets"):
                cur.execute(f"SELECT COUNT(*) FROM {tbl};")
                db_tables[tbl] = int(cur.fetchone()[0])
            cur.close()
            conn.close()
        except Exception as e:
            db_connected = False
    return {
        "status": "ok",
        "service": "NEXUSNET FastAPI Backend",
        "records_loaded": len(df_intel),
        "provisioned_assets": len(PROVISIONED_ASSETS),
        "database_connected": db_connected,
        "database_host": DB_CONNECTION_HOST,
        "database_tables": db_tables,
        "database_error": None if db_connected else DB_CONNECTION_ERROR,
    }


# 1. GET /api/network/overview
@app.get("/api/network/overview")
async def get_network_overview(mode: str = Query("balanced", pattern="^(surveillance|balanced|dispatch)$")):
    threshold = MODE_THRESHOLDS.get(mode, 0.50)

    # Filtered by active mode threshold
    flagged_mask = df_intel["Predicted_Probability"] >= threshold
    df_flagged = df_intel[flagged_mask]

    surv_cnt = int((df_intel["Predicted_Probability"] >= 0.35).sum())
    bal_cnt = int((df_intel["Predicted_Probability"] >= 0.50).sum())
    disp_cnt = int((df_intel["Predicted_Probability"] >= 0.55).sum())

    total_assets = len(df_intel["Asset_ID"].unique())
    critical_cnt = int((df_intel["Predicted_Probability"] >= 0.70).sum())
    high_cnt = int(((df_intel["Predicted_Probability"] >= 0.50) & (df_intel["Predicted_Probability"] < 0.70)).sum())
    medium_cnt = int(((df_intel["Predicted_Probability"] >= 0.35) & (df_intel["Predicted_Probability"] < 0.50)).sum())
    healthy_cnt = total_assets - (critical_cnt + high_cnt + medium_cnt)

    # Adjust counts for newly provisioned assets
    for p in PROVISIONED_ASSETS:
        total_assets += 1
        if p.get("has_telemetry") and p.get("predicted_probability") is not None:
            pp = float(p["predicted_probability"])
            if pp >= 0.35: surv_cnt += 1
            if pp >= 0.50: bal_cnt += 1
            if pp >= 0.55: disp_cnt += 1
            if pp >= 0.70: critical_cnt += 1
            elif pp >= 0.50: high_cnt += 1
            elif pp >= 0.35: medium_cnt += 1
            else: healthy_cnt += 1
        else:
            healthy_cnt += 1

    return {
        "total_assets": total_assets,
        "healthy_assets": max(0, healthy_cnt),
        "watchlist_assets": medium_cnt,
        "high_risk_assets": high_cnt,
        "critical_assets": critical_cnt,
        "investigation_required_assets": len(df_flagged),
        "operating_mode_counts": {
            "surveillance": surv_cnt,
            "balanced": bal_cnt,
            "dispatch": disp_cnt
        },
        "health_score_pct": round(max(0, 100 - (len(df_flagged) / total_assets * 100)), 1)
    }


# 2. GET /api/work-queue
@app.get("/api/work-queue")
async def get_work_queue(mode: str = Query("balanced", pattern="^(surveillance|balanced|dispatch)$")):
    threshold = MODE_THRESHOLDS.get(mode, 0.50)

    # Filter intelligence records by mode threshold
    flagged = df_intel[df_intel["Predicted_Probability"] >= threshold].copy()

    flagged_rows = []
    for _, row in flagged.iterrows():
        tl = float(row.get("Traffic_Load_pct", 0.0) or 0.0)
        ru = float(row.get("Resource_Utilization_pct", 0.0) or 0.0)
        pl = float(row.get("Packet_Loss_pct", 0.0) or 0.0)
        cdr = float(row.get("Call_Drop_Rate_pct", 0.0) or 0.0)
        stress_idx = round((tl + ru + pl + cdr) / 4.0, 1)
        aid = str(row["Asset_ID"])
        geo_info = ASSET_GEO_LOOKUP.get(aid, {})
        row_city = row.get("City")
        row_country = row.get("Country")
        city_val = str(row_city) if pd.notna(row_city) and str(row_city) not in ("", "NOC Node") else geo_info.get("city", "NOC Node")
        country_val = str(row_country) if pd.notna(row_country) and str(row_country) not in ("", "Network") else geo_info.get("country", "Network")

        flagged_rows.append({
            "Asset_ID": aid,
            "Timestamp": str(row.get("Timestamp", datetime.now(timezone.utc).isoformat())),
            "Asset_Type": row["Asset_Type"],
            "Region": str(row.get("Region", geo_info.get("region", "Global"))),
            "Continent": str(row.get("Continent", geo_info.get("continent", "Global"))),
            "City": city_val,
            "Country": country_val,
            "Connected_Users": int(row.get("Connected_Users", 0)),
            "Predicted_Probability": float(row["Predicted_Probability"]),
            "Risk_Level": str(row.get("Risk_Level", "Medium")),
            "Likely_Issue_Category": str(row.get("Likely_Issue_Category", "Congestion_Like_Pattern")),
            "Priority_Score": float(row["Priority_Score"]),
            "Recommended_Urgency": str(row.get("Recommended_Urgency", "Medium")),
            "Recommended_Action_Category": str(row.get("Recommended_Action_Category", "Capacity_Investigation")),
            "Recommended_Action": str(row.get("Recommended_Action", "Inspect telemetry and monitor for changes.")),
            "Evidence_Summary": str(row.get("Explanation_Text", "Telemetry drift observed above baseline threshold.")),
            "Investigation_Checklist": str(row.get("Investigation_Checklist", "1. Check link status.\n2. Review interface metrics.")),
            "Ticket_Status": "Open",
            "Network_Stress_Index": stress_idx,
            "Traffic_Load_pct": tl,
            "Resource_Utilization_pct": ru,
            "Packet_Loss_pct": pl,
            "Call_Drop_Rate_pct": cdr
        })

    # Include newly provisioned assets with initial telemetry meeting threshold
    for p in PROVISIONED_ASSETS:
        if p.get("has_telemetry") and p.get("latest_observation"):
            obs = p["latest_observation"]
            prob = float(obs.get("Predicted_Probability", 0.0))
            if prob >= threshold:
                tl = float(obs.get("Traffic_Load_pct", 0.0) or 0.0)
                ru = float(obs.get("Resource_Utilization_pct", 0.0) or 0.0)
                pl = float(obs.get("Packet_Loss_pct", 0.0) or 0.0)
                cdr = float(obs.get("Call_Drop_Rate_pct", 0.0) or 0.0)
                stress_idx = float(obs.get("Network_Stress_Index", round((tl + ru + pl + cdr) / 4.0, 1)))

                flagged_rows.append({
                    "Asset_ID": p["asset_id"],
                    "Timestamp": str(obs.get("Timestamp", datetime.now(timezone.utc).isoformat())),
                    "Asset_Type": p["asset_type"],
                    "Region": str(p.get("region", "Global")),
                    "Continent": str(p.get("continent", "Global")),
                    "City": str(p.get("city", "NOC Node")),
                    "Country": str(p.get("country", "Network")),
                    "Connected_Users": int(obs.get("Connected_Users", 0)),
                    "Predicted_Probability": prob,
                    "Risk_Level": str(obs.get("Risk_Level", "Medium")),
                    "Likely_Issue_Category": str(obs.get("Likely_Issue_Category", "Congestion_Like_Pattern")),
                    "Priority_Score": float(obs.get("Priority_Score", 0.0)),
                    "Recommended_Urgency": str(obs.get("Recommended_Urgency", "Medium")),
                    "Recommended_Action_Category": str(obs.get("Recommended_Action_Category", "Capacity_Investigation")),
                    "Recommended_Action": str(obs.get("Recommended_Action", "Inspect telemetry and monitor for changes.")),
                    "Evidence_Summary": str(obs.get("Explanation_Text", "Initial simulated observation above operating threshold.")),
                    "Investigation_Checklist": str(obs.get("Investigation_Checklist", "1. Check link status.\n2. Review interface metrics.")),
                    "Ticket_Status": "Open",
                    "Network_Stress_Index": stress_idx,
                    "Traffic_Load_pct": tl,
                    "Resource_Utilization_pct": ru,
                    "Packet_Loss_pct": pl,
                    "Call_Drop_Rate_pct": cdr
                })

    # Sort all flagged rows by Priority_Score descending
    flagged_rows.sort(key=lambda r: float(r["Priority_Score"]), reverse=True)

    items = []
    for rank, row in enumerate(flagged_rows, start=1):
        row_copy = dict(row)
        row_copy["Work_Queue_Rank"] = rank
        items.append(row_copy)

    total_count = len(df_intel)
    alert_rate = (len(items) / total_count * 100) if total_count > 0 else 0.0

    return {
        "mode": mode,
        "threshold": threshold,
        "total_flagged": len(items),
        "alert_rate_pct": round(alert_rate, 2),
        "precision_pct": 60.1 if mode == "balanced" else 48.7 if mode == "surveillance" else 62.9,
        "recall_pct": 46.7 if mode == "balanced" else 52.8 if mode == "surveillance" else 43.1,
        "items": items
    }


# 3. GET /api/assets/{asset_id}
@app.get("/api/assets/{asset_id}")
async def get_asset_detail(
    asset_id: str = FastAPIPath(..., description="Asset ID"),
    timestamp: Optional[str] = Query(None, description="Optional observation timestamp")
):
    match = df_intel[df_intel["Asset_ID"] == asset_id]

    if match.empty:
        # Check newly provisioned assets
        for p in PROVISIONED_ASSETS:
            if p["asset_id"] == asset_id:
                return {
                    "asset_id": p["asset_id"],
                    "asset_name": p.get("asset_name"),
                    "asset_type": p["asset_type"],
                    "technology": p["technology"],
                    "continent": p["continent"],
                    "region": p["region"],
                    "city": p.get("city", "NOC Node"),
                    "country": p.get("country", "Network"),
                    "latitude": float(p["latitude"]),
                    "longitude": float(p["longitude"]),
                    "connected_user_capacity": int(p.get("connected_user_capacity", 5000)),
                    "latest_observation": p.get("latest_observation")
                }
        raise HTTPException(status_code=404, detail=f"Asset {asset_id} not found in intelligence database")

    # 1. Match specific timestamp if requested
    selected_row = None
    if timestamp:
        ts_match = match[match["Timestamp"] == timestamp]
        if not ts_match.empty:
            selected_row = ts_match.iloc[0]

    # 2. Otherwise prioritize the highest-risk / alert observation that triggered triage
    if selected_row is None:
        sorted_match = match.sort_values(
            by=["Predicted_Probability", "Priority_Score"],
            ascending=[False, False]
        )
        selected_row = sorted_match.iloc[0]

    row = selected_row
    obs_dict = clean_dict(row.to_dict())

    # Strict governance: remove ground-truth columns from operator output if present
    for gt_col in ["Incident_Active", "GT_Degradation_Next_6h", "GT_Novel_Anomaly", "Demonstration_Status"]:
        obs_dict.pop(gt_col, None)

    geo_info = ASSET_GEO_LOOKUP.get(str(row["Asset_ID"]), {})
    lat = geo_info.get("latitude")
    if lat is None:
        lat = sanitize_val(row.get("Latitude", 20.0 + (hash(asset_id) % 60) - 20))
    lng = geo_info.get("longitude")
    if lng is None:
        lng = sanitize_val(row.get("Longitude", 10.0 + (hash(asset_id + "lng") % 120) - 40))

    return {
        "asset_id": row["Asset_ID"],
        "asset_type": row["Asset_Type"],
        "technology": row["Technology"],
        "continent": geo_info.get("continent") or str(row.get("Continent", "Global")),
        "region": geo_info.get("region") or str(row.get("Region", "Global")),
        "city": geo_info.get("city") or str(row.get("City", "NOC Site")),
        "country": geo_info.get("country") or str(row.get("Country", "Network")),
        "latitude": float(lat) if lat is not None else 20.0,
        "longitude": float(lng) if lng is not None else 10.0,
        "connected_user_capacity": int(row.get("Connected_Users", 5000)),
        "latest_observation": obs_dict
    }


# 4. GET /api/assets/{asset_id}/history
@app.get("/api/assets/{asset_id}/history")
async def get_asset_history(
    asset_id: str = FastAPIPath(..., description="Asset ID"),
    timestamp: Optional[str] = Query(None, description="Optional observation timestamp")
):
    def _num(val, default):
        v = sanitize_val(val)
        return float(v) if v is not None else default

    # If sample_asset_histories.csv / DB has data for this asset
    if not df_history.empty and "Asset_ID" in df_history.columns:
        match = df_history[df_history["Asset_ID"] == asset_id]
        if not match.empty:
            points = []
            for _, r in match.iterrows():
                ri_val = sanitize_val(r.get("Reading_Index"))
                cu_val = sanitize_val(r.get("Connected_Users"))
                points.append({
                    "timestamp": _format_ts_str(r.get("Timestamp")),
                    "reading_index": int(ri_val) if ri_val is not None else (len(points) + 1),
                    "signal_strength_dbm": sanitize_val(r.get("Signal_Strength_dBm")),
                    "latency_ms": _num(r.get("Latency_ms"), 40.0),
                    "packet_loss_pct": _num(r.get("Packet_Loss_pct"), 0.5),
                    "throughput_mbps": _num(r.get("Throughput_Mbps"), 500.0),
                    "connected_users": int(cu_val) if cu_val is not None else 2000,
                    "traffic_load_pct": _num(r.get("Traffic_Load_pct"), 50.0),
                    "call_drop_rate_pct": _num(r.get("Call_Drop_Rate_pct"), 0.5),
                    "resource_utilization_pct": _num(r.get("Resource_Utilization_pct"), 50.0),
                    "latency_delta_24h": sanitize_val(r.get("Latency_ms_delta_24h")),
                    "predicted_probability": sanitize_val(r.get("Predicted_Probability")),
                    "is_flagged": bool(sanitize_val(r.get("Is_Flagged")) or False)
                })
            return {"asset_id": asset_id, "readings_count": len(points), "history": points}

    # Generate a 28-reading telemetry sequence anchored on the target observation (including provisioned assets)
    base_match = df_intel[df_intel["Asset_ID"] == asset_id]
    latest = None
    if not base_match.empty:
        if timestamp:
            ts_m = base_match[base_match["Timestamp"] == timestamp]
            latest = ts_m.iloc[0] if not ts_m.empty else base_match.sort_values(by=["Predicted_Probability", "Priority_Score"], ascending=[False, False]).iloc[0]
        else:
            latest = base_match.sort_values(by=["Predicted_Probability", "Priority_Score"], ascending=[False, False]).iloc[0]
    else:
        for p in PROVISIONED_ASSETS:
            if p["asset_id"] == asset_id and p.get("latest_observation"):
                latest = p["latest_observation"]
                break

    base_lat = _num(latest.get("Latency_ms") if latest is not None else None, 45.0)
    base_loss = _num(latest.get("Packet_Loss_pct") if latest is not None else None, 0.8)
    base_tp = _num(latest.get("Throughput_Mbps") if latest is not None else None, 500.0)
    base_util = _num(latest.get("Resource_Utilization_pct") if latest is not None else None, 55.0)
    base_load = _num(latest.get("Traffic_Load_pct") if latest is not None else None, 60.0)
    base_users_raw = sanitize_val(latest.get("Connected_Users") if latest is not None else None)
    base_users = int(base_users_raw) if base_users_raw is not None else 2500
    base_cdr = _num(latest.get("Call_Drop_Rate_pct") if latest is not None else None, 0.4)
    prob = _num(latest.get("Predicted_Probability") if latest is not None else None, 0.25)
    is_gw = (latest.get("Is_Network_Gateway") == 1 or latest.get("Asset_Type") == "Network Gateway") if latest is not None else False

    points = []
    np.random.seed(abs(hash(asset_id)) % (2**31))
    for i in range(1, 29):
        drift = (i / 28.0) * (prob * 1.5)
        points.append({
            "timestamp": f"2026-11-13T{i:02d}:00:00Z",
            "reading_index": i,
            "signal_strength_dbm": None if is_gw else -75.0 - np.random.uniform(0, 10),
            "latency_ms": round(max(10.0, base_lat - (28 - i) * drift * 1.5 + np.random.normal(0, 3)), 1),
            "packet_loss_pct": round(max(0.0, base_loss - (28 - i) * drift * 0.1 + np.random.normal(0, 0.2)), 2),
            "throughput_mbps": round(max(50.0, base_tp + (28 - i) * 5 + np.random.normal(0, 20)), 1),
            "connected_users": max(100, int(base_users + np.random.normal(0, 150))),
            "traffic_load_pct": round(min(100.0, max(10.0, base_load + np.random.normal(0, 4))), 1),
            "call_drop_rate_pct": round(max(0.0, base_cdr + np.random.normal(0, 0.1)), 2),
            "resource_utilization_pct": round(min(100.0, max(10.0, base_util + np.random.normal(0, 4))), 1),
            "predicted_probability": round(min(1.0, max(0.0, prob * (i / 28.0))), 3),
            "is_flagged": bool(i >= 24 and prob >= 0.50)
        })

    return {"asset_id": asset_id, "readings_count": len(points), "history": points}


# 5. GET /api/map/assets
@app.get("/api/map/assets")
async def get_map_assets(mode: str = Query("balanced", pattern="^(surveillance|balanced|dispatch)$")):
    threshold = MODE_THRESHOLDS.get(mode, 0.50)

    # Use unique assets from intelligence dataframe
    unique_assets = df_intel.drop_duplicates(subset=["Asset_ID"]).copy()

    assets_list = []
    for _, row in unique_assets.iterrows():
        prob = float(row["Predicted_Probability"])
        aid = row["Asset_ID"]

        # High-precision coordinates from asset registry
        geo_info = ASSET_GEO_LOOKUP.get(str(aid), {})
        lat = geo_info.get("latitude")
        lng = geo_info.get("longitude")
        if lat is None or lng is None:
            lat = 15.0 + ((hash(aid) % 1000) / 1000.0) * 50.0 - 15.0
            lng = ((hash(aid + "lng") % 1000) / 1000.0) * 320.0 - 160.0

        city = geo_info.get("city") or str(row.get("City", f"{row.get('Region', 'NOC')} Site"))
        country = geo_info.get("country") or str(row.get("Country", "Global"))
        continent = geo_info.get("continent") or str(row.get("Continent", "Global"))
        region = geo_info.get("region") or str(row.get("Region", "Global"))

        assets_list.append({
            "asset_id": aid,
            "asset_type": row["Asset_Type"],
            "technology": row["Technology"],
            "latitude": round(lat, 5),
            "longitude": round(lng, 5),
            "region": region,
            "continent": continent,
            "city": city,
            "country": country,
            "connected_users": int(row.get("Connected_Users", 2000)),
            "predicted_probability": prob,
            "risk_level": str(row.get("Risk_Level", "Low")),
            "urgency": str(row.get("Recommended_Urgency", "Low")),
            "priority_score": float(row.get("Priority_Score", 0.0)),
            "likely_issue": str(row.get("Likely_Issue_Category", "No_Immediate_Issue_Detected")),
            "recommended_action": str(row.get("Recommended_Action", "Monitor for changes.")),
            "is_flagged_in_mode": bool(prob >= threshold),
            "has_telemetry": True
        })

    # Include newly provisioned assets
    for p in PROVISIONED_ASSETS:
        if p.get("has_telemetry") and p.get("latest_observation"):
            obs = p["latest_observation"]
            prob = float(obs.get("Predicted_Probability", 0.0))
            assets_list.append({
                "asset_id": p["asset_id"],
                "asset_type": p["asset_type"],
                "technology": p["technology"],
                "latitude": float(p["latitude"]),
                "longitude": float(p["longitude"]),
                "region": p["region"],
                "continent": p["continent"],
                "city": p.get("city", "Site"),
                "country": p.get("country", "Network"),
                "connected_users": int(obs.get("Connected_Users", p.get("connected_user_capacity", 0))),
                "predicted_probability": prob,
                "risk_level": str(obs.get("Risk_Level", "Low")),
                "urgency": str(obs.get("Recommended_Urgency", "Low")),
                "priority_score": float(obs.get("Priority_Score", 0.0)),
                "likely_issue": str(obs.get("Likely_Issue_Category", "No_Immediate_Issue_Detected")),
                "recommended_action": str(obs.get("Recommended_Action", "Monitor for changes.")),
                "is_flagged_in_mode": bool(prob >= threshold),
                "has_telemetry": True
            })
        else:
            assets_list.append({
                "asset_id": p["asset_id"],
                "asset_type": p["asset_type"],
                "technology": p["technology"],
                "latitude": float(p["latitude"]),
                "longitude": float(p["longitude"]),
                "region": p["region"],
                "continent": p["continent"],
                "city": p.get("city", "Site"),
                "country": p.get("country", "Network"),
                "connected_users": int(p.get("connected_user_capacity", 0)),
                "predicted_probability": 0.0,
                "risk_level": "Low",
                "urgency": "Low",
                "priority_score": 0.0,
                "likely_issue": "No_Immediate_Issue_Detected",
                "recommended_action": "Awaiting first scheduled telemetry stream.",
                "is_flagged_in_mode": False,
                "has_telemetry": False
            })

    flagged_cnt = sum(1 for a in assets_list if a["is_flagged_in_mode"])

    return {
        "mode": mode,
        "total_assets": len(assets_list),
        "flagged_assets": flagged_cnt,
        "assets": assets_list
    }


# 6. GET /api/assets (also aliased to /assets)
@app.get("/api/assets")
@app.get("/assets")
async def get_assets_list(
    search: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    region: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=1, le=1000)
):
    unique_df = df_intel.drop_duplicates(subset=["Asset_ID"]).copy()

    items = []
    # Prepend newly provisioned nodes
    for p in PROVISIONED_ASSETS:
        if p.get("has_telemetry") and p.get("latest_observation"):
            obs = p["latest_observation"]
            prob = float(obs.get("Predicted_Probability", 0.0))
            items.append({
                "asset_id": p["asset_id"],
                "asset_name": p.get("asset_name"),
                "asset_type": p["asset_type"],
                "technology": p["technology"],
                "continent": p["continent"],
                "region": p["region"],
                "city": p.get("city"),
                "country": p.get("country"),
                "latitude": float(p["latitude"]),
                "longitude": float(p["longitude"]),
                "connected_users": int(obs.get("Connected_Users", p.get("connected_user_capacity", 0))),
                "criticality_weight": float(p.get("criticality_weight", 1.0)),
                "has_telemetry": True,
                "status": p.get("status", "Nominal"),
                "latest_probability": prob,
                "risk_level": str(obs.get("Risk_Level", "Low")),
                "urgency": str(obs.get("Recommended_Urgency", "Low")),
                "priority_score": float(obs.get("Priority_Score", 0.0)),
                "network_stress_index": obs.get("Network_Stress_Index"),
                "traffic_load_pct": obs.get("Traffic_Load_pct"),
                "resource_utilization_pct": obs.get("Resource_Utilization_pct"),
                "packet_loss_pct": obs.get("Packet_Loss_pct"),
                "call_drop_rate_pct": obs.get("Call_Drop_Rate_pct")
            })
        else:
            items.append({
                "asset_id": p["asset_id"],
                "asset_name": p.get("asset_name"),
                "asset_type": p["asset_type"],
                "technology": p["technology"],
                "continent": p["continent"],
                "region": p["region"],
                "city": p.get("city"),
                "country": p.get("country"),
                "latitude": float(p["latitude"]),
                "longitude": float(p["longitude"]),
                "connected_users": int(p.get("connected_user_capacity", 0)),
                "criticality_weight": float(p.get("criticality_weight", 1.0)),
                "has_telemetry": False,
                "status": "No Telemetry Yet",
                "latest_probability": None,
                "risk_level": None,
                "urgency": None,
                "priority_score": None,
                "network_stress_index": None
            })

    for _, row in unique_df.iterrows():
        prob = float(row["Predicted_Probability"])
        aid = row["Asset_ID"]
        geo_info = ASSET_GEO_LOOKUP.get(str(aid), {})
        lat = geo_info.get("latitude")
        lng = geo_info.get("longitude")
        if lat is None or lng is None:
            lat = 15.0 + ((hash(aid) % 1000) / 1000.0) * 50.0 - 15.0
            lng = ((hash(aid + "lng") % 1000) / 1000.0) * 320.0 - 160.0

        node_city = geo_info.get("city") or str(row.get("City", f"{row.get('Region', 'Hub')} Site"))
        node_country = geo_info.get("country") or str(row.get("Country", "Network"))
        node_continent = geo_info.get("continent") or str(row.get("Continent", "Global"))
        node_region = geo_info.get("region") or str(row.get("Region", "Global"))

        # Derived Network Stress Index: (Traffic Load % + Resource Utilization % + Packet Loss % + Call Drop Rate %) / 4
        tl = float(row.get("Traffic_Load_pct", 0.0) or 0.0)
        ru = float(row.get("Resource_Utilization_pct", 0.0) or 0.0)
        pl = float(row.get("Packet_Loss_pct", 0.0) or 0.0)
        cdr = float(row.get("Call_Drop_Rate_pct", 0.0) or 0.0)
        stress_idx = round((tl + ru + pl + cdr) / 4.0, 1)

        items.append({
            "asset_id": aid,
            "asset_name": f"{node_city} {row['Asset_Type']}",
            "asset_type": row["Asset_Type"],
            "technology": row["Technology"],
            "continent": node_continent,
            "region": node_region,
            "city": node_city,
            "country": node_country,
            "latitude": round(lat, 5),
            "longitude": round(lng, 5),
            "connected_users": int(row.get("Connected_Users", 2000)),
            "criticality_weight": 1.0,
            "has_telemetry": True,
            "status": "Critical" if prob >= 0.70 else "Watchlist" if prob >= 0.35 else "Nominal",
            "latest_probability": prob,
            "risk_level": str(row.get("Risk_Level", "Low")),
            "urgency": str(row.get("Recommended_Urgency", "Low")),
            "priority_score": float(row.get("Priority_Score", 0.0)),
            "network_stress_index": stress_idx,
            "traffic_load_pct": tl,
            "resource_utilization_pct": ru,
            "packet_loss_pct": pl,
            "call_drop_rate_pct": cdr
        })

    # Apply query filtering
    if search:
        q = search.lower()
        items = [i for i in items if q in i["asset_id"].lower() or q in i.get("city", "").lower() or q in i.get("region", "").lower()]

    if type:
        items = [i for i in items if i["asset_type"].lower() == type.lower()]

    if region:
        items = [i for i in items if region.lower() in str(i.get("region", "")).lower() or region.lower() in str(i.get("continent", "")).lower()]

    total = len(items)
    start = (page - 1) * limit
    paginated = items[start: start + limit]

    return {
        "total": total,
        "page": page,
        "page_size": limit,
        "assets": paginated
    }


# Helper for initial observation ML model prediction
def predict_initial_observation(
    sig: float,
    lat: float,
    loss: float,
    tp: float,
    users: int,
    load: float,
    cdr: float,
    util: float,
    asset_type: str,
    tech: str,
    cont: str,
    reg: str
) -> float:
    if ML_MODEL is not None and hasattr(ML_MODEL, "feature_names_in_"):
        try:
            feature_cols = ML_MODEL.feature_names_in_
            d = {c: 0.0 for c in feature_cols}
            d['Signal_Strength_dBm'] = sig
            d['Latency_ms'] = lat
            d['Packet_Loss_pct'] = loss
            d['Throughput_Mbps'] = tp
            d['Connected_Users'] = float(users)
            d['Traffic_Load_pct'] = load
            d['Call_Drop_Rate_pct'] = cdr
            d['Resource_Utilization_pct'] = util

            # Steady-state lags & 3-step rolling means
            d['Signal_Strength_dBm_lag_1'] = sig
            d['Latency_ms_lag_1'] = lat
            d['Packet_Loss_pct_lag_1'] = loss
            d['Throughput_Mbps_lag_1'] = tp
            d['Connected_Users_lag_1'] = float(users)
            d['Traffic_Load_pct_lag_1'] = load
            d['Call_Drop_Rate_pct_lag_1'] = cdr
            d['Resource_Utilization_pct_lag_1'] = util

            d['Signal_Strength_dBm_lag_2'] = sig
            d['Latency_ms_lag_2'] = lat
            d['Packet_Loss_pct_lag_2'] = loss
            d['Throughput_Mbps_lag_2'] = tp
            d['Connected_Users_lag_2'] = float(users)
            d['Traffic_Load_pct_lag_2'] = load
            d['Call_Drop_Rate_pct_lag_2'] = cdr
            d['Resource_Utilization_pct_lag_2'] = util

            d['Latency_ms_roll_mean_3'] = lat
            d['Packet_Loss_pct_roll_mean_3'] = loss
            d['Throughput_Mbps_roll_mean_3'] = tp
            d['Connected_Users_roll_mean_3'] = float(users)
            d['Traffic_Load_pct_roll_mean_3'] = load
            d['Call_Drop_Rate_pct_roll_mean_3'] = cdr
            d['Resource_Utilization_pct_roll_mean_3'] = util

            # Domain features
            d['Congestion_Index'] = (load * util) / 10000.0
            d['Buffer_Pressure'] = (lat * loss) / 100.0
            d['Throughput_Per_User'] = tp / max(1.0, float(users))

            # Categorical one-hot features
            if f'Asset_Type_{asset_type}' in d: d[f'Asset_Type_{asset_type}'] = 1.0
            if f'Technology_{tech}' in d: d[f'Technology_{tech}'] = 1.0
            if f'Continent_{cont}' in d: d[f'Continent_{cont}'] = 1.0
            if f'Region_{reg}' in d: d[f'Region_{reg}'] = 1.0
            if asset_type == "Network Gateway": d['Is_Network_Gateway'] = 1.0

            df = pd.DataFrame([d])[feature_cols]
            proba = float(ML_MODEL.predict_proba(df)[0][1])
            return round(min(0.99, max(0.01, proba)), 4)
        except Exception as e:
            print(f"[PREDICTION] ML Model inference failed, fallback to aligned logic: {e}")

    # Fallback to aligned rule logic
    score = 0.0
    if lat >= 120: score += 0.35
    elif lat >= 80: score += 0.20
    if loss >= 4.0: score += 0.35
    elif loss >= 2.0: score += 0.18
    if util >= 90: score += 0.25
    elif util >= 80: score += 0.15
    if load >= 85: score += 0.15
    if cdr >= 3.0: score += 0.20
    if sig <= -100: score += 0.20
    return round(min(0.98, max(0.05, score)), 4)


# 7. POST /api/assets
class CreateAssetBody(BaseModel):
    asset_id: str
    asset_name: Optional[str] = None
    asset_type: str
    technology: str
    continent: str
    region: str
    city: str
    country: str
    latitude: float
    longitude: float
    local_timezone: Optional[str] = "UTC"
    connected_user_capacity: Optional[int] = 5000
    criticality_level: Optional[str] = "Medium"
    criticality_weight: Optional[float] = 1.0
    # Optional Initial Telemetry Observation
    signal_strength_dbm: Optional[float] = None
    latency_ms: Optional[float] = None
    packet_loss_pct: Optional[float] = None
    throughput_mbps: Optional[float] = None
    connected_users: Optional[int] = None
    traffic_load_pct: Optional[float] = None
    call_drop_rate_pct: Optional[float] = None
    resource_utilization_pct: Optional[float] = None

@app.post("/api/assets")
async def create_asset(payload: CreateAssetBody):
    # Verify non-duplication
    aid = payload.asset_id.strip().upper()
    existing_ids = {a["asset_id"] for a in PROVISIONED_ASSETS}.union(set(df_intel["Asset_ID"]))
    if aid in existing_ids:
        raise HTTPException(status_code=400, detail=f"Asset ID {aid} already exists in registry.")

    new_asset = payload.dict()
    new_asset["asset_id"] = aid

    # Check if optional initial telemetry was provided
    has_initial_telemetry = (
        payload.latency_ms is not None and
        payload.packet_loss_pct is not None and
        payload.traffic_load_pct is not None and
        payload.resource_utilization_pct is not None
    )

    if has_initial_telemetry:
        sig = float(payload.signal_strength_dbm if payload.signal_strength_dbm is not None else -75.0)
        lat = float(payload.latency_ms)
        loss = float(payload.packet_loss_pct)
        tp = float(payload.throughput_mbps if payload.throughput_mbps is not None else 500.0)
        users = int(payload.connected_users if payload.connected_users is not None else (payload.connected_user_capacity or 5000))
        load = float(payload.traffic_load_pct)
        cdr = float(payload.call_drop_rate_pct if payload.call_drop_rate_pct is not None else 0.5)
        util = float(payload.resource_utilization_pct)

        # 1. Run ML Model prediction
        prob = predict_initial_observation(
            sig, lat, loss, tp, users, load, cdr, util,
            payload.asset_type, payload.technology, payload.continent, payload.region
        )

        # 2. Stage 3 Operational Severity Score
        if prob >= 0.70 and (loss >= 5.0 or lat >= 120.0 or util >= 90.0 or cdr >= 5.0):
            op_sev = 1.00
        elif prob >= 0.50 and (loss >= 2.0 or lat >= 80.0 or util >= 75.0 or cdr >= 2.0 or prob >= 0.80):
            op_sev = 0.60
        elif prob >= 0.35:
            op_sev = 0.25
        else:
            op_sev = 0.00

        # 3. Normalized user impact & criticality
        effective_users = 0 if payload.asset_type == "Network Gateway" else users
        norm_users = min(1.0, max(0.0, effective_users / 12000.0))
        crit_weights = {
            "Macro Cell Tower": 1.00,
            "Network Gateway": 0.90,
            "Base Station": 0.80,
            "Small Cell": 0.50,
        }
        crit_weight_val = crit_weights.get(payload.asset_type, 0.80)

        # 4. Priority Score
        priority_score = round(min(1.0, max(0.0, (0.45 * op_sev) + (0.35 * norm_users) + (0.20 * crit_weight_val))), 4)

        # 5. Risk & Urgency
        if prob >= 0.70:
            risk = "Critical"
        elif prob >= 0.50:
            risk = "High"
        elif prob >= 0.35:
            risk = "Medium"
        else:
            risk = "Low"

        if priority_score >= 0.70 or (prob >= 0.70 and op_sev == 1.00):
            urgency = "Critical"
        elif priority_score >= 0.50 or prob >= 0.55:
            urgency = "High"
        elif priority_score >= 0.30 or prob >= 0.35:
            urgency = "Medium"
        else:
            urgency = "Low"

        confidence_tier = "High" if prob >= 0.65 or prob <= 0.15 else "Medium"

        # 6. Issue Category & Recommended Action
        if sig <= -95 and cdr >= 2.0:
            issue = "Radio_Coverage_Issue"
            action_cat = "RF_Optimization"
            rec = "Inspect RF power levels, antenna tilt, and neighbor handover thresholds."
        elif load >= 80 and util >= 80:
            issue = "Congestion_Like_Pattern"
            action_cat = "Capacity_Investigation"
            rec = "Inspect user traffic distribution and offload subscribers to adjacent carriers."
        elif lat >= 80 and loss >= 2.0 and sig > -95:
            issue = "Backhaul_Degradation_Pattern"
            action_cat = "Transport_Investigation"
            rec = "Run optical loopback test and inspect microwave transport links for frame errors."
        elif util >= 85 and load < 70:
            issue = "Hardware_Resource_Stress_Pattern"
            action_cat = "Hardware_Maintenance"
            rec = "Check baseband CPU processes, thermal status, and memory leak warnings."
        elif loss >= 2.5:
            issue = "Packet_Loss_Degradation_Pattern"
            action_cat = "Transport_Investigation"
            rec = "Inspect port buffer discards and physical fiber interconnects."
        else:
            issue = "No_Immediate_Issue_Detected"
            action_cat = "Routine_Surveillance"
            rec = "Normal baseline observed. Routine surveillance monitoring."

        checklist = (
            "1. Verify active alarms on the transmission management system.\n"
            "2. Review 24-hour diurnal latency and throughput delta curves.\n"
            "3. Check neighbor cell handover success rates for coordinated shifts.\n"
            "4. Run remote optical loopback or ping tests to isolate transport segments.\n"
            "5. Log ticket and coordinate field team if hardware stress persists."
        )

        # Derived indicators
        tp_per_user = round(tp / users, 4) if users > 0 else 0.0
        sig_quality = round(min(100.0, max(0.0, ((sig + 105.0) / 50.0) * 100.0)), 1)
        stress_idx = round((load + util + loss + cdr) / 4.0, 1)

def persist_provisioned_asset_to_db(asset_data: Dict[str, Any], obs: Optional[Dict[str, Any]]) -> bool:
    """Persist a newly provisioned asset (and optional initial telemetry) to PostgreSQL."""
    conn = get_db_connection(timeout=4)
    if conn is None:
        return False
    try:
        cur = conn.cursor()
        now_ts = datetime.now(timezone.utc)
        cur.execute(
            """
            INSERT INTO assets (
                asset_id, asset_name, asset_type, technology, continent, country, city, region,
                latitude, longitude, local_timezone, connected_user_capacity,
                criticality_level, criticality_weight, has_telemetry, is_provisioned,
                signal_strength_dbm, latency_ms, packet_loss_pct, throughput_mbps,
                connected_users, traffic_load_pct, call_drop_rate_pct, resource_utilization_pct, timestamp
            ) VALUES (
                %s, %s, %s, %s, %s, %s, %s, %s,
                %s, %s, %s, %s,
                %s, %s, %s, TRUE,
                %s, %s, %s, %s,
                %s, %s, %s, %s, %s
            ) ON CONFLICT (asset_id) DO UPDATE SET
                asset_name = EXCLUDED.asset_name,
                technology = EXCLUDED.technology,
                has_telemetry = EXCLUDED.has_telemetry,
                signal_strength_dbm = EXCLUDED.signal_strength_dbm,
                latency_ms = EXCLUDED.latency_ms,
                packet_loss_pct = EXCLUDED.packet_loss_pct,
                throughput_mbps = EXCLUDED.throughput_mbps,
                connected_users = EXCLUDED.connected_users,
                traffic_load_pct = EXCLUDED.traffic_load_pct,
                call_drop_rate_pct = EXCLUDED.call_drop_rate_pct,
                resource_utilization_pct = EXCLUDED.resource_utilization_pct,
                timestamp = EXCLUDED.timestamp;
            """,
            (
                asset_data["asset_id"],
                asset_data.get("asset_name") or f"{asset_data.get('city', 'Site')} {asset_data['asset_type']}",
                asset_data["asset_type"],
                asset_data["technology"],
                asset_data["continent"],
                asset_data["country"],
                asset_data["city"],
                asset_data["region"],
                float(asset_data["latitude"]),
                float(asset_data["longitude"]),
                asset_data.get("local_timezone") or "UTC",
                int(asset_data.get("connected_user_capacity") or 5000),
                asset_data.get("criticality_level") or "Medium",
                float(asset_data.get("criticality_weight") or 1.0),
                bool(obs is not None),
                obs.get("Signal_Strength_dBm") if obs else None,
                obs.get("Latency_ms") if obs else None,
                obs.get("Packet_Loss_pct") if obs else None,
                obs.get("Throughput_Mbps") if obs else None,
                obs.get("Connected_Users") if obs else None,
                obs.get("Traffic_Load_pct") if obs else None,
                obs.get("Call_Drop_Rate_pct") if obs else None,
                obs.get("Resource_Utilization_pct") if obs else None,
                now_ts,
            ),
        )
        if obs is not None:
            prob = float(obs["Predicted_Probability"])
            is_gw = 1 if asset_data["asset_type"] == "Network Gateway" else 0
            cur.execute(
                """
                INSERT INTO operator_intelligence (
                    asset_id, timestamp, asset_type, technology, continent, region, city, country,
                    is_network_gateway, is_local_peak_hour,
                    signal_strength_dbm, latency_ms, packet_loss_pct, throughput_mbps,
                    connected_users, traffic_load_pct, call_drop_rate_pct, resource_utilization_pct,
                    latency_ms_delta_1, packet_loss_pct_delta_1, throughput_mbps_delta_1, resource_utilization_pct_delta_1,
                    latency_ms_delta_24h, packet_loss_pct_delta_24h, throughput_mbps_delta_24h, resource_utilization_pct_delta_24h,
                    predicted_probability, risk_level, confidence_level,
                    surveillance_mode_flag, balanced_mode_flag, dispatch_mode_flag,
                    likely_issue_category, recommended_action_category, recommended_action,
                    recommended_urgency, operational_severity_score, priority_score,
                    demonstration_status, explanation_text, investigation_checklist
                ) VALUES (
                    %s, %s, %s, %s, %s, %s, %s, %s,
                    %s, 0,
                    %s, %s, %s, %s,
                    %s, %s, %s, %s,
                    0, 0, 0, 0,
                    0, 0, 0, 0,
                    %s, %s, %s,
                    %s, %s, %s,
                    %s, %s, %s,
                    %s, %s, %s,
                    'Provisioned_Asset', %s, %s
                );
                """,
                (
                    asset_data["asset_id"],
                    now_ts,
                    asset_data["asset_type"],
                    asset_data["technology"],
                    asset_data["continent"],
                    asset_data["region"],
                    asset_data["city"],
                    asset_data["country"],
                    is_gw,
                    obs["Signal_Strength_dBm"],
                    obs["Latency_ms"],
                    obs["Packet_Loss_pct"],
                    obs["Throughput_Mbps"],
                    obs["Connected_Users"],
                    obs["Traffic_Load_pct"],
                    obs["Call_Drop_Rate_pct"],
                    obs["Resource_Utilization_pct"],
                    prob,
                    obs["Risk_Level"],
                    obs.get("Confidence_Level", "Medium"),
                    bool(prob >= 0.35),
                    bool(prob >= 0.50),
                    bool(prob >= 0.55),
                    obs["Likely_Issue_Category"],
                    obs["Recommended_Action_Category"],
                    obs["Recommended_Action"],
                    obs["Recommended_Urgency"],
                    obs["Operational_Severity_Score"],
                    obs["Priority_Score"],
                    obs["Explanation_Text"],
                    obs["Investigation_Checklist"],
                ),
            )
        conn.commit()
        cur.close()
        conn.close()
        return True
    except Exception as e:
        print(f"[CREATE-ASSET] DB persist note: {e}")
        return False


        latest_obs = {
            "Asset_ID": aid,
            "Timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
            "Asset_Type": payload.asset_type,
            "Technology": payload.technology,
            "Continent": payload.continent,
            "Region": payload.region,
            "City": payload.city,
            "Country": payload.country,
            "Latitude": float(payload.latitude),
            "Longitude": float(payload.longitude),
            "Is_Network_Gateway": 1 if payload.asset_type == "Network Gateway" else 0,
            "Connected_Users": users,
            "Signal_Strength_dBm": sig,
            "Latency_ms": lat,
            "Packet_Loss_pct": loss,
            "Throughput_Mbps": tp,
            "Traffic_Load_pct": load,
            "Call_Drop_Rate_pct": cdr,
            "Resource_Utilization_pct": util,
            "Latency_ms_delta_1": 0.0,
            "Packet_Loss_pct_delta_1": 0.0,
            "Throughput_Mbps_delta_1": 0.0,
            "Resource_Utilization_pct_delta_1": 0.0,
            "Latency_ms_delta_24h": 0.0,
            "Packet_Loss_pct_delta_24h": 0.0,
            "Throughput_Mbps_delta_24h": 0.0,
            "Resource_Utilization_pct_delta_24h": 0.0,
            "Predicted_Probability": prob,
            "Risk_Level": risk,
            "Confidence_Level": confidence_tier,
            "Confidence_Tier": confidence_tier,
            "Surveillance_Mode_Flag": 1 if prob >= 0.35 else 0,
            "Balanced_Mode_Flag": 1 if prob >= 0.50 else 0,
            "Dispatch_Mode_Flag": 1 if prob >= 0.55 else 0,
            "Operational_Severity_Score": op_sev,
            "Priority_Score": priority_score,
            "Likely_Issue_Category": issue,
            "Recommended_Urgency": urgency,
            "Recommended_Action_Category": action_cat,
            "Recommended_Action": rec,
            "Explanation_Text": f"Initial simulated observation indicates {issue.replace('_', ' ')} with latency of {lat}ms, packet loss of {loss}%, and resource utilization of {util}%. Model predicted degradation probability is {round(prob*100, 1)}%.",
            "Investigation_Checklist": checklist,
            "Throughput_Per_User": tp_per_user,
            "Signal_Quality_pct": sig_quality,
            "Network_Stress_Index": stress_idx,
            "is_simulated_initial_observation": True
        }

        # Work queue inclusion status
        is_in_queue = prob >= 0.50
        if is_in_queue:
            wq_status = f"Included in Balanced Work Queue (Priority Score: {priority_score:.4f})"
        elif prob >= 0.35:
            wq_status = f"Monitored in Surveillance Mode (Probability: {(prob*100):.1f}%)"
        else:
            wq_status = f"Nominal baseline (Probability: {(prob*100):.1f}% — Below triage threshold)"

        new_asset["has_telemetry"] = True
        new_asset["status"] = risk if prob >= 0.70 else ("Watchlist" if prob >= 0.35 else "Nominal")
        new_asset["predicted_probability"] = prob
        new_asset["risk_level"] = risk
        new_asset["urgency"] = urgency
        new_asset["priority_score"] = priority_score
        new_asset["likely_issue_category"] = issue
        new_asset["recommended_action"] = rec
        new_asset["network_stress_index"] = stress_idx
        new_asset["latest_observation"] = latest_obs

        ASSET_GEO_LOOKUP[aid] = {
            "latitude": float(payload.latitude),
            "longitude": float(payload.longitude),
            "city": payload.city,
            "country": payload.country,
            "continent": payload.continent,
            "region": payload.region,
        }
        PROVISIONED_ASSETS.append(new_asset)
        persist_provisioned_asset_to_db(new_asset, latest_obs)

        return {
            "status": "success",
            "asset_id": aid,
            "has_telemetry": True,
            "message": f"Asset {aid} provisioned with initial simulated telemetry. Model evaluation completed.",
            "predicted_probability": prob,
            "risk_level": risk,
            "confidence_tier": confidence_tier,
            "operational_severity_score": op_sev,
            "priority_score": priority_score,
            "likely_issue_category": issue,
            "recommended_urgency": urgency,
            "recommended_action": rec,
            "investigation_checklist": checklist,
            "work_queue_status": wq_status,
            "is_in_work_queue": is_in_queue,
            "latest_observation": latest_obs,
            **new_asset
        }

    # Safe initial state without telemetry
    new_asset["has_telemetry"] = False
    new_asset["status"] = "No Telemetry Yet"
    new_asset["latest_observation"] = None
    new_asset["predicted_probability"] = None
    new_asset["risk_level"] = None
    new_asset["urgency"] = None
    new_asset["priority_score"] = None
    new_asset["network_stress_index"] = None
    ASSET_GEO_LOOKUP[aid] = {
        "latitude": float(payload.latitude),
        "longitude": float(payload.longitude),
        "city": payload.city,
        "country": payload.country,
        "continent": payload.continent,
        "region": payload.region,
    }
    PROVISIONED_ASSETS.append(new_asset)
    persist_provisioned_asset_to_db(new_asset, None)

    return {
        "status": "success",
        "asset_id": aid,
        "has_telemetry": False,
        "message": f"Asset {aid} provisioned successfully in safe initial state. Telemetry ingestion pending.",
        "predicted_probability": None,
        "risk_level": None,
        "work_queue_status": "Not in work queue (no telemetry yet)",
        "is_in_work_queue": False,
        "latest_observation": None,
        **new_asset
    }


# 8. POST /api/assets/{asset_id}/actions & GET /api/assets/{asset_id}/actions
class AssetActionBody(BaseModel):
    action_type: str
    operator_notes: str
    assigned_team: Optional[str] = None
    priority_override: Optional[str] = None

@app.post("/api/assets/{asset_id}/actions")
async def record_asset_action(asset_id: str, payload: AssetActionBody):
    ticket_id = f"TICK-{uuid.uuid4().hex[:8].upper()}"
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    record = {
        "ticket_id": ticket_id,
        "asset_id": asset_id,
        "action_type": payload.action_type,
        "operator_notes": payload.operator_notes,
        "assigned_team": payload.assigned_team or "NOC Triage Operations",
        "urgency": payload.priority_override,
        "timestamp": now_iso,
        "status": "success",
        "message": f"Operator action '{payload.action_type}' recorded successfully."
    }
    ACTION_TICKETS.insert(0, record)

    _conn = get_db_connection(timeout=4)
    if _conn is not None:
        try:
            _cur = _conn.cursor()
            _cur.execute(
                """INSERT INTO action_tickets (ticket_id, asset_id, action_type, urgency, note, status)
                   VALUES (%s, %s, %s, %s, %s, %s);""",
                (ticket_id, asset_id, payload.action_type, payload.priority_override, payload.operator_notes, "open")
            )
            _conn.commit()
            _cur.close()
            _conn.close()
        except Exception as _e:
            print(f"[ACTION] DB ticket note: {_e}")

    return record


@app.get("/api/assets/{asset_id}/actions")
async def get_asset_actions(asset_id: str):
    _conn = get_db_connection(timeout=4)
    if _conn is not None:
        try:
            _cur = _conn.cursor()
            _cur.execute(
                """SELECT ticket_id, asset_id, action_type, urgency, note, status, created_at
                   FROM action_tickets
                   WHERE asset_id = %s
                   ORDER BY created_at DESC;""",
                (asset_id,)
            )
            rows = _cur.fetchall()
            _cur.close()
            _conn.close()
            return {
                "asset_id": asset_id,
                "tickets": [
                    {
                        "ticket_id": r[0],
                        "asset_id": r[1],
                        "action_type": r[2],
                        "urgency": r[3],
                        "operator_notes": r[4] or "",
                        "status": r[5] or "open",
                        "timestamp": _format_ts_str(r[6]),
                    }
                    for r in rows
                ],
            }
        except Exception as _e:
            print(f"[ACTION] DB fetch note: {_e}")

    return {
        "asset_id": asset_id,
        "tickets": [t for t in ACTION_TICKETS if t.get("asset_id") == asset_id],
    }


# 10. POST /api/analyze-telemetry
class AnalyzeTelemetryBody(BaseModel):
    latency_ms: float
    packet_loss_pct: float
    throughput_mbps: float
    connected_users: Optional[int] = 3000
    traffic_load_pct: float
    call_drop_rate_pct: Optional[float] = 0.5
    resource_utilization_pct: float
    signal_strength_dbm: Optional[float] = -75.0
    asset_type: Optional[str] = "Macro Cell Tower"
    technology: Optional[str] = "5G NR"

@app.post("/api/analyze-telemetry")
async def analyze_telemetry_endpoint(payload: AnalyzeTelemetryBody):
    lat = payload.latency_ms
    loss = payload.packet_loss_pct
    util = payload.resource_utilization_pct
    load = payload.traffic_load_pct
    cdr = payload.call_drop_rate_pct or 0.5
    sig = payload.signal_strength_dbm or -75.0
    users = payload.connected_users or 3000

    # Rule-based inference aligned with Stage 3 model logic
    score = 0.0
    if lat >= 120: score += 0.35
    elif lat >= 80: score += 0.20

    if loss >= 4.0: score += 0.35
    elif loss >= 2.0: score += 0.18

    if util >= 90: score += 0.25
    elif util >= 80: score += 0.15

    if load >= 85: score += 0.15

    if cdr >= 3.0: score += 0.20
    if sig <= -100: score += 0.20

    prob = min(0.98, max(0.05, score))

    # Stage 3 Operational Severity Score
    if prob >= 0.70 and (loss >= 5.0 or lat >= 120.0 or util >= 90.0 or cdr >= 5.0):
        op_sev = 1.00
    elif prob >= 0.50 and (loss >= 2.0 or lat >= 80.0 or util >= 75.0 or cdr >= 2.0 or prob >= 0.80):
        op_sev = 0.60
    elif prob >= 0.35:
        op_sev = 0.25
    else:
        op_sev = 0.00

    # Normalized Connected User Impact Proxy (Connected_Users / 12,000, clipped [0, 1])
    atype = payload.asset_type or "Macro Cell Tower"
    is_gw = atype == "Network Gateway"
    effective_users = 0 if is_gw else users
    norm_users = min(1.0, max(0.0, effective_users / 12000.0))

    # Asset Criticality Weight
    crit_weights = {
        "Macro Cell Tower": 1.00,
        "Network Gateway": 0.90,
        "Base Station": 0.80,
        "Small Cell": 0.50,
    }
    crit_weight = crit_weights.get(atype, 0.80)

    # Priority Score calculation: (0.45 * op_sev) + (0.35 * norm_users) + (0.20 * crit_weight)
    priority = (0.45 * op_sev) + (0.35 * norm_users) + (0.20 * crit_weight)
    priority_score = round(float(min(1.0, max(0.0, priority))), 4)

    # Urgency assignment strictly aligned with Stage 3
    if priority_score >= 0.70 or (prob >= 0.70 and op_sev == 1.00):
        urgency = "Critical"
    elif priority_score >= 0.50 or prob >= 0.55:
        urgency = "High"
    elif priority_score >= 0.30 or prob >= 0.35:
        urgency = "Medium"
    else:
        urgency = "Low"

    # Risk level aligned with predicted probability
    if prob >= 0.70:
        risk = "Critical"
    elif prob >= 0.50:
        risk = "High"
    elif prob >= 0.35:
        risk = "Medium"
    else:
        risk = "Low"

    # Determine likely issue category
    if sig <= -95 and cdr >= 2.0:
        issue = "Radio_Coverage_Issue"
        rec = "Inspect RF power levels, antenna tilt, and neighbor handover thresholds."
    elif load >= 80 and util >= 80:
        issue = "Congestion_Like_Pattern"
        rec = "Inspect user traffic distribution and offload subscribers to adjacent carriers."
    elif lat >= 80 and loss >= 2.0 and sig > -95:
        issue = "Backhaul_Degradation_Pattern"
        rec = "Run optical loopback test and inspect microwave transport links for frame errors."
    elif util >= 85 and load < 70:
        issue = "Hardware_Resource_Stress_Pattern"
        rec = "Check baseband CPU processes, thermal status, and memory leak warnings."
    elif loss >= 2.5:
        issue = "Packet_Loss_Degradation_Pattern"
        rec = "Inspect port buffer discards and physical fiber interconnects."
    else:
        issue = "No_Immediate_Issue_Detected"
        rec = "Normal baseline observed. Routine surveillance monitoring."

    # Derived Network Health Indicators (Display-only operational insights; NOT ML model inputs)
    tp = payload.throughput_mbps
    tp_per_user = round(tp / users, 4) if users > 0 else 0.0
    sig_quality = round(min(100.0, max(0.0, ((sig + 105.0) / 50.0) * 100.0)), 1)
    stress_idx = round((load + util + loss + cdr) / 4.0, 1)

    return {
        "predicted_probability": round(prob, 3),
        "risk_level": risk,
        "confidence_level": "High" if prob >= 0.65 or prob <= 0.15 else "Medium",
        "likely_issue_category": issue,
        "explanation": f"Evaluation shows {issue.replace('_', ' ')} based on latency={lat}ms, packet loss={loss}%, and utilization={util}%. The predicted degradation probability is {round(prob*100, 1)}%.",
        "recommended_investigation_area": rec,
        "urgency": urgency,
        "priority_score": priority_score,
        "operational_severity_score": round(op_sev, 3),
        "investigation_checklist": "1. Verify link status\n2. Review 24h diurnal deltas\n3. Check neighbor cell handover\n4. Execute remote ping test\n5. Document findings in work ticket",
        "throughput_per_user_mbps": tp_per_user,
        "signal_quality_pct": sig_quality,
        "network_stress_index": stress_idx
    }


# -----------------------------------------------------------------------------
# Batch Dataset Upload & Intelligent Multi-Asset Processing
# -----------------------------------------------------------------------------

SAMPLE_BATCH_CSV = """Asset_ID,Asset_Type,Technology,City,Country,Continent,Latitude,Longitude,Connected_Users,Latency_ms,Packet_Loss_pct,Throughput_Mbps,Traffic_Load_pct,Resource_Utilization_pct,Call_Drop_Rate_pct,Signal_Strength_dBm
TWR-ZUR-011,Macro Cell Tower,5G NR,Zurich,Switzerland,Europe,47.3769,8.5417,8400,135.2,5.8,110.5,92.0,94.5,4.8,-104.0
BST-SYD-044,Base Station,5G NR,Sydney,Australia,Oceania,-33.8688,151.2093,5200,92.4,3.2,280.0,86.0,82.0,2.6,-88.0
GTW-DXB-102,Network Gateway,5G NR,Dubai,United Arab Emirates,Asia,25.2048,55.2708,18500,78.5,2.1,850.0,84.0,88.0,1.8,-72.0
RTR-SFO-009,Small Cell,5G NR,San Francisco,United States,North America,37.7749,-122.4194,3100,24.5,0.4,620.0,45.0,48.0,0.2,-68.0
TWR-SEO-055,Macro Cell Tower,5G NR,Seoul,South Korea,Asia,37.5665,126.9780,12600,118.0,4.6,180.0,89.0,91.0,3.9,-99.0
BST-FRA-023,Base Station,4G LTE,Frankfurt,Germany,Europe,50.1109,8.6821,6700,42.0,0.8,420.0,58.0,61.0,0.5,-76.0
TWR-SAO-031,Macro Cell Tower,4G LTE,São Paulo,Brazil,South America,-23.5505,-46.6333,9800,88.4,2.9,240.0,82.0,79.0,2.1,-91.0
GTW-SIN-201,Network Gateway,5G NR,Singapore,Singapore,Asia,1.3521,103.8198,22000,21.0,0.2,1200.0,42.0,44.0,0.1,-65.0
TWR-NBO-018,Macro Cell Tower,4G LTE,Nairobi,Kenya,Africa,-1.2921,36.8219,7400,142.0,6.2,95.0,94.0,96.0,5.2,-106.0
BST-LON-077,Base Station,5G NR,London,United Kingdom,Europe,51.5074,-0.1278,8900,31.5,0.5,580.0,52.0,54.0,0.3,-71.0
RTR-TOR-014,Small Cell,5G NR,Toronto,Canada,North America,43.6532,-79.3832,2900,26.0,0.3,510.0,41.0,43.0,0.2,-69.0
TWR-MUM-099,Macro Cell Tower,5G NR,Mumbai,India,Asia,19.0760,72.8777,14500,105.0,3.8,210.0,91.0,88.0,3.4,-96.0
"""

def evaluate_single_telemetry(row: dict) -> dict:
    aid = str(row.get("Asset_ID") or row.get("asset_id") or f"BATCH-{uuid.uuid4().hex[:6].upper()}")
    atype = str(row.get("Asset_Type") or row.get("asset_type") or "Macro Cell Tower")
    tech = str(row.get("Technology") or row.get("technology") or "5G NR")
    city = str(row.get("City") or row.get("city") or "Metro Site")
    country = str(row.get("Country") or row.get("country") or "Network")
    continent = str(row.get("Continent") or row.get("continent") or "Global")
    region = str(row.get("Region") or row.get("region") or city)

    def to_float(k, default=0.0):
        v = row.get(k)
        if pd.isna(v) or v is None:
            v = row.get(k.lower())
        try:
            return float(v) if v is not None and not pd.isna(v) else default
        except (ValueError, TypeError):
            return default

    lat_val = row.get("Latitude") if "Latitude" in row else row.get("latitude")
    lng_val = row.get("Longitude") if "Longitude" in row else row.get("longitude")

    try:
        lat = float(lat_val) if lat_val is not None and not pd.isna(lat_val) else 19.076
    except (ValueError, TypeError):
        lat = 19.076

    try:
        lng = float(lng_val) if lng_val is not None and not pd.isna(lng_val) else 72.877
    except (ValueError, TypeError):
        lng = 72.877

    lat_ms = to_float("Latency_ms", 35.0)
    loss = to_float("Packet_Loss_pct", 0.5)
    tp = to_float("Throughput_Mbps", 450.0)
    users = int(to_float("Connected_Users", 2500))
    load = to_float("Traffic_Load_pct", 50.0)
    cdr = to_float("Call_Drop_Rate_pct", 0.4)
    util = to_float("Resource_Utilization_pct", 55.0)
    sig = to_float("Signal_Strength_dBm", -75.0)

    # Extract optional 6h / 24h deltas (or compute from _6h_ago / _24h_ago columns when supplied)
    def delta_val(delta_keys, ago_keys, current_val):
        for dk in delta_keys:
            if dk in row and pd.notna(row.get(dk)):
                try:
                    return round(float(row.get(dk)), 2)
                except (ValueError, TypeError):
                    pass
        for ak in ago_keys:
            if ak in row and pd.notna(row.get(ak)):
                try:
                    return round(current_val - float(row.get(ak)), 2)
                except (ValueError, TypeError):
                    pass
        return 0.0

    d_lat_1 = delta_val(["Latency_delta_6h", "Latency_ms_delta_1"], ["Latency_ms_6h_ago", "Latency_6h_ago"], lat_ms)
    d_lat_24 = delta_val(["Latency_delta_24h", "Latency_ms_delta_24h"], ["Latency_ms_24h_ago", "Latency_24h_ago"], lat_ms)
    d_loss_1 = delta_val(["Packet_Loss_delta_6h", "Packet_Loss_pct_delta_1"], ["Packet_Loss_pct_6h_ago"], loss)
    d_loss_24 = delta_val(["Packet_Loss_delta_24h", "Packet_Loss_pct_delta_24h"], ["Packet_Loss_pct_24h_ago"], loss)
    d_tp_1 = delta_val(["Throughput_delta_6h", "Throughput_Mbps_delta_1"], ["Throughput_Mbps_6h_ago"], tp)
    d_tp_24 = delta_val(["Throughput_delta_24h", "Throughput_Mbps_delta_24h"], ["Throughput_Mbps_24h_ago"], tp)
    d_util_1 = delta_val(["Resource_Utilization_delta_6h", "Resource_Utilization_pct_delta_1"], ["Resource_Utilization_pct_6h_ago"], util)
    d_util_24 = delta_val(["Resource_Utilization_delta_24h", "Resource_Utilization_pct_delta_24h"], ["Resource_Utilization_pct_24h_ago"], util)

    tp_per_user = round(tp / max(1, users), 4)
    sig_quality = round(min(100.0, max(0.0, ((sig + 120.0) / 70.0) * 100.0)), 1)
    stress_idx = round((load + util + (loss * 5.0) + (cdr * 5.0)) / 4.0, 1)

    score = 0.0
    if lat_ms >= 120: score += 0.35
    elif lat_ms >= 80: score += 0.20
    elif lat_ms >= 60: score += 0.10

    if loss >= 4.0: score += 0.35
    elif loss >= 2.0: score += 0.18
    elif loss >= 1.0: score += 0.08

    if util >= 90: score += 0.25
    elif util >= 80: score += 0.15

    if load >= 85: score += 0.15
    if cdr >= 3.0: score += 0.20
    elif cdr >= 1.5: score += 0.10
    if sig <= -100: score += 0.20

    prob = min(0.98, max(0.04, score))

    if prob >= 0.70 and (loss >= 5.0 or lat_ms >= 120.0 or util >= 90.0 or cdr >= 5.0):
        op_sev = 1.00
    elif prob >= 0.50 and (loss >= 2.0 or lat_ms >= 80.0 or util >= 75.0 or cdr >= 2.0 or prob >= 0.80):
        op_sev = 0.60
    elif prob >= 0.35:
        op_sev = 0.25
    else:
        op_sev = 0.00

    effective_users = 0 if atype == "Network Gateway" else users
    norm_users = min(1.0, max(0.0, effective_users / 12000.0))

    crit_weights = {
        "Macro Cell Tower": 1.00,
        "Network Gateway": 0.90,
        "Base Station": 0.80,
        "Small Cell": 0.50,
    }
    crit_weight = crit_weights.get(atype, 0.80)
    priority = (0.45 * op_sev) + (0.35 * norm_users) + (0.20 * crit_weight)
    priority_score = round(float(min(1.0, max(0.0, priority))), 4)

    if priority_score >= 0.70 or (prob >= 0.70 and op_sev == 1.00):
        urgency = "Critical"
    elif priority_score >= 0.50 or prob >= 0.55:
        urgency = "High"
    elif priority_score >= 0.30 or prob >= 0.35:
        urgency = "Medium"
    else:
        urgency = "Low"

    if prob >= 0.70:
        risk = "Critical"
    elif prob >= 0.50:
        risk = "High"
    elif prob >= 0.35:
        risk = "Medium"
    else:
        risk = "Low"

    if sig <= -95 and cdr >= 2.0:
        issue = "Radio_Coverage_Issue"
        rec = "Inspect RF power levels, antenna azimuth/tilt, and neighbor handover thresholds."
    elif load >= 80 and util >= 80:
        issue = "Congestion_Like_Pattern"
        rec = "Audit user traffic distribution and offload active subscribers to adjacent carrier frequencies."
    elif lat_ms >= 80 and loss >= 2.0 and sig > -95:
        issue = "Backhaul_Degradation_Pattern"
        rec = "Run optical loopback test and inspect microwave transport links for optical frame errors."
    elif util >= 85 and load < 70:
        issue = "Hardware_Resource_Stress_Pattern"
        rec = "Check baseband CPU processes, chassis thermal status, and memory exhaustion warnings."
    elif loss >= 2.5:
        issue = "Packet_Loss_Degradation_Pattern"
        rec = "Inspect line card buffer discards and physical fiber transceiver connections."
    else:
        issue = "No_Immediate_Issue_Detected"
        rec = "Node operating within nominal operational parameters. Standard surveillance."

    return {
        "asset_id": aid,
        "asset_type": atype,
        "technology": tech,
        "city": city,
        "country": country,
        "continent": continent,
        "region": region,
        "latitude": round(lat, 5),
        "longitude": round(lng, 5),
        "connected_users": users,
        "latency_ms": round(lat_ms, 1),
        "packet_loss_pct": round(loss, 2),
        "throughput_mbps": round(tp, 1),
        "traffic_load_pct": round(load, 1),
        "resource_utilization_pct": round(util, 1),
        "call_drop_rate_pct": round(cdr, 2),
        "signal_strength_dbm": round(sig, 1),
        "latency_delta_1": d_lat_1,
        "latency_delta_24h": d_lat_24,
        "packet_loss_delta_1": d_loss_1,
        "packet_loss_delta_24h": d_loss_24,
        "throughput_delta_1": d_tp_1,
        "throughput_delta_24h": d_tp_24,
        "resource_util_delta_1": d_util_1,
        "resource_util_delta_24h": d_util_24,
        "throughput_per_user_mbps": tp_per_user,
        "signal_quality_pct": sig_quality,
        "network_stress_index": stress_idx,
        "predicted_probability": round(prob, 4),
        "risk_level": risk,
        "urgency": urgency,
        "priority_score": priority_score,
        "operational_severity_score": round(op_sev, 2),
        "likely_issue_category": issue,
        "recommended_action": rec,
        "checklist": [
            "1. Verify physical transceiver & link integrity",
            "2. Review 24h baseline diurnal drift",
            "3. Audit neighbor sector handover performance",
            "4. Execute diagnostic end-to-end ping & loopback test",
            "5. Log findings in work order ticket"
        ]
    }


class BatchUploadPayload(BaseModel):
    csv_text: Optional[str] = None
    items: Optional[List[Dict[str, Any]]] = None


@app.post("/api/batch-upload")
async def batch_upload_endpoint(
    request: Request,
    file: Optional[UploadFile] = File(None),
    csv_text: Optional[str] = Form(None),
    is_sample: Optional[str] = Form(None)
):
    df_raw = None
    upload_attempted = False

    # Check query params safely
    q_params = {}
    try:
        q_params = dict(request.query_params)
    except Exception:
        pass

    is_sample_requested = (
        is_sample in ["true", "1", True] or
        q_params.get("sample") == "true" or
        q_params.get("is_sample") == "true"
    )

    # Safety net: Inspect raw form data if multipart or form-encoded
    content_type = request.headers.get("content-type", "")
    if "multipart/form-data" in content_type or "application/x-www-form-urlencoded" in content_type:
        try:
            form_data = await request.form()
            if "csv_text" in form_data and isinstance(form_data["csv_text"], str) and form_data["csv_text"].strip():
                csv_text = form_data["csv_text"]
            if "file" in form_data and not isinstance(file, UploadFile):
                form_file = form_data["file"]
                if isinstance(form_file, UploadFile) or hasattr(form_file, "read"):
                    file = form_file
            if "is_sample" in form_data:
                if str(form_data["is_sample"]).lower() in ["true", "1"]:
                    is_sample_requested = True
        except Exception:
            pass

    # 1. First priority: Direct CSV text from form field (proxy-safe, UTF-8 lossless)
    if isinstance(csv_text, str) and csv_text.strip():
        upload_attempted = True
        try:
            df_raw = pd.read_csv(io.StringIO(csv_text.strip()))
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse CSV text content: {str(e)}")

    # 2. Second priority: Multipart file upload
    if (df_raw is None or df_raw.empty) and isinstance(file, UploadFile):
        upload_attempted = True
        try:
            content = await file.read()
            if content:
                try:
                    text_decoded = content.decode("utf-8")
                except UnicodeDecodeError:
                    text_decoded = content.decode("latin1", errors="ignore")
                df_raw = pd.read_csv(io.StringIO(text_decoded))
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse uploaded CSV file: {str(e)}")

    # 3. Third priority: JSON body
    if df_raw is None or df_raw.empty:
        content_type = request.headers.get("content-type", "")
        if "application/json" in content_type:
            try:
                body = await request.json()
                if isinstance(body, dict):
                    if body.get("is_sample") is True:
                        is_sample_requested = True
                    if body.get("csv_text"):
                        upload_attempted = True
                        df_raw = pd.read_csv(io.StringIO(body["csv_text"]))
                    elif body.get("items"):
                        upload_attempted = True
                        df_raw = pd.DataFrame(body["items"])
                elif isinstance(body, list):
                    upload_attempted = True
                    df_raw = pd.DataFrame(body)
            except Exception as e:
                if upload_attempted:
                    raise HTTPException(status_code=400, detail=f"Failed to parse JSON body: {str(e)}")

    # 4. Fallback handling:
    # If the user specifically clicked "Load Sample Batch", evaluate SAMPLE_BATCH_CSV.
    # If the user attempted an upload but it failed, show an error.
    # NEVER silently overwrite user uploads with sample data!
    if df_raw is None or df_raw.empty:
        if is_sample_requested:
            df_raw = pd.read_csv(io.StringIO(SAMPLE_BATCH_CSV.strip()))
        elif upload_attempted:
            raise HTTPException(status_code=400, detail="The uploaded CSV dataset is empty or unreadable. Please check file formatting.")
        else:
            raise HTTPException(status_code=400, detail="No CSV dataset provided. Please choose a CSV file to evaluate.")

    if df_raw is None or df_raw.empty:
        raise HTTPException(status_code=400, detail="Batch dataset is empty or unreadable.")

    processed = []
    for _, row in df_raw.iterrows():
        item_dict = row.to_dict()
        evaluated = evaluate_single_telemetry(item_dict)
        processed.append(evaluated)

    # Sort processed assets by priority score descending
    processed.sort(key=lambda x: x["priority_score"], reverse=True)

    # Note: Batch upload is an isolated on-the-fly triage tool.
    # It evaluates arbitrary CSV files without mutating the global map or fleet stores.

    total = len(processed)
    critical_cnt = sum(1 for a in processed if a["risk_level"] == "Critical")
    high_cnt = sum(1 for a in processed if a["risk_level"] == "High")
    medium_cnt = sum(1 for a in processed if a["risk_level"] == "Medium")
    healthy_cnt = sum(1 for a in processed if a["risk_level"] == "Low")
    avg_prob = round(sum(a["predicted_probability"] for a in processed) / max(1, total), 3)
    avg_latency = round(sum(a["latency_ms"] for a in processed) / max(1, total), 1)
    avg_loss = round(sum(a["packet_loss_pct"] for a in processed) / max(1, total), 2)

    # Determine human-friendly display filename
    display_filename = "batch_telemetry_dataset.csv"
    if file and hasattr(file, "filename") and file.filename:
        display_filename = file.filename
    elif is_sample_requested:
        display_filename = "nexusnet_sample_batch_global.csv"
    elif upload_attempted:
        display_filename = "uploaded_batch_telemetry.csv"

    summary_obj = {
        "total_assets": total,
        "critical": critical_cnt,
        "high": high_cnt,
        "medium": medium_cnt,
        "healthy": healthy_cnt,
        "avg_probability": avg_prob,
        "avg_latency_ms": avg_latency,
        "avg_packet_loss_pct": avg_loss,
    }

    upload_id = f"UPL-{uuid.uuid4().hex[:8].upper()}"
    uploaded_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    persisted_to_db = False

    # Store batch upload audit & scored results in PostgreSQL `batch_uploads`
    # AND merge real uploaded batches into the live fleet (`assets`, `operator_intelligence`,
    # `df_intel`, `ASSET_GEO_LOOKUP`) so Overview, Work Queue, Map, and Asset Registry reflect them!
    _conn = get_db_connection(timeout=5)
    if _conn is not None:
        try:
            _cur = _conn.cursor()
            _cur.execute(
                """INSERT INTO batch_uploads (
                    upload_id, filename, total_assets, critical_count, high_count,
                    medium_count, healthy_count, avg_probability, avg_latency_ms,
                    avg_packet_loss_pct, summary_json, results_json
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s::jsonb, %s::jsonb);""",
                (
                    upload_id,
                    display_filename,
                    total,
                    critical_cnt,
                    high_cnt,
                    medium_cnt,
                    healthy_cnt,
                    avg_prob,
                    avg_latency,
                    avg_loss,
                    json.dumps(summary_obj),
                    json.dumps(processed),
                ),
            )
            _conn.commit()
            _cur.close()
            persisted_to_db = True
        except Exception as _be:
            print(f"[BATCH-UPLOAD] DB save note: {_be}")

    if not is_sample_requested:
        ingest_batch_assets_into_fleet(processed, upload_id, conn=_conn)

    if _conn is not None:
        try:
            _conn.close()
        except Exception:
            pass

    SAVED_BATCH_UPLOADS.insert(
        0,
        {
            "upload_id": upload_id,
            "filename": display_filename,
            "total_assets": total,
            "critical_count": critical_cnt,
            "high_count": high_cnt,
            "medium_count": medium_cnt,
            "healthy_count": healthy_cnt,
            "avg_probability": avg_prob,
            "avg_latency_ms": avg_latency,
            "avg_packet_loss_pct": avg_loss,
            "uploaded_at": uploaded_at,
            "summary": summary_obj,
            "processed_assets": processed,
        },
    )
    if len(SAVED_BATCH_UPLOADS) > 50:
        SAVED_BATCH_UPLOADS.pop()

    return {
        "success": True,
        "upload_id": upload_id,
        "uploaded_at": uploaded_at,
        "persisted_to_db": persisted_to_db,
        "filename": display_filename,
        "total_assets": total,
        "summary": summary_obj,
        "processed_assets": processed,
    }


@app.get("/api/batch-uploads")
async def list_batch_uploads(limit: int = Query(20, ge=1, le=100)):
    """Fetch saved batch dataset evaluations stored in PostgreSQL."""
    _conn = get_db_connection(timeout=4)
    if _conn is not None:
        try:
            _cur = _conn.cursor()
            _cur.execute(
                """SELECT upload_id, filename, total_assets, critical_count, high_count,
                          medium_count, healthy_count, avg_probability, avg_latency_ms,
                          avg_packet_loss_pct, uploaded_at
                   FROM batch_uploads
                   ORDER BY uploaded_at DESC
                   LIMIT %s;""",
                (limit,),
            )
            rows = _cur.fetchall()
            _cur.close()
            _conn.close()
            return {
                "source": "postgresql",
                "uploads": [
                    {
                        "upload_id": r[0],
                        "filename": r[1],
                        "total_assets": int(r[2] or 0),
                        "critical_count": int(r[3] or 0),
                        "high_count": int(r[4] or 0),
                        "medium_count": int(r[5] or 0),
                        "healthy_count": int(r[6] or 0),
                        "avg_probability": float(r[7] or 0.0),
                        "avg_latency_ms": float(r[8] or 0.0),
                        "avg_packet_loss_pct": float(r[9] or 0.0),
                        "uploaded_at": _format_ts_str(r[10]),
                    }
                    for r in rows
                ],
            }
        except Exception as _be:
            print(f"[BATCH-UPLOADS] DB list note: {_be}")

    return {
        "source": "memory",
        "uploads": [
            {k: v for k, v in u.items() if k not in ("summary", "processed_assets")}
            for u in SAVED_BATCH_UPLOADS[:limit]
        ],
    }


@app.get("/api/batch-uploads/{upload_id}")
async def get_batch_upload_detail(upload_id: str):
    """Fetch full scored results of a saved batch dataset from PostgreSQL."""
    _conn = get_db_connection(timeout=4)
    if _conn is not None:
        try:
            _cur = _conn.cursor()
            _cur.execute(
                """SELECT upload_id, filename, total_assets, critical_count, high_count,
                          medium_count, healthy_count, avg_probability, avg_latency_ms,
                          avg_packet_loss_pct, summary_json, results_json, uploaded_at
                   FROM batch_uploads
                   WHERE upload_id = %s;""",
                (upload_id,),
            )
            r = _cur.fetchone()
            _cur.close()
            _conn.close()
            if r is not None:
                summary_obj = r[10] if isinstance(r[10], dict) else (json.loads(r[10]) if r[10] else {
                    "total_assets": int(r[2] or 0),
                    "critical": int(r[3] or 0),
                    "high": int(r[4] or 0),
                    "medium": int(r[5] or 0),
                    "healthy": int(r[6] or 0),
                    "avg_probability": float(r[7] or 0.0),
                    "avg_latency_ms": float(r[8] or 0.0),
                    "avg_packet_loss_pct": float(r[9] or 0.0),
                })
                processed = r[11] if isinstance(r[11], list) else (json.loads(r[11]) if r[11] else [])
                return {
                    "success": True,
                    "upload_id": r[0],
                    "filename": r[1],
                    "total_assets": int(r[2] or 0),
                    "uploaded_at": _format_ts_str(r[12]),
                    "persisted_to_db": True,
                    "summary": summary_obj,
                    "processed_assets": processed,
                }
        except Exception as _be:
            print(f"[BATCH-UPLOADS] DB fetch note: {_be}")

    for u in SAVED_BATCH_UPLOADS:
        if u["upload_id"] == upload_id and "processed_assets" in u:
            return {
                "success": True,
                "upload_id": u["upload_id"],
                "filename": u["filename"],
                "total_assets": u["total_assets"],
                "uploaded_at": u["uploaded_at"],
                "persisted_to_db": False,
                "summary": u.get("summary") or {
                    "total_assets": u["total_assets"],
                    "critical": u["critical_count"],
                    "high": u["high_count"],
                    "medium": u["medium_count"],
                    "healthy": u["healthy_count"],
                    "avg_probability": u["avg_probability"],
                    "avg_latency_ms": u["avg_latency_ms"],
                    "avg_packet_loss_pct": u["avg_packet_loss_pct"],
                },
                "processed_assets": u["processed_assets"],
            }

    raise HTTPException(status_code=404, detail=f"Batch upload {upload_id} not found or has no stored rows.")


@app.delete("/api/batch-uploads/{upload_id}")
async def delete_batch_upload(upload_id: str):
    """Delete a saved batch dataset evaluation and its fleet assets from PostgreSQL."""
    global SAVED_BATCH_UPLOADS
    SAVED_BATCH_UPLOADS = [u for u in SAVED_BATCH_UPLOADS if u["upload_id"] != upload_id]
    _conn = get_db_connection(timeout=4)
    remove_batch_assets_from_fleet(upload_id, conn=_conn)
    if _conn is not None:
        try:
            _cur = _conn.cursor()
            _cur.execute("DELETE FROM batch_uploads WHERE upload_id = %s;", (upload_id,))
            _conn.commit()
            _cur.close()
            _conn.close()
        except Exception as _be:
            print(f"[BATCH-UPLOADS] DB delete note: {_be}")
    return {"success": True, "upload_id": upload_id}


@app.get("/api/batch-template")
async def get_batch_template():
    return Response(
        content=SAMPLE_BATCH_CSV.strip(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=nexusnet_batch_telemetry_template.csv"}
    )


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    host = os.getenv("HOST", "0.0.0.0")
    uvicorn.run(app, host=host, port=port)
