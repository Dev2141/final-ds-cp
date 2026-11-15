import React from 'react';
import { Gauge, Activity, Radio, Info } from 'lucide-react';
import { OperatorIntelligenceRecord } from '../../types/intelligence';

interface DerivedIndicatorsProps {
  obs: OperatorIntelligenceRecord;
}

export const DerivedNetworkHealthIndicators: React.FC<DerivedIndicatorsProps> = ({ obs }) => {
  // 1. Throughput per User = Throughput (Mbps) / Connected Users
  const users = obs.Connected_Users || 0;
  const tp = obs.Throughput_Mbps || 0;
  const tpPerUser = users > 0 ? tp / users : 0.0;

  // 2. Signal Quality = clamp(((Signal Strength dBm + 105) / 50) * 100, 0, 100)
  const sig = obs.Signal_Strength_dBm;
  const hasSig = sig !== null && sig !== undefined && !isNaN(sig);
  const rawSigQuality = hasSig ? ((sig + 105.0) / 50.0) * 100.0 : null;
  const sigQuality = rawSigQuality !== null ? Math.min(100.0, Math.max(0.0, rawSigQuality)) : null;

  // 3. Network Stress Index = (Traffic Load % + Resource Utilization % + Packet Loss % + Call Drop Rate %) / 4
  const tl = obs.Traffic_Load_pct || 0;
  const ru = obs.Resource_Utilization_pct || 0;
  const pl = obs.Packet_Loss_pct || 0;
  const cdr = obs.Call_Drop_Rate_pct || 0;
  const stressIndex = (tl + ru + pl + cdr) / 4.0;

  // Status mapping
  // Throughput per User: > 0.150 Nominal, 0.050 - 0.150 Elevated, < 0.050 Critical
  const tpStatus = users === 0 ? 'nominal' : tpPerUser >= 0.15 ? 'nominal' : tpPerUser >= 0.05 ? 'elevated' : 'critical';

  // Signal Quality: >= 60% Nominal, 30% - 59% Elevated, < 30% Critical
  const sigStatus = sigQuality === null ? 'nominal' : sigQuality >= 60 ? 'nominal' : sigQuality >= 30 ? 'elevated' : 'critical';

  // Stress Index: < 50% Nominal, 50% - 74% Elevated, >= 75% Critical
  const stressStatus = stressIndex < 50 ? 'nominal' : stressIndex < 75 ? 'elevated' : 'critical';

  const badgeCls = (status: 'nominal' | 'elevated' | 'critical') => {
    switch (status) {
      case 'critical':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'elevated':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'nominal':
      default:
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
  };

  const statusLabel = (status: 'nominal' | 'elevated' | 'critical') => {
    switch (status) {
      case 'critical':
        return 'Critical';
      case 'elevated':
        return 'Elevated';
      case 'nominal':
      default:
        return 'Nominal';
    }
  };

  const borderCls = (status: 'nominal' | 'elevated' | 'critical') => {
    switch (status) {
      case 'critical':
        return 'border-rose-200/80 hover:border-rose-300';
      case 'elevated':
        return 'border-amber-200/80 hover:border-amber-300';
      case 'nominal':
      default:
        return 'border-slate-200/80 hover:border-emerald-200';
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-purple-600" />
          <h3 className="font-serif italic font-bold text-base text-slate-900">
            Derived Network Health Indicators
          </h3>
        </div>
        <span className="text-[10px] font-mono text-slate-400">
          Display-only operational interpretation
        </span>
      </div>

      {/* 3 Metric Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Metric 1: Throughput per User */}
        <div className={`bg-white rounded-[24px] p-5 border shadow-xs transition-all flex flex-col justify-between gap-3 ${borderCls(tpStatus)}`}>
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-sans">
                Throughput per User
              </span>
              <p className="text-xs text-slate-500 font-sans mt-0.5">
                Bandwidth allocation density
              </p>
            </div>
            <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border ${badgeCls(tpStatus)}`}>
              {statusLabel(tpStatus)}
            </span>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-black text-slate-900">
                {users > 0 ? tpPerUser.toFixed(4) : '0.0000'}
              </span>
              <span className="font-mono text-xs text-slate-500 font-semibold">Mbps/sub</span>
            </div>
            <p className="text-[11px] text-slate-500 font-sans mt-1 leading-snug">
              {users > 0
                ? `${tp.toLocaleString()} Mbps across ${users.toLocaleString()} subscribers.`
                : 'Zero subscriber density (gateway or idle carrier).'}
            </p>
          </div>
        </div>

        {/* Metric 2: Signal Quality */}
        <div className={`bg-white rounded-[24px] p-5 border shadow-xs transition-all flex flex-col justify-between gap-3 ${borderCls(sigStatus)}`}>
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-sans">
                Signal Quality
              </span>
              <p className="text-xs text-slate-500 font-sans mt-0.5">
                Clamped RF link efficiency
              </p>
            </div>
            <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border ${badgeCls(sigStatus)}`}>
              {statusLabel(sigStatus)}
            </span>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-black text-slate-900">
                {sigQuality !== null ? `${sigQuality.toFixed(1)}%` : 'N/A'}
              </span>
              <span className="font-mono text-xs text-slate-500 font-semibold">
                {hasSig ? `(${sig} dBm)` : '(No RF)'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-sans mt-1 leading-snug">
              {hasSig
                ? 'Standardized RF link quality scaled between -105 dBm (0%) and -55 dBm (100%).'
                : 'Network gateway node (core routing without RF interface).'}
            </p>
          </div>
        </div>

        {/* Metric 3: Network Stress Index */}
        <div className={`bg-white rounded-[24px] p-5 border shadow-xs transition-all flex flex-col justify-between gap-3 ${borderCls(stressStatus)}`}>
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-sans">
                Network Stress Index
              </span>
              <p className="text-xs text-slate-500 font-sans mt-0.5">
                Composite 4-KPI operational pressure
              </p>
            </div>
            <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border ${badgeCls(stressStatus)}`}>
              {statusLabel(stressStatus)}
            </span>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-black text-purple-700">
                {stressIndex.toFixed(1)}%
              </span>
              <span className="font-mono text-xs text-slate-500 font-semibold">Stress Score</span>
            </div>
            <p className="text-[11px] text-slate-500 font-sans mt-1 leading-snug">
              Equally-weighted composite of load ({tl.toFixed(0)}%), CPU ({ru.toFixed(0)}%), loss ({pl.toFixed(1)}%), and drops ({cdr.toFixed(1)}%).
            </p>
          </div>
        </div>
      </div>

      {/* Explicit Disclaimer */}
      <div className="flex items-center gap-2 p-3 bg-slate-50/80 rounded-2xl border border-slate-200/80 text-[10px] text-slate-500 italic font-sans leading-relaxed">
        <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span>
          These indicators are calculated from prediction-time telemetry to support operator interpretation. They are not direct model inputs.
        </span>
      </div>
    </div>
  );
};
