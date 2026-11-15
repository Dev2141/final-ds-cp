import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Users,
  Cpu,
  Radio,
  Signal,
  Globe,
  Navigation,
} from 'lucide-react';
import { AssetDetailResponse } from '../../types/intelligence';
import { RiskBadge } from '../common/RiskBadge';
import { UrgencyBadge } from '../common/UrgencyBadge';
import { useIntelligence } from '../../context/IntelligenceContext';

interface AssetIdentityHeaderProps {
  data: AssetDetailResponse;
  onCreateTask: () => void;
  onAddWatchlist: () => void;
  actionLoading: boolean;
}

const MODE_THRESHOLD: Record<string, string> = {
  surveillance: 'τ ≥ 0.35',
  balanced: 'τ ≥ 0.50',
  dispatch: 'τ ≥ 0.55',
};

const ASSET_TYPE_ICON: Record<string, React.ReactNode> = {
  'Macro Cell Tower': <Radio className="w-6 h-6" />,
  'Base Station': <Signal className="w-6 h-6" />,
  'Small Cell': <Cpu className="w-6 h-6" />,
  'Network Gateway': <Globe className="w-6 h-6" />,
};

export const AssetIdentityHeader: React.FC<AssetIdentityHeaderProps> = ({
  data,
  onCreateTask,
  onAddWatchlist,
  actionLoading,
}) => {
  const { operatingMode } = useIntelligence();
  const obs = data.latest_observation;

  const riskLevel = obs?.Risk_Level ?? 'Low';
  const urgency = obs?.Recommended_Urgency ?? 'Low';
  const probability = obs?.Predicted_Probability ?? 0;
  const opSeverity = obs?.Operational_Severity_Score ?? 0;

  // Determine status label from risk + probability
  const statusLabel =
    riskLevel === 'Critical'
      ? 'Critical Risk'
      : riskLevel === 'High'
      ? 'Elevated Risk'
      : riskLevel === 'Medium'
      ? 'Moderate Risk'
      : 'Nominal';

  const statusColors: Record<string, string> = {
    Critical: 'bg-rose-50 text-rose-700 border-rose-200',
    High: 'bg-orange-50 text-orange-700 border-orange-200',
    Medium: 'bg-amber-50 text-amber-700 border-amber-200',
    Low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
  const statusColor = statusColors[riskLevel] ?? statusColors['Low'];

  const iconBg =
    riskLevel === 'Critical'
      ? 'from-rose-100 to-rose-50 border-rose-200/60 text-rose-600'
      : riskLevel === 'High'
      ? 'from-orange-100 to-orange-50 border-orange-200/60 text-orange-600'
      : 'from-purple-100 to-indigo-50 border-purple-200/60 text-purple-700';

  return (
    <div className="flex flex-col gap-5">
      {/* Back nav */}
      <div className="flex items-center justify-between">
        <Link
          to="/work-queue"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-purple-600 transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          Back to Work Queue
        </Link>
        <span className="font-mono text-[11px] text-slate-400 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
          {operatingMode} mode · {MODE_THRESHOLD[operatingMode]}
        </span>
      </div>

      {/* Identity card */}
      <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-sm overflow-hidden">
        {/* Top accent bar — colored by risk */}
        <div
          className={`h-1 w-full ${
            riskLevel === 'Critical'
              ? 'bg-gradient-to-r from-rose-500 to-rose-400'
              : riskLevel === 'High'
              ? 'bg-gradient-to-r from-orange-500 to-amber-400'
              : riskLevel === 'Medium'
              ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
              : 'bg-gradient-to-r from-emerald-400 to-teal-300'
          }`}
        />

        <div className="p-6 md:p-8 flex flex-col gap-6">
          {/* Top row: identity + actions */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            {/* Left: icon + name */}
            <div className="flex items-center gap-4">
              <div
                className={`w-14 h-14 rounded-2xl bg-gradient-to-tr ${iconBg} border flex items-center justify-center shrink-0`}
              >
                {ASSET_TYPE_ICON[data.asset_type] ?? <Radio className="w-6 h-6" />}
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-2xl font-extrabold text-slate-900 font-mono tracking-tight">
                    {data.asset_id}
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                    {data.technology}
                  </span>
                  <RiskBadge level={riskLevel} size="md" />
                </div>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {data.asset_type}
                  {data.city ? ` · ${data.city}` : ''}
                  {data.country ? `, ${data.country}` : ''}
                  {` · ${data.continent}`}
                </p>
              </div>
            </div>

            {/* Right: action buttons */}
            <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
              <button
                onClick={onAddWatchlist}
                disabled={actionLoading}
                className="px-4 py-2 rounded-full border border-slate-200 hover:bg-slate-50 hover:border-blue-200 hover:text-blue-700 text-slate-700 font-medium text-xs transition-all disabled:opacity-50"
              >
                Add to Watchlist
              </button>
              <button
                onClick={onCreateTask}
                disabled={actionLoading}
                className="px-5 py-2 rounded-full bg-slate-900 hover:bg-purple-700 text-white font-semibold text-xs shadow-sm transition-all disabled:opacity-50"
              >
                Create Investigation Task
              </button>
            </div>
          </div>

          {/* Identity metadata grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {/* Status */}
            <div className="bg-slate-50 rounded-[18px] p-3 border border-slate-100 flex flex-col gap-1">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                Operational Status
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border self-start ${statusColor}`}
              >
                {statusLabel}
              </span>
            </div>

            {/* Degradation probability */}
            <div className="bg-slate-50 rounded-[18px] p-3 border border-slate-100 flex flex-col gap-1">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                Degradation Prob.
              </span>
              <span className="font-mono font-black text-lg text-slate-900">
                {(probability * 100).toFixed(1)}%
              </span>
            </div>

            {/* Op. severity */}
            <div className="bg-slate-50 rounded-[18px] p-3 border border-slate-100 flex flex-col gap-1">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                Op. Severity Score
              </span>
              <span className="font-mono font-black text-lg text-purple-700">
                {opSeverity.toFixed(3)}
              </span>
            </div>

            {/* Urgency */}
            <div className="bg-slate-50 rounded-[18px] p-3 border border-slate-100 flex flex-col gap-1">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                Urgency
              </span>
              <UrgencyBadge urgency={urgency} size="sm" showIcon />
            </div>

            {/* Connected users */}
            <div className="bg-slate-50 rounded-[18px] p-3 border border-slate-100 flex flex-col gap-1">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                Connected Users
              </span>
              <span className="font-mono font-bold text-base text-slate-900 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                {(obs?.Connected_Users ?? data.connected_user_capacity).toLocaleString()}
              </span>
            </div>

            {/* Coordinates */}
            <div className="bg-slate-50 rounded-[18px] p-3 border border-slate-100 flex flex-col gap-1">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                Coordinates
              </span>
              <span className="font-mono text-[10px] text-slate-700 flex items-center gap-1">
                <Navigation className="w-3 h-3 text-slate-400" />
                {data.latitude.toFixed(4)}, {data.longitude.toFixed(4)}
              </span>
            </div>
          </div>

          {/* Timestamp */}
          {obs?.Timestamp && (
            <div className="flex items-center gap-2 text-[11px] text-slate-400 border-t border-slate-100 pt-4">
              <MapPin className="w-3.5 h-3.5" />
              <span>
                Latest telemetry observation:{' '}
                <span className="font-mono text-slate-600">{obs.Timestamp}</span>
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
