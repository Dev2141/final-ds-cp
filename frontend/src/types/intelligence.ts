/**
 * NEXUSNET Intelligence & Telemetry Type Definitions
 * Aligned strictly with Stage 2 & Stage 3 verified pipeline schemas.
 */

export type OperatingMode = 'surveillance' | 'balanced' | 'dispatch';

export type AssetType =
  | 'Macro Cell Tower'
  | 'Base Station'
  | 'Small Cell'
  | 'Network Gateway';

export type TechnologyGeneration = '5G NR' | '4G LTE';

export type RiskLevel = 'Critical' | 'High' | 'Medium' | 'Low';

export type UrgencyLevel = 'Critical' | 'High' | 'Medium' | 'Low';

export type ConfidenceLevel = 'Very High' | 'High' | 'Medium' | 'Low';

export type LikelyIssueCategory =
  | 'Congestion_Like_Pattern'
  | 'Radio_Coverage_Issue'
  | 'Backhaul_Degradation_Pattern'
  | 'Hardware_Resource_Stress_Pattern'
  | 'Packet_Loss_Degradation_Pattern'
  | 'Unusual_Telemetry_Pattern'
  | 'No_Immediate_Issue_Detected';

export type RecommendedActionCategory =
  | 'Capacity_Investigation'
  | 'Radio_Coverage_Investigation'
  | 'Backhaul_Investigation'
  | 'Hardware_Resource_Investigation'
  | 'Data_Quality_Review'
  | 'Monitor_For_Change'
  | 'No_Action_Required';

export type DemonstrationStatus =
  | 'Normal'
  | 'Incident_Active'
  | 'Watchlist'
  | 'Anomaly_Detected';

export type Continent =
  | 'Asia'
  | 'Europe'
  | 'North America'
  | 'Africa'
  | 'South America'
  | 'Oceania';

/**
 * Single observation telemetry record matching the 39-column operator intelligence output.
 */
export interface OperatorIntelligenceRecord {
  Asset_ID: string;
  Timestamp: string;
  Asset_Type: AssetType;
  Technology: TechnologyGeneration;
  Continent: Continent;
  Region: string;
  Is_Network_Gateway: number;
  Is_Local_Peak_Hour: number;
  Signal_Strength_dBm: number | null;
  Latency_ms: number;
  Packet_Loss_pct: number;
  Throughput_Mbps: number;
  Connected_Users: number;
  Traffic_Load_pct: number;
  Call_Drop_Rate_pct: number;
  Resource_Utilization_pct: number;
  Latency_ms_delta_1: number;
  Packet_Loss_pct_delta_1: number;
  Throughput_Mbps_delta_1: number;
  Resource_Utilization_pct_delta_1: number;
  Latency_ms_delta_24h: number;
  Packet_Loss_pct_delta_24h: number;
  Throughput_Mbps_delta_24h: number;
  Resource_Utilization_pct_delta_24h: number;
  Predicted_Probability: number;
  Risk_Level: RiskLevel;
  Confidence_Level: ConfidenceLevel;
  Surveillance_Mode_Flag: number;
  Balanced_Mode_Flag: number;
  Dispatch_Mode_Flag: number;
  Likely_Issue_Category: LikelyIssueCategory;
  Recommended_Action_Category: RecommendedActionCategory;
  Recommended_Action: string;
  Recommended_Urgency: UrgencyLevel;
  Operational_Severity_Score: number;
  Priority_Score: number;
  Demonstration_Status: DemonstrationStatus;
  Explanation_Text: string;
  Investigation_Checklist: string;
  is_simulated_initial_observation?: boolean;
}

/**
 * Item in the prioritized operator work queue.
 */
export interface WorkQueueItem {
  Work_Queue_Rank: number;
  Asset_ID: string;
  Timestamp: string;
  Asset_Type: AssetType;
  Region: string;
  Continent?: Continent | string;
  City?: string;
  Country?: string;
  Connected_Users: number;
  Predicted_Probability: number;
  Risk_Level: RiskLevel;
  Likely_Issue_Category: LikelyIssueCategory;
  Priority_Score: number;
  Recommended_Urgency: UrgencyLevel;
  Recommended_Action_Category: RecommendedActionCategory;
  Recommended_Action: string;
  Evidence_Summary: string;
  Investigation_Checklist: string;
  Ticket_Status?: 'Open' | 'Investigating' | 'Monitored' | 'Resolved';
  Network_Stress_Index?: number;
  Traffic_Load_pct?: number;
  Resource_Utilization_pct?: number;
  Packet_Loss_pct?: number;
  Call_Drop_Rate_pct?: number;
}

/**
 * Work Queue response from GET /api/work-queue?mode={mode}
 */
export interface WorkQueueResponse {
  mode: OperatingMode;
  threshold: number;
  total_flagged: number;
  alert_rate_pct: number;
  precision_pct: number;
  recall_pct: number;
  items: WorkQueueItem[];
}

/**
 * Top asset item for overview dashboard
 */
export interface OverviewTopAsset {
  rank: number;
  asset_id: string;
  asset_type: AssetType;
  location: string;
  region?: string;
  connected_users: number;
  predicted_probability: number;
  risk_level: RiskLevel;
  likely_issue_category: LikelyIssueCategory;
  urgency: UrgencyLevel;
  priority_score: number;
}

/**
 * Geographic marker for overview mini-map
 */
export interface OverviewMapMarker {
  asset_id: string;
  asset_type: AssetType;
  latitude: number;
  longitude: number;
  city?: string;
  country?: string;
  region?: string;
  risk_level: RiskLevel;
  urgency?: UrgencyLevel;
  predicted_probability: number;
  priority_score?: number;
  likely_issue?: LikelyIssueCategory;
  is_flagged?: boolean;
}

/**
 * Network Overview response from GET /api/network/overview
 */
export interface NetworkOverviewResponse {
  total_assets: number;
  healthy_assets: number;
  watchlist_assets: number;
  critical_assets: number;
  high_risk_assets?: number;
  investigation_required_assets?: number;
  active_incidents?: number;
  predicted_high_risk?: number;
  health_score_pct?: number;
  asset_type_breakdown?: Record<string, number> | Array<{ name: string; count: number; percentage?: number }>;
  technology_breakdown?: Record<string, number> | Array<{ name: string; count: number; percentage?: number }>;
  regional_breakdown?: Record<string, number> | Array<{ name: string; count: number; percentage?: number }>;
  operating_mode_counts: {
    surveillance: number;
    balanced: number;
    dispatch: number;
  };
  top_risky_assets?: OverviewTopAsset[];
  top_assets_by_mode?: Record<OperatingMode, OverviewTopAsset[]>;
  map_markers?: OverviewMapMarker[];
  map_markers_by_mode?: Record<OperatingMode, OverviewMapMarker[]>;
  recent_alerts?: Array<{
    asset_id: string;
    timestamp: string;
    asset_type: string;
    likely_issue: string;
    priority_score: number;
    urgency: UrgencyLevel;
  }>;
}

/**
 * Asset Detail response from GET /api/assets/{asset_id}
 */
export interface AssetDetailResponse {
  asset_id: string;
  asset_type: AssetType;
  technology: TechnologyGeneration;
  continent: Continent;
  region: string;
  latitude: number;
  longitude: number;
  city?: string;
  country?: string;
  connected_user_capacity: number;
  latest_observation: OperatorIntelligenceRecord;
  demonstration_overlay?: {
    is_incident_active: boolean;
    is_novel_anomaly: boolean;
    incident_severity?: string;
    demonstration_status: DemonstrationStatus;
  };
}

/**
 * Telemetry historical point from GET /api/assets/{asset_id}/history
 */
export interface TelemetryHistoryPoint {
  timestamp: string;
  reading_index: number;
  signal_strength_dbm: number | null;
  latency_ms: number;
  packet_loss_pct: number;
  throughput_mbps: number;
  connected_users: number;
  traffic_load_pct: number;
  call_drop_rate_pct: number;
  resource_utilization_pct: number;
  latency_delta_24h?: number;
  predicted_probability?: number;
  is_flagged?: boolean;
}

export interface AssetHistoryResponse {
  asset_id: string;
  readings_count: number;
  history: TelemetryHistoryPoint[];
}

/**
 * Map point from GET /api/map/assets?mode={mode}
 */
export interface MapAssetPoint {
  asset_id: string;
  asset_type: AssetType;
  technology: TechnologyGeneration;
  latitude: number;
  longitude: number;
  region: string;
  continent?: Continent | string;
  city?: string;
  country?: string;
  connected_users: number;
  predicted_probability: number;
  risk_level: RiskLevel;
  urgency: UrgencyLevel;
  priority_score: number;
  likely_issue: LikelyIssueCategory;
  recommended_action?: string;
  is_flagged_in_mode: boolean;
  has_telemetry: boolean;
}

export interface MapAssetsResponse {
  mode: OperatingMode;
  total_assets: number;
  flagged_assets: number;
  assets: MapAssetPoint[];
}

/**
 * Asset Inventory item from GET /api/assets
 */
export interface AssetItem {
  asset_id: string;
  asset_name?: string;
  asset_type: AssetType;
  technology: TechnologyGeneration;
  continent: Continent;
  region: string;
  city?: string;
  country?: string;
  latitude: number;
  longitude: number;
  connected_users: number;
  criticality_weight: number;
  has_telemetry: boolean;
  status: 'Nominal' | 'Watchlist' | 'Critical' | 'No Telemetry Yet';
  latest_probability?: number | null;
  risk_level?: RiskLevel | null;
  urgency?: UrgencyLevel | null;
  priority_score?: number | null;
  network_stress_index?: number | null;
  traffic_load_pct?: number;
  resource_utilization_pct?: number;
  packet_loss_pct?: number;
  call_drop_rate_pct?: number;
}

export interface AssetListResponse {
  total: number;
  page: number;
  page_size: number;
  assets: AssetItem[];
}

/**
 * Payload for POST /api/assets
 */
export interface CreateAssetPayload {
  asset_id: string;
  asset_name?: string;
  asset_type: AssetType;
  technology: TechnologyGeneration;
  continent: Continent;
  region: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  local_timezone?: string;
  timezone?: string;
  connected_user_capacity?: number;
  max_connected_users?: number;
  criticality_level?: 'Critical' | 'High' | 'Medium' | 'Standard';
  criticality_weight?: number;

  // Optional Initial Telemetry Observation fields
  signal_strength_dbm?: number;
  latency_ms?: number;
  packet_loss_pct?: number;
  throughput_mbps?: number;
  connected_users?: number;
  traffic_load_pct?: number;
  call_drop_rate_pct?: number;
  resource_utilization_pct?: number;
}

export interface CreateAssetResponse {
  status: 'success';
  asset_id: string;
  asset_name?: string;
  has_telemetry: boolean;
  message: string;
  predicted_probability?: number | null;
  risk_level?: RiskLevel | null;
  confidence_tier?: 'High' | 'Medium' | 'Low' | null;
  operational_severity_score?: number | null;
  priority_score?: number | null;
  likely_issue_category?: string | null;
  recommended_urgency?: UrgencyLevel | null;
  recommended_action?: string | null;
  investigation_checklist?: string | null;
  work_queue_status?: string;
  is_in_work_queue?: boolean;
  latest_observation?: OperatorIntelligenceRecord | null;
  [key: string]: any;
}

/**
 * Payload for POST /api/assets/{asset_id}/actions
 */
export interface AssetActionPayload {
  action_type: 'create_investigation_task' | 'add_to_watchlist' | 'mark_monitored' | 'mark_resolved';
  operator_notes: string;
  assigned_team?: string;
  priority_override?: UrgencyLevel;
}

export interface AssetActionResponse {
  status: 'success';
  ticket_id: string;
  asset_id: string;
  action_type: string;
  timestamp: string;
  message: string;
}

/**
 * Telemetry Diagnostic Sandbox POST /api/analyze-telemetry
 */
export interface TelemetryAnalysisPayload {
  latency_ms: number;
  packet_loss_pct: number;
  throughput_mbps: number;
  connected_users?: number;
  traffic_load_pct: number;
  call_drop_rate_pct?: number;
  resource_utilization_pct: number;
  signal_strength_dbm?: number | null;
  asset_type?: AssetType;
  technology?: TechnologyGeneration;
}

export interface TelemetryAnalysisResult {
  predicted_probability: number;
  risk_level: RiskLevel;
  confidence_level: ConfidenceLevel;
  likely_issue_category: LikelyIssueCategory;
  explanation: string;
  recommended_investigation_area: string;
  urgency: UrgencyLevel;
  priority_score: number;
  operational_severity_score?: number;
  investigation_checklist?: string;
  throughput_per_user_mbps?: number;
  signal_quality_pct?: number;
  network_stress_index?: number;
}

export interface ProcessedBatchAsset {
  asset_id: string;
  asset_type: string;
  technology: string;
  city: string;
  country: string;
  continent?: string;
  region?: string;
  latitude: number;
  longitude: number;
  connected_users: number;
  latency_ms: number;
  packet_loss_pct: number;
  throughput_mbps: number;
  traffic_load_pct: number;
  resource_utilization_pct: number;
  call_drop_rate_pct: number;
  signal_strength_dbm: number;
  throughput_per_user_mbps?: number;
  signal_quality_pct?: number;
  network_stress_index?: number;
  predicted_probability: number;
  risk_level: RiskLevel;
  urgency: UrgencyLevel;
  priority_score: number;
  operational_severity_score?: number;
  likely_issue_category: string;
  recommended_action: string;
  checklist?: string[];
}

export interface BatchUploadSummary {
  total_assets: number;
  critical: number;
  high: number;
  medium: number;
  healthy: number;
  avg_probability: number;
  avg_latency_ms: number;
  avg_packet_loss_pct: number;
}

export interface BatchUploadResponse {
  success: boolean;
  upload_id?: string;
  uploaded_at?: string;
  persisted_to_db?: boolean;
  filename: string;
  total_assets: number;
  summary: BatchUploadSummary;
  processed_assets: ProcessedBatchAsset[];
}

export interface SavedBatchUploadSummary {
  upload_id: string;
  filename: string;
  total_assets: number;
  critical_count: number;
  high_count: number;
  medium_count: number;
  healthy_count: number;
  avg_probability: number;
  avg_latency_ms: number;
  avg_packet_loss_pct: number;
  uploaded_at: string;
}

export interface SavedBatchUploadsListResponse {
  source: 'postgresql' | 'memory';
  uploads: SavedBatchUploadSummary[];
}
