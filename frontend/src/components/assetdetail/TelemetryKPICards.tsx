import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { OperatorIntelligenceRecord } from '../../types/intelligence';

interface TelemetryKPICardsProps {
  obs: OperatorIntelligenceRecord;
}

interface KPIConfig {
  label: string;
  unit: string;
  value: number;
  delta6h: number;
  delta24h: number;
  format: (v: number) => string;
  nominalRange: string;
  /** true = higher is worse (latency, packet loss, utilization) */
  invertedPolarity: boolean;
  warnThreshold: number;
  critThreshold: number;
}

function kpiStatus(value: number, warn: number, crit: number, inverted: boolean): 'nominal' | 'warn' | 'crit' {
  if (inverted) {
    if (value >= crit) return 'crit';
    if (value >= warn) return 'warn';
    return 'nominal';
  } else {
    // For throughput / signal — lower is worse
    if (value <= crit) return 'crit';
    if (value <= warn) return 'warn';
    return 'nominal';
  }
}

const STATUS_RING: Record<string, string> = {
  nominal: 'border-emerald-200',
  warn: 'border-amber-300',
  crit: 'border-rose-300',
};
const STATUS_VALUE: Record<string, string> = {
  nominal: 'text-slate-900',
  warn: 'text-amber-700',
  crit: 'text-rose-700',
};
const STATUS_BG: Record<string, string> = {
  nominal: 'bg-white',
  warn: 'bg-amber-50/40',
  crit: 'bg-rose-50/40',
};
const STATUS_BADGE: Record<string, string> = {
  nominal: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warn: 'bg-amber-50 text-amber-700 border-amber-200',
  crit: 'bg-rose-50 text-rose-700 border-rose-200',
};
const STATUS_LABEL: Record<string, string> = {
  nominal: 'Nominal',
  warn: 'Elevated',
  crit: 'Critical',
};

function trendIcon(delta: number, inverted: boolean) {
  if (Math.abs(delta) < 0.001) return <Minus className="w-3 h-3 text-slate-400" />;
  const isBad = inverted ? delta > 0 : delta < 0;
  if (delta > 0) {
    return (
      <TrendingUp
        className={`w-3 h-3 ${isBad ? 'text-rose-500' : 'text-emerald-500'}`}
      />
    );
  }
  return (
    <TrendingDown
      className={`w-3 h-3 ${isBad ? 'text-rose-500' : 'text-emerald-500'}`}
    />
  );
}

function deltaColor(delta: number, inverted: boolean): string {
  if (Math.abs(delta) < 0.001) return 'text-slate-400';
  const isBad = inverted ? delta > 0 : delta < 0;
  return isBad ? 'text-rose-600' : 'text-emerald-600';
}

export const TelemetryKPICards: React.FC<TelemetryKPICardsProps> = ({ obs }) => {
  const kpis: KPIConfig[] = [
    {
      label: 'Signal Strength',
      unit: 'dBm',
      value: obs.Signal_Strength_dBm ?? -999,
      delta6h: 0,
      delta24h: 0,
      format: (v) => (v === -999 ? 'N/A' : `${v.toFixed(1)}`),
      nominalRange: '-70 to -50 dBm',
      invertedPolarity: false,
      warnThreshold: -85,
      critThreshold: -95,
    },
    {
      label: 'Latency',
      unit: 'ms',
      value: obs.Latency_ms,
      delta6h: obs.Latency_ms_delta_1,
      delta24h: obs.Latency_ms_delta_24h,
      format: (v) => v.toFixed(1),
      nominalRange: '< 50 ms',
      invertedPolarity: true,
      warnThreshold: 80,
      critThreshold: 150,
    },
    {
      label: 'Packet Loss',
      unit: '%',
      value: obs.Packet_Loss_pct,
      delta6h: obs.Packet_Loss_pct_delta_1,
      delta24h: obs.Packet_Loss_pct_delta_24h,
      format: (v) => v.toFixed(2),
      nominalRange: '< 1%',
      invertedPolarity: true,
      warnThreshold: 2,
      critThreshold: 5,
    },
    {
      label: 'Throughput',
      unit: 'Mbps',
      value: obs.Throughput_Mbps,
      delta6h: obs.Throughput_Mbps_delta_1,
      delta24h: obs.Throughput_Mbps_delta_24h,
      format: (v) => v.toFixed(1),
      nominalRange: '> 100 Mbps',
      invertedPolarity: false,
      warnThreshold: 60,
      critThreshold: 20,
    },
    {
      label: 'Connected Users',
      unit: '',
      value: obs.Connected_Users,
      delta6h: 0,
      delta24h: 0,
      format: (v) => Math.round(v).toLocaleString(),
      nominalRange: '— (capacity-dependent)',
      invertedPolarity: false,
      warnThreshold: -1,
      critThreshold: -1,
    },
    {
      label: 'Traffic Load',
      unit: '%',
      value: obs.Traffic_Load_pct,
      delta6h: 0,
      delta24h: 0,
      format: (v) => v.toFixed(1),
      nominalRange: '< 70%',
      invertedPolarity: true,
      warnThreshold: 70,
      critThreshold: 90,
    },
    {
      label: 'Call Drop Rate',
      unit: '%',
      value: obs.Call_Drop_Rate_pct,
      delta6h: 0,
      delta24h: 0,
      format: (v) => v.toFixed(2),
      nominalRange: '< 1%',
      invertedPolarity: true,
      warnThreshold: 1.5,
      critThreshold: 4,
    },
    {
      label: 'Resource Utilization',
      unit: '%',
      value: obs.Resource_Utilization_pct,
      delta6h: obs.Resource_Utilization_pct_delta_1,
      delta24h: obs.Resource_Utilization_pct_delta_24h,
      format: (v) => v.toFixed(1),
      nominalRange: '< 75%',
      invertedPolarity: true,
      warnThreshold: 75,
      critThreshold: 92,
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
          Current Telemetry
        </h2>
        <span className="text-[10px] text-slate-400 font-mono bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
          8 KPIs · latest observation
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {kpis.map((kpi) => {
          const isNa = kpi.value === -999;
          const status = isNa
            ? 'nominal'
            : kpi.warnThreshold === -1
            ? 'nominal'
            : kpiStatus(kpi.value, kpi.warnThreshold, kpi.critThreshold, kpi.invertedPolarity);

          const has6h = kpi.delta6h !== 0;
          const has24h = kpi.delta24h !== 0;

          return (
            <div
              key={kpi.label}
              className={`${STATUS_BG[status]} rounded-[22px] p-4 border ${STATUS_RING[status]} shadow-sm flex flex-col gap-2.5 transition-all`}
            >
              {/* Label + status badge */}
              <div className="flex items-start justify-between gap-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider leading-tight">
                  {kpi.label}
                </span>
                <span
                  className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-bold border uppercase tracking-wider ${STATUS_BADGE[status]}`}
                >
                  {STATUS_LABEL[status]}
                </span>
              </div>

              {/* Value */}
              <div className="flex items-baseline gap-1">
                <span className={`font-mono font-black text-xl ${STATUS_VALUE[status]}`}>
                  {isNa ? 'N/A' : kpi.format(kpi.value)}
                </span>
                {kpi.unit && !isNa && (
                  <span className="font-mono text-xs text-slate-400">{kpi.unit}</span>
                )}
              </div>

              {/* Deltas */}
              {(has6h || has24h) && !isNa ? (
                <div className="flex flex-col gap-1">
                  {has6h && (
                    <div className="flex items-center gap-1">
                      {trendIcon(kpi.delta6h, kpi.invertedPolarity)}
                      <span className="text-[10px] text-slate-400">6h</span>
                      <span
                        className={`font-mono text-[10px] font-semibold ml-auto ${deltaColor(kpi.delta6h, kpi.invertedPolarity)}`}
                      >
                        {kpi.delta6h >= 0 ? '+' : ''}
                        {kpi.format(kpi.delta6h)} {kpi.unit}
                      </span>
                    </div>
                  )}
                  {has24h && (
                    <div className="flex items-center gap-1">
                      {trendIcon(kpi.delta24h, kpi.invertedPolarity)}
                      <span className="text-[10px] text-slate-400">24h</span>
                      <span
                        className={`font-mono text-[10px] font-semibold ml-auto ${deltaColor(kpi.delta24h, kpi.invertedPolarity)}`}
                      >
                        {kpi.delta24h >= 0 ? '+' : ''}
                        {kpi.format(kpi.delta24h)} {kpi.unit}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                /* Nominal range reference */
                <p className="text-[10px] text-slate-400 leading-tight">
                  Nominal: <span className="font-mono">{kpi.nominalRange}</span>
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
