import React from 'react';
import { useIntelligence } from '../../context/IntelligenceContext';
import { OperatingMode } from '../../types/intelligence';
import { Eye, Scale, Send, Check } from 'lucide-react';

interface ModeCardConfig {
  id: OperatingMode;
  name: string;
  threshold: string;
  thresholdVal: number;
  explanation: string;
  alerts: number;
  role: string;
  icon: React.ElementType;
}

const MODE_CONFIGS: ModeCardConfig[] = [
  {
    id: 'surveillance',
    name: 'Surveillance Mode',
    threshold: 'τ ≥ 0.35',
    thresholdVal: 0.35,
    explanation: 'High sensitivity monitoring for early warning.',
    alerts: 427,
    role: 'Early Pre-Incident Watchlist',
    icon: Eye,
  },
  {
    id: 'balanced',
    name: 'Balanced Mode',
    threshold: 'τ ≥ 0.50',
    thresholdVal: 0.50,
    explanation: 'Standard operator triage with balanced alert volume.',
    alerts: 306,
    role: 'Standard Tier-2 NOC Operations',
    icon: Scale,
  },
  {
    id: 'dispatch',
    name: 'Dispatch Mode',
    threshold: 'τ ≥ 0.55',
    thresholdVal: 0.55,
    explanation: 'High-confidence alerts recommended for field investigation.',
    alerts: 286,
    role: 'High-Specificity Field Triage',
    icon: Send,
  },
];

interface OperatingModeSummaryProps {
  alertCounts?: {
    surveillance: number;
    balanced: number;
    dispatch: number;
  };
}

export const OperatingModeSummary: React.FC<OperatingModeSummaryProps> = ({ alertCounts }) => {
  const { operatingMode, setOperatingMode } = useIntelligence();

  return (
    <div className="w-full bg-white rounded-[28px] p-7 md:p-8 border border-slate-200/80 shadow-[0_4px_24px_-2px_rgba(15,23,42,0.04)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Operating Stance & Decision Threshold</span>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
              Active: {operatingMode.toUpperCase()}
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select an operational mode to adjust model sensitivity, work queue prioritization, and map markers.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
        {MODE_CONFIGS.map((config) => {
          const isActive = operatingMode === config.id;
          const Icon = config.icon;
          const count = alertCounts ? alertCounts[config.id] : config.alerts;

          return (
            <button
              key={config.id}
              onClick={() => setOperatingMode(config.id)}
              className={`text-left rounded-[24px] p-5 border transition-all duration-200 cursor-pointer relative flex flex-col justify-between ${
                isActive
                  ? 'bg-gradient-to-b from-purple-50/60 to-white border-purple-500 shadow-md shadow-purple-500/5 ring-1 ring-purple-500'
                  : 'bg-slate-50/50 hover:bg-slate-50 border-slate-200/80 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      isActive ? 'bg-purple-600 text-white' : 'bg-slate-200/70 text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                      {config.threshold}
                    </span>
                    {isActive && (
                      <span className="w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-sm font-bold text-slate-900">{config.name}</div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed font-normal">
                  “{config.explanation}”
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs">
                <span className="text-slate-400 font-medium text-[11px]">{config.role}</span>
                <span className="font-mono font-bold text-purple-700 text-xs">
                  {count} flagged
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
