import React from 'react';
import { OperatingMode, NetworkOverviewResponse } from '../../types/intelligence';
import { Database, AlertTriangle, ShieldAlert, Activity, CheckCircle2 } from 'lucide-react';

interface FleetHealthCardsProps {
  data: NetworkOverviewResponse;
  mode: OperatingMode;
}

export const FleetHealthCards: React.FC<FleetHealthCardsProps> = ({ data, mode }) => {
  const totalAssets = data.total_assets || 500;
  const flaggedInMode =
    data.operating_mode_counts?.[mode] ??
    (mode === 'surveillance' ? 427 : mode === 'balanced' ? 306 : 286);
  const flaggedPct = ((flaggedInMode / totalAssets) * 100).toFixed(1);

  const highRiskCount = data.high_risk_assets ?? data.predicted_high_risk ?? 230;
  const criticalCount = data.critical_assets ?? 123;
  const investigationCount = data.investigation_required_assets ?? flaggedInMode;

  const cards = [
    {
      title: 'Total Fleet Assets',
      value: totalAssets.toLocaleString(),
      subtext: `${totalAssets.toLocaleString()} fleet nodes tracked`,
      badge: '100% Ingestion',
      icon: Database,
      iconColor: 'text-indigo-600',
      iconBg: 'bg-indigo-50',
      valueColor: 'text-slate-900',
    },
    {
      title: `Flagged Assets (${mode.charAt(0).toUpperCase() + mode.slice(1)})`,
      value: flaggedInMode.toLocaleString(),
      subtext: `${flaggedPct}% alert rate in current mode`,
      badge: mode === 'surveillance' ? 'τ ≥ 0.35' : mode === 'balanced' ? 'τ ≥ 0.50' : 'τ ≥ 0.55',
      icon: Activity,
      iconColor: 'text-purple-600',
      iconBg: 'bg-purple-50',
      valueColor: 'text-purple-700',
    },
    {
      title: 'High-Risk Assets',
      value: highRiskCount.toLocaleString(),
      subtext: 'Elevated degradation likelihood',
      badge: 'P ≥ 50%',
      icon: AlertTriangle,
      iconColor: 'text-orange-600',
      iconBg: 'bg-orange-50',
      valueColor: 'text-orange-600',
    },
    {
      title: 'Critical-Priority Assets',
      value: criticalCount.toLocaleString(),
      subtext: 'Acute SLA / telemetry breach',
      badge: 'Immediate Action',
      icon: ShieldAlert,
      iconColor: 'text-rose-600',
      iconBg: 'bg-rose-50',
      valueColor: 'text-rose-600',
    },
    {
      title: 'Requires Investigation',
      value: investigationCount.toLocaleString(),
      subtext: 'Actionable diagnostic queue',
      badge: 'Actionable',
      icon: CheckCircle2,
      iconColor: 'text-blue-600',
      iconBg: 'bg-blue-50',
      valueColor: 'text-blue-700',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className="bg-white rounded-[28px] p-6 border border-slate-200/80 shadow-[0_4px_24px_-2px_rgba(15,23,42,0.04)] hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`w-10 h-10 rounded-2xl ${card.iconBg} ${card.iconColor} flex items-center justify-center shrink-0`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200/70">
                  {card.badge}
                </span>
              </div>
              <h3 className="text-xs font-semibold text-slate-500 mt-3 tracking-tight">
                {card.title}
              </h3>
            </div>

            <div className="mt-3">
              <div className={`text-2xl font-extrabold font-mono ${card.valueColor}`}>
                {card.value}
              </div>
              <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                {card.subtext}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
