import React, { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  TooltipProps,
} from 'recharts';
import { TelemetryHistoryPoint } from '../../types/intelligence';

interface TelemetryChartsProps {
  history: TelemetryHistoryPoint[];
  assetId: string;
}

type ChartKey =
  | 'latency_ms'
  | 'packet_loss_pct'
  | 'throughput_mbps'
  | 'resource_utilization_pct'
  | 'traffic_load_pct'
  | 'call_drop_rate_pct'
  | 'connected_users';

interface ChartConfig {
  key: ChartKey;
  label: string;
  unit: string;
  color: string;
  warnLine?: number;
  critLine?: number;
  domain?: [number | 'auto', number | 'auto'];
  probLine?: boolean;
}

const CHARTS: ChartConfig[] = [
  {
    key: 'latency_ms',
    label: 'Latency',
    unit: 'ms',
    color: '#8b5cf6',
    warnLine: 80,
    critLine: 150,
  },
  {
    key: 'packet_loss_pct',
    label: 'Packet Loss',
    unit: '%',
    color: '#f43f5e',
    warnLine: 2,
    critLine: 5,
  },
  {
    key: 'throughput_mbps',
    label: 'Throughput',
    unit: 'Mbps',
    color: '#06b6d4',
  },
  {
    key: 'resource_utilization_pct',
    label: 'Resource Utilization',
    unit: '%',
    color: '#f97316',
    warnLine: 75,
    critLine: 92,
    domain: [0, 100],
  },
  {
    key: 'traffic_load_pct',
    label: 'Traffic Load',
    unit: '%',
    color: '#10b981',
    warnLine: 70,
    critLine: 90,
    domain: [0, 100],
  },
  {
    key: 'call_drop_rate_pct',
    label: 'Call Drop Rate',
    unit: '%',
    color: '#ef4444',
    warnLine: 1.5,
    critLine: 4,
  },
  {
    key: 'connected_users',
    label: 'Connected Users',
    unit: '',
    color: '#6366f1',
  },
];

const CustomTooltip: React.FC<TooltipProps<number, string> & { unit: string }> = ({
  active,
  payload,
  label,
  unit,
}) => {
  if (!active || !payload?.length) return null;
  const valueItem = payload.find((p) => p.dataKey === 'value');
  const flaggedItem = payload.find((p) => p.dataKey === 'flagged');
  const rawPoint = payload[0]?.payload as { value?: number | null; flagged?: number } | undefined;
  const val = valueItem?.value ?? rawPoint?.value;
  const isFlagged = (flaggedItem?.value ?? rawPoint?.flagged) === 1;

  const formattedVal =
    typeof val === 'number'
      ? unit === ''
        ? Math.round(val).toLocaleString()
        : val.toFixed(2)
      : val ?? 'N/A';

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-lg px-3 py-2.5 text-xs">
      <p className="font-mono text-slate-500 mb-1 text-[10px]">Reading {label}</p>
      <p className="font-mono font-bold text-slate-900">
        {formattedVal}
        {unit && val !== null && val !== undefined ? ` ${unit}` : ''}
      </p>
      {isFlagged && (
        <p className="text-[10px] text-rose-600 font-semibold mt-0.5">⚠ Flagged reading</p>
      )}
    </div>
  );
};

export const TelemetryCharts: React.FC<TelemetryChartsProps> = ({ history, assetId }) => {
  const [activeChart, setActiveChart] = useState<ChartKey>('latency_ms');

  if (!history || history.length === 0) {
    return (
      <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-sm p-10 text-center text-sm text-slate-400">
        No historical telemetry data available for <span className="font-mono">{assetId}</span>.
      </div>
    );
  }

  const cfg = CHARTS.find((c) => c.key === activeChart)!;

  // Format timestamp for axis
  const formatted = history.map((pt, idx) => ({
    ...pt,
    idx: idx + 1,
    value: (pt as any)[activeChart] ?? null,
    flagged: pt.is_flagged ? 1 : 0,
  }));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
          Historical Telemetry Trend
        </h2>
        <span className="text-[10px] text-slate-400 font-mono bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
          {history.length} readings
        </span>
      </div>

      <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-sm overflow-hidden">
        {/* Chart selector pills */}
        <div className="flex gap-1.5 px-5 pt-5 flex-wrap">
          {CHARTS.map((c) => (
            <button
              key={c.key}
              onClick={() => setActiveChart(c.key)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-all ${
                activeChart === c.key
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Chart area */}
        <div className="p-5 pt-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div
                className="w-2.5 h-2.5 rounded-full"
                style={{ background: cfg.color }}
              />
              <span className="text-sm font-bold text-slate-800">
                {cfg.label}
                {cfg.unit ? ` (${cfg.unit})` : ''}
              </span>
            </div>
            <div className="flex items-center gap-3 text-[10px] text-slate-400">
              {cfg.warnLine !== undefined && (
                <span className="flex items-center gap-1">
                  <span className="inline-block w-4 h-0.5 bg-amber-400" /> Warn {cfg.warnLine}
                </span>
              )}
              {cfg.critLine !== undefined && (
                <span className="flex items-center gap-1">
                  <span className="inline-block w-4 h-0.5 bg-rose-500" /> Crit {cfg.critLine}
                </span>
              )}
              <span className="flex items-center gap-1">
                <span className="inline-block w-3 h-3 rounded-full bg-rose-100 border border-rose-300" /> Flagged
              </span>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={260}>
            <LineChart
              data={formatted}
              margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis
                dataKey="idx"
                tick={{ fontSize: 10, fontFamily: 'JetBrains Mono, monospace', fill: '#94a3b8' }}
                tickLine={false}
                axisLine={false}
                label={{
                  value: 'Reading index',
                  position: 'insideBottomRight',
                  offset: -4,
                  fontSize: 9,
                  fill: '#cbd5e1',
                  fontFamily: 'JetBrains Mono, monospace',
                }}
              />
              <YAxis
                tick={{ fontSize: 10, fontFamily: 'JetBrains Mono, monospace', fill: '#94a3b8' }}
                tickLine={false}
                axisLine={false}
                width={48}
                domain={cfg.domain || ['auto', 'auto']}
                tickFormatter={(v) =>
                  typeof v === 'number' ? (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v.toFixed(1)) : v
                }
              />
              <Tooltip
                content={(props) => <CustomTooltip {...(props as any)} unit={cfg.unit} />}
              />

              {/* Warning and critical reference lines */}
              {cfg.warnLine !== undefined && (
                <ReferenceLine
                  y={cfg.warnLine}
                  stroke="#f59e0b"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                />
              )}
              {cfg.critLine !== undefined && (
                <ReferenceLine
                  y={cfg.critLine}
                  stroke="#ef4444"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                />
              )}

              {/* Flagged reading dot overlay — rendered as a second line with dots */}
              <Line
                dataKey="flagged"
                stroke="transparent"
                dot={(props: any) => {
                  const { cx, cy, payload } = props;
                  if (!payload.flagged) return <React.Fragment key={`nf-${payload.idx}`} />;
                  return (
                    <circle
                      key={`flag-${payload.idx}`}
                      cx={cx}
                      cy={cy}
                      r={5}
                      fill="#fee2e2"
                      stroke="#f87171"
                      strokeWidth={1.5}
                    />
                  );
                }}
                activeDot={false}
                isAnimationActive={false}
              />

              {/* Main metric line */}
              <Line
                type="monotone"
                dataKey="value"
                stroke={cfg.color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0, fill: cfg.color }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
