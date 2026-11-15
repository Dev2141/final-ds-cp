import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AssetType,
  TechnologyGeneration,
  Continent,
  CreateAssetPayload,
  CreateAssetResponse,
  AssetItem,
} from '../../types/intelligence';
import { createAsset } from '../../api/client';
import {
  X,
  Plus,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Server,
  Sparkles,
  RotateCcw,
  ArrowRight,
  TrendingUp,
  ShieldAlert,
  ClipboardList,
} from 'lucide-react';

interface AddAssetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAssetCreated: (newAsset: AssetItem) => void;
  existingCount: number;
}

const ASSET_TYPES: AssetType[] = [
  'Macro Cell Tower',
  'Base Station',
  'Small Cell',
  'Network Gateway',
];

const TECHNOLOGIES: TechnologyGeneration[] = ['5G NR', '4G LTE'];

const CONTINENTS: Continent[] = [
  'Asia',
  'Europe',
  'North America',
  'Africa',
  'South America',
  'Oceania',
];

type PresetKey = 'healthy' | 'congestion' | 'backhaul';

interface ScenarioPreset {
  key: PresetKey;
  label: string;
  description: string;
  values: {
    signal: string;
    latency: string;
    loss: string;
    throughput: string;
    users: string;
    trafficLoad: string;
    callDropRate: string;
    utilization: string;
  };
}

const SCENARIOS: ScenarioPreset[] = [
  {
    key: 'healthy',
    label: 'Healthy Site',
    description: 'Normal operating conditions within expected SLA ranges.',
    values: {
      signal: '-75',
      latency: '42',
      loss: '0.6',
      throughput: '720',
      users: '6500',
      trafficLoad: '52',
      callDropRate: '0.5',
      utilization: '58',
    },
  },
  {
    key: 'congestion',
    label: 'Congestion Risk',
    description: 'High subscriber demand and resource pressure.',
    values: {
      signal: '-78',
      latency: '96',
      loss: '2.4',
      throughput: '320',
      users: '9400',
      trafficLoad: '86',
      callDropRate: '1.8',
      utilization: '84',
    },
  },
  {
    key: 'backhaul',
    label: 'Critical Backhaul Issue',
    description: 'Severe packet loss and transport degradation.',
    values: {
      signal: '-76',
      latency: '138',
      loss: '5.6',
      throughput: '165',
      users: '8900',
      trafficLoad: '61',
      callDropRate: '2.2',
      utilization: '57',
    },
  },
];

export const AddAssetModal: React.FC<AddAssetModalProps> = ({
  isOpen,
  onClose,
  onAssetCreated,
  existingCount,
}) => {
  const navigate = useNavigate();
  const nextIdNumber = String(existingCount + 1).padStart(5, '0');

  // Form State - Identity & Deployment
  const [assetId, setAssetId] = useState(`NEX-${nextIdNumber}`);
  const [assetName, setAssetName] = useState('');
  const [assetType, setAssetType] = useState<AssetType>('Macro Cell Tower');
  const [technology, setTechnology] = useState<TechnologyGeneration>('5G NR');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [continent, setContinent] = useState<Continent>('Europe');
  const [region, setRegion] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [timezone, setTimezone] = useState('UTC');
  const [maxUsers, setMaxUsers] = useState('8000');
  const [criticalityWeight, setCriticalityWeight] = useState('1.0');

  // Form State - Optional Initial Telemetry Observation
  const [selectedPreset, setSelectedPreset] = useState<PresetKey | null>(null);
  const [telemetrySignal, setTelemetrySignal] = useState('');
  const [telemetryLatency, setTelemetryLatency] = useState('');
  const [telemetryLoss, setTelemetryLoss] = useState('');
  const [telemetryThroughput, setTelemetryThroughput] = useState('');
  const [telemetryUsers, setTelemetryUsers] = useState('');
  const [telemetryTrafficLoad, setTelemetryTrafficLoad] = useState('');
  const [telemetryCallDropRate, setTelemetryCallDropRate] = useState('');
  const [telemetryUtilization, setTelemetryUtilization] = useState('');

  // UI status
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [creationResult, setCreationResult] = useState<CreateAssetResponse | null>(null);

  if (!isOpen) return null;

  const handleApplyPreset = (preset: ScenarioPreset) => {
    setSelectedPreset(preset.key);
    setTelemetrySignal(preset.values.signal);
    setTelemetryLatency(preset.values.latency);
    setTelemetryLoss(preset.values.loss);
    setTelemetryThroughput(preset.values.throughput);
    setTelemetryUsers(preset.values.users);
    setTelemetryTrafficLoad(preset.values.trafficLoad);
    setTelemetryCallDropRate(preset.values.callDropRate);
    setTelemetryUtilization(preset.values.utilization);
  };

  const handleClearTelemetry = () => {
    setSelectedPreset(null);
    setTelemetrySignal('');
    setTelemetryLatency('');
    setTelemetryLoss('');
    setTelemetryThroughput('');
    setTelemetryUsers('');
    setTelemetryTrafficLoad('');
    setTelemetryCallDropRate('');
    setTelemetryUtilization('');
  };

  const isTelemetryEntered =
    telemetryLatency.trim() !== '' ||
    telemetryLoss.trim() !== '' ||
    telemetryUtilization.trim() !== '' ||
    telemetryTrafficLoad.trim() !== '' ||
    selectedPreset !== null;

  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (!assetId.trim()) errs.assetId = 'Asset ID is required.';
    if (!city.trim()) errs.city = 'City is required.';
    if (!country.trim()) errs.country = 'Country is required.';
    if (!region.trim()) errs.region = 'Region code or name is required.';

    const latNum = parseFloat(latitude);
    if (!latitude.trim() || isNaN(latNum) || latNum < -90 || latNum > 90) {
      errs.latitude = 'Latitude must be between -90 and 90.';
    }

    const lngNum = parseFloat(longitude);
    if (!longitude.trim() || isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
      errs.longitude = 'Longitude must be between -180 and 180.';
    }

    const usersNum = parseInt(maxUsers, 10);
    if (!maxUsers.trim() || isNaN(usersNum) || usersNum <= 0) {
      errs.maxUsers = 'Maximum connected users must be a positive integer.';
    }

    const weightNum = parseFloat(criticalityWeight);
    if (!criticalityWeight.trim() || isNaN(weightNum) || weightNum <= 0) {
      errs.criticalityWeight = 'Criticality weight must be a positive number.';
    }

    // Telemetry validation if partially entered
    if (isTelemetryEntered) {
      if (telemetryLatency.trim() && isNaN(parseFloat(telemetryLatency))) {
        errs.telemetryLatency = 'Latency must be a number.';
      }
      if (telemetryLoss.trim() && isNaN(parseFloat(telemetryLoss))) {
        errs.telemetryLoss = 'Packet loss must be a number.';
      }
      if (telemetryTrafficLoad.trim() && isNaN(parseFloat(telemetryTrafficLoad))) {
        errs.telemetryTrafficLoad = 'Traffic load must be a number.';
      }
      if (telemetryUtilization.trim() && isNaN(parseFloat(telemetryUtilization))) {
        errs.telemetryUtilization = 'Resource utilization must be a number.';
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    const payload: CreateAssetPayload = {
      asset_id: assetId.trim().toUpperCase(),
      asset_name: assetName.trim() || `${city.trim()} ${assetType}`,
      asset_type: assetType,
      technology: technology,
      continent: continent,
      region: region.trim(),
      city: city.trim(),
      country: country.trim(),
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      local_timezone: timezone.trim(),
      timezone: timezone.trim(),
      connected_user_capacity: parseInt(maxUsers, 10),
      max_connected_users: parseInt(maxUsers, 10),
      criticality_level:
        parseFloat(criticalityWeight) >= 2.0
          ? 'Critical'
          : parseFloat(criticalityWeight) >= 1.5
          ? 'High'
          : parseFloat(criticalityWeight) >= 1.0
          ? 'Medium'
          : 'Standard',
      criticality_weight: parseFloat(criticalityWeight),
    };

    if (isTelemetryEntered) {
      payload.signal_strength_dbm = telemetrySignal.trim() ? parseFloat(telemetrySignal) : -75.0;
      payload.latency_ms = telemetryLatency.trim() ? parseFloat(telemetryLatency) : 45.0;
      payload.packet_loss_pct = telemetryLoss.trim() ? parseFloat(telemetryLoss) : 0.5;
      payload.throughput_mbps = telemetryThroughput.trim() ? parseFloat(telemetryThroughput) : 500.0;
      payload.connected_users = telemetryUsers.trim()
        ? parseInt(telemetryUsers, 10)
        : parseInt(maxUsers, 10);
      payload.traffic_load_pct = telemetryTrafficLoad.trim() ? parseFloat(telemetryTrafficLoad) : 50.0;
      payload.call_drop_rate_pct = telemetryCallDropRate.trim() ? parseFloat(telemetryCallDropRate) : 0.5;
      payload.resource_utilization_pct = telemetryUtilization.trim()
        ? parseFloat(telemetryUtilization)
        : 50.0;
    }

    try {
      const response = await createAsset(payload);

      // Notify parent page
      const safeCreatedAsset: AssetItem = {
        asset_id: payload.asset_id,
        asset_name: payload.asset_name,
        asset_type: payload.asset_type,
        technology: payload.technology,
        continent: payload.continent,
        region: payload.region,
        city: payload.city,
        country: payload.country,
        latitude: payload.latitude,
        longitude: payload.longitude,
        connected_users: response.connected_users || payload.connected_user_capacity || 0,
        criticality_weight: payload.criticality_weight || 1.0,
        has_telemetry: response.has_telemetry,
        status: (() => {
          if (!response.has_telemetry) return 'No Telemetry Yet' as const;
          const prob = response.predicted_probability ?? 0;
          if (prob >= 0.70) return 'Critical' as const;
          if (prob >= 0.35) return 'Watchlist' as const;
          return 'Nominal' as const;
        })(),
        latest_probability: response.predicted_probability ?? null,
        risk_level: response.risk_level ?? null,
        urgency: response.recommended_urgency ?? null,
        priority_score: response.priority_score ?? null,
      };

      onAssetCreated(safeCreatedAsset);
      setCreationResult(response);
    } catch (err: any) {
      setSubmitError(
        err.message ||
          'Failed to provision asset. Ensure FastAPI backend is running at http://localhost:8000.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputStyle = (hasErr: boolean) =>
    `w-full px-3.5 py-2 text-xs bg-slate-50 border rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all ${
      hasErr ? 'border-rose-300 bg-rose-50/20' : 'border-slate-200'
    }`;

  const selectStyle =
    'w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all cursor-pointer';

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/40 backdrop-blur-sm animate-page-transition"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="bg-white rounded-t-[28px] sm:rounded-[28px] border border-slate-200/80 shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Fixed Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-purple-50 border border-purple-200/60 flex items-center justify-center text-purple-700 shrink-0">
              <Server className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 font-sans">
                {creationResult ? 'Asset Provisioning Complete' : 'Provision New Network Asset'}
              </h2>
              <p className="text-[11px] text-slate-500 font-sans">
                {creationResult
                  ? 'Registration and evaluation completed successfully'
                  : 'Register a new physical or virtual node to catalog'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* ── Screen A: Provisioning Success Completion Screen ─────────────── */}
        {creationResult ? (
          <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-5">
            {creationResult.has_telemetry ? (
              <>
                {/* Simulated observation confirmation header */}
                <div className="p-4 bg-purple-50/70 border border-purple-200/80 rounded-2xl flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-bold text-purple-950 uppercase tracking-wider font-sans">
                        Initial Simulated Observation Recorded
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-semibold bg-purple-200 text-purple-800">
                        DEMO READY
                      </span>
                    </div>
                    <p className="text-[11px] text-purple-800 mt-1">
                      Asset <strong className="font-mono">{creationResult.asset_id}</strong> (
                      {creationResult.asset_name}) was provisioned with simulated telemetry. Stage 3
                      HistGradientBoosting model inference was executed immediately.
                    </p>
                  </div>
                </div>

                {/* Immediate Prediction Highlights */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-sans">
                      Predicted Probability
                    </span>
                    <span className="text-base font-bold font-mono text-purple-700 mt-0.5 block">
                      {((creationResult.predicted_probability || 0) * 100).toFixed(1)}%
                    </span>
                    <span className="text-[10px] text-slate-500 font-sans">
                      Risk: {creationResult.risk_level || 'Low'}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-sans">
                      Priority Score
                    </span>
                    <span className="text-base font-bold font-mono text-slate-900 mt-0.5 block">
                      {(creationResult.priority_score || 0).toFixed(4)}
                    </span>
                    <span className="text-[10px] text-slate-500 font-sans">
                      Urgency: {creationResult.recommended_urgency || 'Low'}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-sans">
                      Operational Severity
                    </span>
                    <span className="text-base font-bold font-mono text-slate-900 mt-0.5 block">
                      {(creationResult.operational_severity_score || 0).toFixed(2)}
                    </span>
                    <span className="text-[10px] text-slate-500 font-sans">
                      Confidence: {creationResult.confidence_tier || 'Medium'}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-sans">
                      Pattern Category
                    </span>
                    <span className="text-xs font-semibold text-slate-800 mt-1 block truncate">
                      {(creationResult.likely_issue_category || 'Nominal').replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                {/* Work Queue Status Notice */}
                <div
                  className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs ${
                    creationResult.is_in_work_queue
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <TrendingUp
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      creationResult.is_in_work_queue ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  />
                  <div>
                    <strong>Work Queue Status: </strong>
                    <span>{creationResult.work_queue_status}</span>
                    {creationResult.is_in_work_queue && (
                      <p className="text-[11px] text-emerald-700 mt-0.5">
                        This node has been queued for operator triage based on calibrated operating mode thresholds.
                      </p>
                    )}
                  </div>
                </div>

                {/* Recommended Action */}
                {creationResult.recommended_action && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1 font-sans">
                      Recommended Operator Action
                    </span>
                    <p className="font-sans leading-relaxed">{creationResult.recommended_action}</p>
                  </div>
                )}
              </>
            ) : (
              /* Safe State Confirmation (No Telemetry) */
              <div className="p-8 flex flex-col items-center text-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 font-sans">
                  Asset Provisioned in Safe Initial State
                </h3>
                <p className="text-xs text-slate-500 max-w-md leading-relaxed font-sans">
                  Asset <strong className="font-mono text-slate-800">{creationResult.asset_id}</strong>{' '}
                  has been cataloged with status <strong>“No Telemetry Yet”</strong>. Telemetry ingestion
                  is pending the next scheduled collection cycle. No artificial degradation predictions
                  have been generated.
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 mt-auto">
              {creationResult.has_telemetry && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate('/work-queue');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer font-sans"
                  >
                    <ClipboardList className="w-3.5 h-3.5" />
                    <span>View Work Queue</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(`/assets/${encodeURIComponent(creationResult.asset_id)}`);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer font-sans"
                  >
                    <span>Open Asset Investigation</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer font-sans"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* ── Screen B: Provisioning Form with Optional Telemetry ───────── */
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-5">
            {submitError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Section 1: Identity & Classification */}
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2 font-sans">
                Identity & Type
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1 font-sans">
                    Asset ID *
                  </label>
                  <input
                    type="text"
                    value={assetId}
                    onChange={(e) => setAssetId(e.target.value)}
                    placeholder="e.g. NEX-00501"
                    className={inputStyle(!!errors.assetId) + ' font-mono font-bold'}
                  />
                  {errors.assetId && (
                    <span className="text-[10px] text-rose-500 mt-0.5 block">{errors.assetId}</span>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1 font-sans">
                    Asset Friendly Name
                  </label>
                  <input
                    type="text"
                    value={assetName}
                    onChange={(e) => setAssetName(e.target.value)}
                    placeholder="e.g. Central Station Tower"
                    className={inputStyle(false)}
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1 font-sans">
                    Asset Type *
                  </label>
                  <select
                    value={assetType}
                    onChange={(e) => setAssetType(e.target.value as AssetType)}
                    className={selectStyle}
                  >
                    {ASSET_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1 font-sans">
                    Technology *
                  </label>
                  <select
                    value={technology}
                    onChange={(e) => setTechnology(e.target.value as TechnologyGeneration)}
                    className={selectStyle}
                  >
                    {TECHNOLOGIES.map((tech) => (
                      <option key={tech} value={tech}>
                        {tech}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Geographic Deployment */}
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2 font-sans">
                Geographic Deployment
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1 font-sans">
                    City *
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Frankfurt"
                    className={inputStyle(!!errors.city)}
                  />
                  {errors.city && (
                    <span className="text-[10px] text-rose-500 mt-0.5 block">{errors.city}</span>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1 font-sans">
                    Country *
                  </label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="e.g. Germany"
                    className={inputStyle(!!errors.country)}
                  />
                  {errors.country && (
                    <span className="text-[10px] text-rose-500 mt-0.5 block">{errors.country}</span>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1 font-sans">
                    Continent *
                  </label>
                  <select
                    value={continent}
                    onChange={(e) => setContinent(e.target.value as Continent)}
                    className={selectStyle}
                  >
                    {CONTINENTS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1 font-sans">
                    Region Code *
                  </label>
                  <input
                    type="text"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder="e.g. EMEA"
                    className={inputStyle(!!errors.region) + ' font-mono'}
                  />
                  {errors.region && (
                    <span className="text-[10px] text-rose-500 mt-0.5 block">{errors.region}</span>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1 font-sans">
                    Latitude *
                  </label>
                  <input
                    type="text"
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    placeholder="e.g. 50.1109"
                    className={inputStyle(!!errors.latitude) + ' font-mono'}
                  />
                  {errors.latitude && (
                    <span className="text-[10px] text-rose-500 mt-0.5 block">{errors.latitude}</span>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1 font-sans">
                    Longitude *
                  </label>
                  <input
                    type="text"
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    placeholder="e.g. 8.6821"
                    className={inputStyle(!!errors.longitude) + ' font-mono'}
                  />
                  {errors.longitude && (
                    <span className="text-[10px] text-rose-500 mt-0.5 block">{errors.longitude}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Section 3: Operational Capacity */}
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2 font-sans">
                Operational Capacity
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1 font-sans">
                    Max Connected Users *
                  </label>
                  <input
                    type="number"
                    value={maxUsers}
                    onChange={(e) => setMaxUsers(e.target.value)}
                    placeholder="8000"
                    className={inputStyle(!!errors.maxUsers) + ' font-mono'}
                  />
                  {errors.maxUsers && (
                    <span className="text-[10px] text-rose-500 mt-0.5 block">{errors.maxUsers}</span>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1 font-sans">
                    Criticality Weight *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={criticalityWeight}
                    onChange={(e) => setCriticalityWeight(e.target.value)}
                    placeholder="1.0"
                    className={inputStyle(!!errors.criticalityWeight) + ' font-mono'}
                  />
                  {errors.criticalityWeight && (
                    <span className="text-[10px] text-rose-500 mt-0.5 block">
                      {errors.criticalityWeight}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Section 4: Initial Telemetry Observation (Optional) */}
            <div className="p-4 bg-purple-50/40 border border-purple-200/70 rounded-2xl flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                    <h3 className="text-xs font-bold text-slate-900 font-sans">
                      Initial Telemetry Observation
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-medium bg-purple-100 text-purple-700">
                      Optional
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 font-sans">
                    Optional — select a scenario or provide telemetry to generate an immediate simulated
                    first observation and model prediction.
                  </p>
                </div>
                {isTelemetryEntered && (
                  <button
                    type="button"
                    onClick={handleClearTelemetry}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 hover:text-purple-900 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              {/* Scenario Preset Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {SCENARIOS.map((sc) => {
                  const isSelected = selectedPreset === sc.key;
                  return (
                    <button
                      key={sc.key}
                      type="button"
                      onClick={() => handleApplyPreset(sc)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'bg-purple-100/70 border-purple-400 shadow-xs ring-1 ring-purple-300'
                          : 'bg-white border-slate-200 hover:border-purple-300 hover:bg-purple-50/30'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 font-sans">
                            {sc.label}
                          </span>
                          {isSelected && <span className="text-[10px] text-purple-700 font-mono">Active</span>}
                        </div>
                        <p className="text-[10px] text-slate-500 mt-1 leading-tight font-sans">
                          {sc.description}
                        </p>
                      </div>
                      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] font-mono text-slate-600">
                        <span>{sc.values.latency}ms</span>
                        <span>{sc.values.loss}% loss</span>
                        <span>{sc.values.utilization}% util</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* 8 Telemetry Input Fields */}
              <div className="mt-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2 font-sans">
                  Editable Observation Telemetry (8 Parameters)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-600 block mb-0.5 font-sans">
                      Signal Strength (dBm)
                    </label>
                    <input
                      type="number"
                      step="1"
                      value={telemetrySignal}
                      onChange={(e) => {
                        setTelemetrySignal(e.target.value);
                        setSelectedPreset(null);
                      }}
                      placeholder="-75"
                      className={inputStyle(false) + ' font-mono text-[11px] py-1.5'}
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-600 block mb-0.5 font-sans">
                      Latency (ms)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={telemetryLatency}
                      onChange={(e) => {
                        setTelemetryLatency(e.target.value);
                        setSelectedPreset(null);
                      }}
                      placeholder="42"
                      className={
                        inputStyle(!!errors.telemetryLatency) + ' font-mono text-[11px] py-1.5'
                      }
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-600 block mb-0.5 font-sans">
                      Packet Loss (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={telemetryLoss}
                      onChange={(e) => {
                        setTelemetryLoss(e.target.value);
                        setSelectedPreset(null);
                      }}
                      placeholder="0.6"
                      className={
                        inputStyle(!!errors.telemetryLoss) + ' font-mono text-[11px] py-1.5'
                      }
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-600 block mb-0.5 font-sans">
                      Throughput (Mbps)
                    </label>
                    <input
                      type="number"
                      step="1"
                      value={telemetryThroughput}
                      onChange={(e) => {
                        setTelemetryThroughput(e.target.value);
                        setSelectedPreset(null);
                      }}
                      placeholder="720"
                      className={inputStyle(false) + ' font-mono text-[11px] py-1.5'}
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-600 block mb-0.5 font-sans">
                      Connected Users
                    </label>
                    <input
                      type="number"
                      value={telemetryUsers}
                      onChange={(e) => {
                        setTelemetryUsers(e.target.value);
                        setSelectedPreset(null);
                      }}
                      placeholder="6500"
                      className={inputStyle(false) + ' font-mono text-[11px] py-1.5'}
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-600 block mb-0.5 font-sans">
                      Traffic Load (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={telemetryTrafficLoad}
                      onChange={(e) => {
                        setTelemetryTrafficLoad(e.target.value);
                        setSelectedPreset(null);
                      }}
                      placeholder="52"
                      className={
                        inputStyle(!!errors.telemetryTrafficLoad) + ' font-mono text-[11px] py-1.5'
                      }
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-600 block mb-0.5 font-sans">
                      Call Drop Rate (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={telemetryCallDropRate}
                      onChange={(e) => {
                        setTelemetryCallDropRate(e.target.value);
                        setSelectedPreset(null);
                      }}
                      placeholder="0.5"
                      className={inputStyle(false) + ' font-mono text-[11px] py-1.5'}
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-600 block mb-0.5 font-sans">
                      Resource Util (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={telemetryUtilization}
                      onChange={(e) => {
                        setTelemetryUtilization(e.target.value);
                        setSelectedPreset(null);
                      }}
                      placeholder="58"
                      className={
                        inputStyle(!!errors.telemetryUtilization) + ' font-mono text-[11px] py-1.5'
                      }
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Governance Policy Notice */}
            <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl text-[10px] text-slate-500 leading-relaxed font-sans">
              <strong className="text-slate-800">Governance Policy: </strong>
              If telemetry is omitted, asset is placed in a safe initial state with “No Telemetry Yet”.
              If initial telemetry is provided, Stage 3 machine learning inference evaluates an
              immediate simulated observation for demonstration.
            </div>

            {/* Fixed Footer Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 bg-white sticky bottom-0 -mb-4 -mx-6 px-6 pb-4">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer font-sans"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-slate-900 hover:bg-purple-700 disabled:bg-slate-300 text-white font-semibold text-xs shadow-sm transition-all cursor-pointer font-sans"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Provisioning Node...</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {isTelemetryEntered ? 'Provision with Telemetry' : 'Provision Node (Safe State)'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};