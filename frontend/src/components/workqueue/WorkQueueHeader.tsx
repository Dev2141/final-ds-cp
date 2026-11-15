import React from 'react';
import { ListChecks, Radio, Eye } from 'lucide-react';
import { ModeSelectorPill } from '../common/ModeSelectorPill';
import { WorkQueueResponse } from '../../types/intelligence';

interface WorkQueueHeaderProps {
  data: WorkQueueResponse | null;
}

const MODE_META: Record<
  string,
  { label: string; threshold: string; color: string; description: string; icon: React.ReactNode }
> = {
  surveillance: {
    label: 'Surveillance Mode',
    threshold: 'τ ≥ 0.35',
    color: 'text-blue-600',
    description: 'Wider net — catches more degradation signals at the cost of more false positives.',
    icon: <Radio className="w-4 h-4" />,
  },
  balanced: {
    label: 'Balanced Mode',
    threshold: 'τ ≥ 0.50',
    color: 'text-purple-600',
    description: 'Balanced precision / recall — the recommended default for daily NOC operations.',
    icon: <ListChecks className="w-4 h-4" />,
  },
  dispatch: {
    label: 'Dispatch Mode',
    threshold: 'τ ≥ 0.55',
    color: 'text-rose-600',
    description: 'High-confidence flags only — minimizes false alarms for field-team assignment.',
    icon: <Eye className="w-4 h-4" />,
  },
};

export const WorkQueueHeader: React.FC<WorkQueueHeaderProps> = ({ data }) => {
  const mode = data?.mode ?? 'balanced';
  const meta = MODE_META[mode] ?? MODE_META['balanced'];

  return (
    <div className="flex flex-col gap-5">
      {/* Title row */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200/80">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Operator{' '}
            <span className="font-serif italic text-purple-700 font-normal">
              Work Queue
            </span>
          </h1>
          <p className="text-sm text-slate-500 mt-1.5 max-w-xl leading-relaxed">
            Assets ranked by predicted degradation risk, operational severity, and
            connected-user impact.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <ModeSelectorPill />
        </div>
      </div>

      {/* Mode summary strip */}
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Active mode card */}
          <div className="sm:col-span-2 bg-white rounded-[20px] border border-slate-200/80 shadow-sm p-4 flex items-center gap-4">
            <div
              className={`w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center ${meta.color}`}
            >
              {meta.icon}
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-sm font-bold ${meta.color}`}>{meta.label}</span>
                <span className="font-mono text-[11px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                  {meta.threshold}
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">{meta.description}</p>
            </div>
          </div>

          {/* Flagged count card */}
          <div className="bg-white rounded-[20px] border border-slate-200/80 shadow-sm p-4 flex items-center gap-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Assets flagged in this mode
              </span>
              <span className="font-mono font-black text-3xl text-slate-900">
                {data.total_flagged.toLocaleString()}
              </span>
              <span className="text-[11px] text-slate-400">
                {data.alert_rate_pct.toFixed(1)}% alert rate · ranked by Priority Score
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
