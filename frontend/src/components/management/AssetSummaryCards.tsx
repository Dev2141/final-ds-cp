import React from 'react';
import { AssetItem } from '../../types/intelligence';
import { Server, Activity, RadioTower, AlertTriangle, ShieldAlert } from 'lucide-react';

interface AssetSummaryCardsProps {
  assets: AssetItem[];
  totalCatalogCount?: number;
}

export const AssetSummaryCards: React.FC<AssetSummaryCardsProps> = ({
  assets,
  totalCatalogCount,
}) => {
  const withTelemetry = assets.filter((a) => a.has_telemetry !== false).length;
  const withoutTelemetry = assets.filter((a) => a.has_telemetry === false).length;

  const criticalCount = assets.filter(
    (a) =>
      a.risk_level === 'Critical' ||
      a.status === 'Critical' ||
      (a.latest_probability != null && a.latest_probability >= 0.70)
  ).length;

  const highRiskCount = assets.filter(
    (a) =>
      (a.risk_level === 'High' ||
        (a.latest_probability != null && a.latest_probability >= 0.50)) &&
      !(
        a.risk_level === 'Critical' ||
        a.status === 'Critical' ||
        (a.latest_probability != null && a.latest_probability >= 0.70)
      )
  ).length;

  const cards = [
    {
      label: 'Total Assets',
      count: assets.length,
      subtext: totalCatalogCount ? `of ${totalCatalogCount} global nodes` : 'In current view',
      color: 'text-slate-900',
      badgeBg: 'bg-slate-100 text-slate-700',
      icon: <Server className="w-4 h-4 text-slate-600" />,
      accentBorder: 'border-l-slate-400',
    },
    {
      label: 'Telemetry Active',
      count: withTelemetry,
      subtext: 'Streaming observations',
      color: 'text-emerald-700',
      badgeBg: 'bg-emerald-50 text-emerald-700',
      icon: <Activity className="w-4 h-4 text-emerald-600" />,
      accentBorder: 'border-l-emerald-500',
    },
    {
      label: 'No Telemetry Yet',
      count: withoutTelemetry,
      subtext: 'Pending next telemetry cycle',
      color: withoutTelemetry > 0 ? 'text-amber-700' : 'text-slate-700',
      badgeBg: 'bg-amber-50 text-amber-700',
      icon: <RadioTower className="w-4 h-4 text-amber-600" />,
      accentBorder: 'border-l-amber-500',
    },
    {
      label: 'High-Risk Nodes',
      count: highRiskCount,
      subtext: 'Prob ≥ 50% degradation',
      color: 'text-orange-600',
      badgeBg: 'bg-orange-50 text-orange-700',
      icon: <AlertTriangle className="w-4 h-4 text-orange-500" />,
      accentBorder: 'border-l-orange-500',
    },
    {
      label: 'Critical Priority',
      count: criticalCount,
      subtext: 'Prob ≥ 70% or Critical Status',
      color: 'text-rose-600',
      badgeBg: 'bg-rose-50 text-rose-700',
      icon: <ShieldAlert className="w-4 h-4 text-rose-500" />,
      accentBorder: 'border-l-rose-500',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {cards.map((c) => (
        <div
          key={c.label}
          className={`bg-white rounded-[20px] p-4 border border-slate-200/80 shadow-sm flex flex-col justify-between gap-2.5 transition-all hover:shadow-md border-l-4 ${c.accentBorder}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {c.label}
            </span>
            <div className="p-1.5 rounded-xl bg-slate-50 border border-slate-100">
              {c.icon}
            </div>
          </div>
          <div>
            <div className={`text-2xl font-black font-mono tracking-tight ${c.color}`}>
              {c.count.toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5 truncate font-sans">
              {c.subtext}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
