import React from 'react';
import { Link } from 'react-router-dom';
import { MapAssetPoint } from '../../types/intelligence';
import { RiskBadge } from '../common/RiskBadge';
import { UrgencyBadge } from '../common/UrgencyBadge';
import {
  X,
  ArrowUpRight,
  MapPin,
  Users,
  Navigation,
  Radio,
  Signal,
  Cpu,
  Globe,
  AlertTriangle,
  Lightbulb,
} from 'lucide-react';

interface AssetDrawerProps {
  asset: MapAssetPoint | null;
  onClose: () => void;
}

const ISSUE_LABELS: Record<string, string> = {
  Congestion_Like_Pattern: 'Congestion Pattern',
  Radio_Coverage_Issue: 'Radio Coverage Issue',
  Backhaul_Degradation_Pattern: 'Backhaul Degradation',
  Hardware_Resource_Stress_Pattern: 'Hardware / Resource Stress',
  Packet_Loss_Degradation_Pattern: 'Packet Loss Degradation',
  Unusual_Telemetry_Pattern: 'Unusual Telemetry',
  No_Immediate_Issue_Detected: 'No Immediate Issue Detected',
};

const ASSET_TYPE_ICON: Record<string, React.ReactNode> = {
  'Macro Cell Tower': <Radio className="w-5 h-5 text-purple-600" />,
  'Base Station': <Signal className="w-5 h-5 text-indigo-600" />,
  'Small Cell': <Cpu className="w-5 h-5 text-blue-600" />,
  'Network Gateway': <Globe className="w-5 h-5 text-cyan-600" />,
};

export const AssetDrawer: React.FC<AssetDrawerProps> = ({ asset, onClose }) => {
  if (!asset) return null;

  const probabilityPct = (asset.predicted_probability * 100).toFixed(1);
  const isCritical =
    asset.risk_level === 'Critical' || asset.predicted_probability >= 0.70;

  return (
    <div className="fixed inset-y-0 right-0 z-[1000] w-full max-w-md bg-white/95 backdrop-blur-xl border-l border-slate-200 shadow-2xl flex flex-col justify-between overflow-y-auto animate-page-transition">
      {/* Header */}
      <div>
        <div className="p-6 border-b border-slate-100 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-50 to-indigo-50 border border-purple-200/60 flex items-center justify-center shrink-0">
              {ASSET_TYPE_ICON[asset.asset_type] ?? <Radio className="w-5 h-5 text-purple-600" />}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-extrabold text-xl text-slate-900 tracking-tight">
                  {asset.asset_id}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200 font-mono">
                  {asset.technology}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {asset.asset_type}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Close drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content body */}
        <div className="p-6 flex flex-col gap-5">
          {/* Status & Risk strip */}
          <div className="flex items-center justify-between gap-2 p-3 bg-slate-50 rounded-[18px] border border-slate-100">
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Risk Classification
              </span>
              <RiskBadge level={asset.risk_level} size="md" />
            </div>
            <div className="flex flex-col gap-0.5 items-end">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Recommended Urgency
              </span>
              <UrgencyBadge urgency={asset.urgency} size="sm" />
            </div>
          </div>

          {/* Degradation Probability & Priority Score */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 bg-slate-50 rounded-[18px] border border-slate-100 flex flex-col gap-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Degradation Prob.
              </span>
              <div className="flex items-baseline gap-1.5">
                <span
                  className={`font-mono text-2xl font-black ${
                    isCritical
                      ? 'text-rose-600'
                      : asset.predicted_probability >= 0.5
                      ? 'text-orange-600'
                      : 'text-slate-900'
                  }`}
                >
                  {probabilityPct}%
                </span>
              </div>
              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1">
                <div
                  className={`h-full rounded-full ${
                    isCritical
                      ? 'bg-rose-500'
                      : asset.predicted_probability >= 0.5
                      ? 'bg-orange-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min(100, asset.predicted_probability * 100)}%` }}
                />
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-[18px] border border-slate-100 flex flex-col gap-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Priority Score
              </span>
              <div className="font-mono text-2xl font-black text-purple-700">
                {asset.priority_score.toFixed(4)}
              </div>
              <span className="text-[10px] text-slate-400 font-mono">
                Work Queue metric
              </span>
            </div>
          </div>

          {/* Location & Infrastructure details */}
          <div className="bg-slate-50 rounded-[18px] p-4 border border-slate-100 flex flex-col gap-2.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Geographic & Capacity Telemetry
            </span>
            <div className="flex items-center gap-2 text-xs text-slate-700">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>
                <strong className="font-semibold text-slate-900">Location:</strong>{' '}
                {asset.city ? `${asset.city}, ` : ''}
                {asset.country ? `${asset.country} ` : ''}
                {asset.continent ? `(${asset.continent})` : `(${asset.region})`}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-700">
              <Navigation className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>
                <strong className="font-semibold text-slate-900">Coordinates:</strong>{' '}
                <span className="font-mono text-[11px] text-slate-600">
                  {asset.latitude.toFixed(4)}, {asset.longitude.toFixed(4)}
                </span>
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-700">
              <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>
                <strong className="font-semibold text-slate-900">Connected Users:</strong>{' '}
                <span className="font-mono text-[11px] text-slate-800 font-bold">
                  {asset.connected_users.toLocaleString()}
                </span>
              </span>
            </div>
          </div>

          {/* Likely Issue Category */}
          <div className="bg-amber-50/60 rounded-[18px] p-4 border border-amber-200/60 flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                Likely Issue Category
              </span>
            </div>
            <p className="text-xs font-semibold text-slate-900">
              {ISSUE_LABELS[asset.likely_issue] ?? asset.likely_issue.replace(/_/g, ' ')}
            </p>
            <p className="text-[10px] text-slate-500 leading-tight">
              Pattern-based assessment from telemetry features. Requires operator triage.
            </p>
          </div>

          {/* Recommended Investigation Area */}
          <div className="bg-purple-50/60 rounded-[18px] p-4 border border-purple-200/60 flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-purple-800">
              <Lightbulb className="w-4 h-4 text-purple-600" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700">
                Recommended Investigation Area
              </span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed font-sans">
              {asset.recommended_action ||
                'Review live telemetry history, examine baseline deltas, and cross-reference neighbor cells for coordinated capacity shifts.'}
            </p>
          </div>
        </div>
      </div>

      {/* Footer with primary CTA */}
      <div className="p-6 border-t border-slate-100 bg-slate-50/60 flex flex-col gap-2">
        <Link
          to={`/assets/${asset.asset_id}`}
          className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-slate-900 hover:bg-purple-700 text-white font-semibold text-xs transition-all shadow-md hover:shadow-lg cursor-pointer"
        >
          <span>Open Full Investigation</span>
          <ArrowUpRight className="w-4 h-4" />
        </Link>
        <p className="text-[10px] text-center text-slate-400">
          Access complete 8-KPI telemetry, 28-reading trend charts, and SOP checklist.
        </p>
      </div>
    </div>
  );
};
