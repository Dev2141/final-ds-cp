import React from 'react';
import { Brain, TrendingUp, AlertTriangle } from 'lucide-react';
import { OperatorIntelligenceRecord } from '../../types/intelligence';
import { RiskBadge } from '../common/RiskBadge';
import { UrgencyBadge } from '../common/UrgencyBadge';

interface PredictionCardProps {
  obs: OperatorIntelligenceRecord;
}

const ISSUE_LABELS: Record<string, string> = {
  Congestion_Like_Pattern: 'Congestion Pattern',
  Radio_Coverage_Issue: 'Radio Coverage Issue',
  Backhaul_Degradation_Pattern: 'Backhaul Degradation Pattern',
  Hardware_Resource_Stress_Pattern: 'Hardware / Resource Stress',
  Packet_Loss_Degradation_Pattern: 'Packet Loss Degradation',
  Unusual_Telemetry_Pattern: 'Unusual Telemetry Pattern',
  No_Immediate_Issue_Detected: 'No Immediate Issue Detected',
};

const PROB_BAR_COLOR = (p: number) =>
  p >= 0.7 ? 'bg-rose-500' : p >= 0.5 ? 'bg-orange-400' : p >= 0.35 ? 'bg-amber-400' : 'bg-emerald-400';

export const PredictionCard: React.FC<PredictionCardProps> = ({ obs }) => {
  const probability = obs.Predicted_Probability;
  const pct = (probability * 100).toFixed(1);

  return (
    <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-sm flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
            <Brain className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-purple-700 uppercase tracking-wider">
              AI Prediction
            </p>
            <p className="text-[10px] text-slate-400">
              Confidence: <span className="font-semibold text-slate-600">{obs.Confidence_Level}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <RiskBadge level={obs.Risk_Level} size="sm" />
        </div>
      </div>

      {/* Body */}
      <div className="px-6 py-5 flex flex-col gap-5">
        {/* Probability gauge */}
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Predicted Degradation Probability
            </span>
            <span className="font-mono font-black text-2xl text-slate-900">{pct}%</span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${PROB_BAR_COLOR(probability)}`}
              style={{ width: `${Math.min(100, probability * 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-[9px] font-mono text-slate-300">
            <span>0%</span>
            <span className="text-amber-400">35% Surveillance</span>
            <span className="text-orange-400">50% Balanced</span>
            <span className="text-rose-400">55% Dispatch</span>
            <span>100%</span>
          </div>
        </div>

        {/* Mode flags */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Surveillance', key: 'Surveillance_Mode_Flag', threshold: '0.35', color: 'blue' },
            { label: 'Balanced', key: 'Balanced_Mode_Flag', threshold: '0.50', color: 'purple' },
            { label: 'Dispatch', key: 'Dispatch_Mode_Flag', threshold: '0.55', color: 'rose' },
          ].map(({ label, key, threshold, color }) => {
            const flagged = (obs as any)[key] === 1;
            return (
              <div
                key={key}
                className={`rounded-[14px] p-2.5 border text-center ${
                  flagged
                    ? `bg-${color}-50 border-${color}-200`
                    : 'bg-slate-50 border-slate-100'
                }`}
              >
                <p
                  className={`text-[9px] font-bold uppercase tracking-wider ${
                    flagged ? `text-${color}-600` : 'text-slate-400'
                  }`}
                >
                  {label}
                </p>
                <p className={`font-mono text-[9px] mt-0.5 ${flagged ? `text-${color}-500` : 'text-slate-300'}`}>
                  τ ≥ {threshold}
                </p>
                <p
                  className={`text-[10px] font-bold mt-1 ${
                    flagged ? `text-${color}-700` : 'text-slate-300'
                  }`}
                >
                  {flagged ? 'FLAGGED' : 'clear'}
                </p>
              </div>
            );
          })}
        </div>

        {/* Likely issue category */}
        <div className="flex items-start gap-3 bg-slate-50 rounded-[18px] p-3.5 border border-slate-100">
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
              Likely Issue Category
            </p>
            <p className="text-xs font-semibold text-slate-800">
              {ISSUE_LABELS[obs.Likely_Issue_Category] ??
                obs.Likely_Issue_Category.replace(/_/g, ' ')}
            </p>
            <p className="text-[10px] text-slate-400 mt-1 italic">
              Pattern-based assessment — not a confirmed physical diagnosis.
            </p>
          </div>
        </div>

        {/* Operational severity + urgency row */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-50 rounded-[14px] p-3 border border-slate-100">
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Op. Severity Score
            </p>
            <p className="font-mono font-bold text-lg text-purple-700">
              {obs.Operational_Severity_Score.toFixed(3)}
            </p>
          </div>
          <div className="bg-slate-50 rounded-[14px] p-3 border border-slate-100">
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              Recommended Urgency
            </p>
            <UrgencyBadge urgency={obs.Recommended_Urgency} size="sm" />
          </div>
        </div>

        {/* What may happen next */}
        <div className="flex items-start gap-3 bg-indigo-50/60 rounded-[18px] p-3.5 border border-indigo-100">
          <TrendingUp className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-[9px] font-bold text-indigo-400 uppercase tracking-wider mb-0.5">
              What may happen next
            </p>
            <p className="text-xs text-slate-700 leading-relaxed">
              {probability >= 0.7
                ? 'If the current telemetry trend continues without intervention, service degradation affecting connected users is likely within the next observation window.'
                : probability >= 0.5
                ? 'The asset shows elevated degradation signals. Continued monitoring and early investigation are recommended to prevent service impact.'
                : probability >= 0.35
                ? 'The asset is under low-level surveillance. The pattern may resolve on its own, but should be watched for further changes.'
                : 'Current telemetry is within acceptable bounds. No immediate service impact is anticipated.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
