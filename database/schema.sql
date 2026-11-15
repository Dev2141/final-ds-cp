-- =============================================================================
-- NEXUSNET PostgreSQL Master Database Schema (Supabase / Managed PostgreSQL)
-- =============================================================================

-- 1. Master Network Assets Registry
CREATE TABLE IF NOT EXISTS assets (
    asset_id VARCHAR(50) PRIMARY KEY,
    asset_type VARCHAR(100),
    continent VARCHAR(100),
    country VARCHAR(100),
    city VARCHAR(100),
    region VARCHAR(50),
    latitude NUMERIC(10, 6),
    longitude NUMERIC(10, 6),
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
);

CREATE INDEX IF NOT EXISTS idx_assets_region ON assets(region);
CREATE INDEX IF NOT EXISTS idx_assets_type ON assets(asset_type);
CREATE INDEX IF NOT EXISTS idx_assets_city ON assets(city);

-- 2. Operator Intelligence & AI Predictions
CREATE TABLE IF NOT EXISTS operator_intelligence (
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
    priority_score NUMERIC(8, 2),
    demonstration_status VARCHAR(100),
    explanation_text TEXT,
    investigation_checklist TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_intel_asset_id ON operator_intelligence(asset_id);
CREATE INDEX IF NOT EXISTS idx_intel_probability ON operator_intelligence(predicted_probability DESC);
CREATE INDEX IF NOT EXISTS idx_intel_risk ON operator_intelligence(risk_level);
CREATE INDEX IF NOT EXISTS idx_intel_urgency ON operator_intelligence(recommended_urgency);

-- 3. Telemetry Time-Series & Historical Audits
CREATE TABLE IF NOT EXISTS sample_asset_histories (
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
    priority_score NUMERIC(8, 2),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_history_asset_timestamp ON sample_asset_histories(asset_id, timestamp);

-- 4. Operator Action Tickets & Workflow Logs
CREATE TABLE IF NOT EXISTS action_tickets (
    ticket_id VARCHAR(100) PRIMARY KEY,
    asset_id VARCHAR(50) NOT NULL,
    action_type VARCHAR(100) NOT NULL,
    urgency VARCHAR(50),
    probability NUMERIC(6, 4),
    note TEXT,
    status VARCHAR(50) DEFAULT 'open',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_action_asset ON action_tickets(asset_id);
CREATE INDEX IF NOT EXISTS idx_action_status ON action_tickets(status);

-- 5. Batch Uploads Audit Registry
CREATE TABLE IF NOT EXISTS batch_uploads (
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
    uploaded_at TIMESTAMPTZ DEFAULT NOW()
);
