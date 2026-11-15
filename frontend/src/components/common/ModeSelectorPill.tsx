import React from 'react';
import { useIntelligence } from '../../context/IntelligenceContext';
import { OperatingMode } from '../../types/intelligence';

interface ModeOption {
  id: OperatingMode;
  label: string;
  threshold: string;
  badge: string;
}

const MODES: ModeOption[] = [
  {
    id: 'surveillance',
    label: 'Surveillance',
    threshold: 'τ ≥ 0.35',
    badge: '427 alerts',
  },
  {
    id: 'balanced',
    label: 'Balanced',
    threshold: 'τ ≥ 0.50',
    badge: '306 alerts',
  },
  {
    id: 'dispatch',
    label: 'Dispatch',
    threshold: 'τ ≥ 0.55',
    badge: '286 alerts',
  },
];

export const ModeSelectorPill: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { operatingMode, setOperatingMode } = useIntelligence();

  return (
    <div className="inline-flex items-center bg-slate-100/90 p-1 rounded-full border border-slate-200/80 shadow-inner">
      {MODES.map((mode) => {
        const isActive = operatingMode === mode.id;
        return (
          <button
            key={mode.id}
            onClick={() => setOperatingMode(mode.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer ${
              isActive
                ? 'bg-slate-900 text-white font-semibold shadow-sm scale-[1.02]'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
            }`}
            title={`Threshold: ${mode.threshold} (${mode.badge})`}
          >
            <span>{mode.label}</span>
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                isActive
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200/80 text-slate-500'
              }`}
            >
              {mode.threshold}
            </span>
          </button>
        );
      })}
    </div>
  );
};
