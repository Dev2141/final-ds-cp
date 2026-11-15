import React from 'react';
import { MapAssetPoint } from '../../types/intelligence';
import { ShieldAlert, AlertTriangle, AlertCircle, CheckCircle2, Globe } from 'lucide-react';

interface MapSummaryCardsProps {
  assets: MapAssetPoint[];
  totalFleetCount?: number;
}

export const MapSummaryCards: React.FC<MapSummaryCardsProps> = ({ assets, totalFleetCount }) => {
  const criticalCount = assets.filter(
    (a) => a.risk_level === 'Critical' || (a.predicted_probability != null && a.predicted_probability >= 0.70)
  ).length;

  const highCount = assets.filter(
    (a) =>
      (a.risk_level === 'High' || (a.predicted_probability != null && a.predicted_probability >= 0.50)) &&
      !(a.risk_level === 'Critical' || (a.predicted_probability != null && a.predicted_probability >= 0.70))
  ).length;

  const mediumCount = assets.filter(
    (a) =>
      (a.risk_level === 'Medium' || (a.predicted_probability != null && a.predicted_probability >= 0.35)) &&
      !(a.risk_level === 'Critical' || (a.predicted_probability != null && a.predicted_probability >= 0.70)) &&
      !(a.risk_level === 'High' || (a.predicted_probability != null && a.predicted_probability >= 0.50))
  ).length;

  const nominalCount = assets.length - criticalCount - highCount - mediumCount;

  const cards = [
    {
      label: 'Visible on Map',
      count: assets.length,
      subtext: totalFleetCount ? `of ${totalFleetCount} total nodes` : 'Active map view',
      color: 'text-slate-900',
      badgeBg: 'bg-slate-100 text-slate-700 border-slate-200',
      icon: <Globe className="w-4 h-4 text-slate-500" />,
      accentBorder: 'border-l-slate-400',
    },
    {
      label: 'Critical Priority',
      count: criticalCount,
      subtext: 'Pulsing radar markers',
      color: 'text-rose-600',
      badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
      icon: <ShieldAlert className="w-4 h-4 text-rose-500" />,
      accentBorder: 'border-l-rose-500',
    },
    {
      label: 'High Risk',
      count: highCount,
      subtext: 'Elevated degradation risk',
      color: 'text-orange-600',
      badgeBg: 'bg-orange-50 text-orange-700 border-orange-200',
      icon: <AlertTriangle className="w-4 h-4 text-orange-500" />,
      accentBorder: 'border-l-orange-500',
    },
    {
      label: 'Medium Urgency',
      count: mediumCount,
      subtext: 'Watchlist surveillance',
      color: 'text-amber-600',
      badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: <AlertCircle className="w-4 h-4 text-amber-500" />,
      accentBorder: 'border-l-amber-500',
    },
    {
      label: 'Nominal Assets',
      count: Math.max(0, nominalCount),
      subtext: 'Operating within baseline',
      color: 'text-emerald-600',
      badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
      accentBorder: 'border-l-emerald-500',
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
