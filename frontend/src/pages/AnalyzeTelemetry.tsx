import React, { useState } from 'react';
import { useIntelligence, BACKEND_UNAVAILABLE_MESSAGE } from '../context/IntelligenceContext';
import { analyzeTelemetry } from '../api/client';
import { TelemetryAnalysisResult, AssetType, TechnologyGeneration } from '../types/intelligence';
import { RiskBadge } from '../components/common/RiskBadge';
import { UrgencyBadge } from '../components/common/UrgencyBadge';
import { AmbientGlow } from '../components/common/AmbientGlow';
import {
  ServerCrash,
  RefreshCw,
  Cpu,
  Play,
  CheckCircle2,
  Sparkles,
  AlertTriangle,
  Lightbulb,
  FileSearch,
  Loader2,
  RotateCcw,
  Activity,
} from 'lucide-react';

interface ScenarioPreset {
  name: string;
  desc: string;
  latency: number;
  packetLoss: number;
  throughput: number;
  trafficLoad: number;
  resourceUtil: number;
  connectedUsers: number;
  callDropRate: number;
  signalStrength: number;
}

const PRESETS: ScenarioPreset[] = [
  {
    name: 'Nominal Baseline',
    desc: 'Normal operating conditions within expected SLA ranges.',
    latency: 35.0,
    packetLoss: 0.2,
    throughput: 850,
    trafficLoad: 45.0,
    resourceUtil: 40.0,
    connectedUsers: 2400,
    callDropRate: 0.3,
    signalStrength: -75.0,
  },
  {
    name: 'Backhaul Degradation',
    desc: 'High latency and transport packet loss while RF signal remains stable.',
    latency: 125.0,
    packetLoss: 4.8,
    throughput: 180,
    trafficLoad: 55.0,
    resourceUtil: 48.0,
    connectedUsers: 3100,
    callDropRate: 0.8,
    signalStrength: -76.0,
  },
  {
    name: 'Capacity Congestion',
    desc: 'High subscriber demand, queue saturation, and buffer pressure.',
    latency: 95.0,
    packetLoss: 3.2,
    throughput: 210,
    trafficLoad: 92.0,
    resourceUtil: 88.0,
    connectedUsers: 8400,
    callDropRate: 2.1,
    signalStrength: -78.0,
  },
  {
    name: 'Radio Coverage Issue',
    desc: 'Weak antenna signal and elevated call-drop rate.',
    latency: 55.0,
    packetLoss: 1.2,
    throughput: 320,
    trafficLoad: 50.0,
    resourceUtil: 45.0,
    connectedUsers: 1900,
    callDropRate: 4.6,
    signalStrength: -108.0,
  },
  {
    name: 'Hardware Stress',
    desc: 'High compute or resource utilization without a traffic spike.',
    latency: 82.0,
    packetLoss: 2.4,
    throughput: 340,
    trafficLoad: 42.0,
    resourceUtil: 95.0,
    connectedUsers: 2200,
    callDropRate: 1.4,
    signalStrength: -77.0,
  },
];

export const AnalyzeTelemetry: React.FC = () => {
  const { isBackendOnline, checkBackend } = useIntelligence();

  // Selected Preset
  const [selectedPresetName, setSelectedPresetName] = useState<string>('Nominal Baseline');

  // Telemetry Input State
  const [latency, setLatency] = useState<number>(35.0);
  const [packetLoss, setPacketLoss] = useState<number>(0.2);
  const [throughput, setThroughput] = useState<number>(850);
  const [trafficLoad, setTrafficLoad] = useState<number>(45.0);
  const [resourceUtil, setResourceUtil] = useState<number>(40.0);
  const [connectedUsers, setConnectedUsers] = useState<number>(2400);
  const [callDropRate, setCallDropRate] = useState<number>(0.3);
  const [signalStrength, setSignalStrength] = useState<number>(-75.0);
  const [assetType, setAssetType] = useState<AssetType>('Macro Cell Tower');
  const [technology, setTechnology] = useState<TechnologyGeneration>('5G NR');

  // Execution State
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [result, setResult] = useState<TelemetryAnalysisResult | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  const applyPreset = (p: ScenarioPreset) => {
    setLatency(p.latency);
    setPacketLoss(p.packetLoss);
    setThroughput(p.throughput);
    setTrafficLoad(p.trafficLoad);
    setResourceUtil(p.resourceUtil);
    setConnectedUsers(p.connectedUsers);
    setCallDropRate(p.callDropRate);
    setSignalStrength(p.signalStrength);
    setResult(null);
    setErrorNotice(null);
  };

  const handleEvaluate = async () => {
    setIsLoading(true);
    setErrorNotice(null);

    try {
      const payload = {
        latency_ms: latency,
        packet_loss_pct: packetLoss,
        throughput_mbps: throughput,
        connected_users: connectedUsers,
        traffic_load_pct: trafficLoad,
        call_drop_rate_pct: callDropRate,
        resource_utilization_pct: resourceUtil,
        signal_strength_dbm: signalStrength,
        asset_type: assetType,
        technology: technology,
      };

      const res = await analyzeTelemetry(payload);
      setResult(res);
    } catch (err: any) {
      setErrorNotice(
        err.message ||
          'Telemetry evaluation failed. Ensure the FastAPI backend is running with POST /api/analyze-telemetry.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative w-full max-w-7xl mx-auto flex flex-col gap-6 pb-16 animate-page-transition">
      <AmbientGlow />

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <h1 className="text-3xl font-serif italic font-bold text-slate-900 tracking-tight">
            Telemetry Diagnostic Sandbox
          </h1>
          <p className="text-sm text-slate-500 mt-1 font-sans">
            Explore how different telemetry patterns affect NEXUSNET’s degradation-risk assessment.
          </p>
        </div>
      </div>

      {/* Backend Unavailable Notice */}
      {!isBackendOnline && (
        <div className="w-full bg-white rounded-[28px] p-8 md:p-12 border border-rose-200 shadow-[0_4px_24px_-2px_rgba(15,23,42,0.04)] text-center flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
            <ServerCrash className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">Backend Connection Required</h2>
          <p className="text-sm text-rose-800 max-w-xl mx-auto mb-6 leading-relaxed">
            {BACKEND_UNAVAILABLE_MESSAGE}
          </p>
          <button
            onClick={() => checkBackend()}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-all shadow-sm cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Connection</span>
          </button>
        </div>
      )}

      {/* Connected State Form */}
      {isBackendOnline && (
        <div className="flex flex-col gap-6">
          {/* Preset Scenarios Carousel */}
          <div className="bg-white rounded-[24px] p-5 border border-slate-200/80 shadow-sm flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 font-sans">
                <Sparkles className="w-4 h-4 text-purple-600" />
                <span>Simulation Scenario Presets</span>
              </div>
              <span className="text-[11px] text-slate-400 font-sans">
                Click a preset card to inspect what-if failure patterns
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {PRESETS.map((p) => {
                const isSelected = selectedPresetName === p.name;
                return (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => {
                      setSelectedPresetName(p.name);
                      applyPreset(p);
                    }}
                    className={`p-4 text-left rounded-2xl border transition-all cursor-pointer flex flex-col justify-between focus:outline-none focus:ring-2 focus:ring-purple-500/20 ${
                      isSelected
                        ? 'bg-purple-50/70 border-purple-400 shadow-sm text-slate-900'
                        : 'border-slate-200/80 hover:border-purple-300 bg-slate-50/70 hover:bg-white text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-1">
                      <span className="text-xs font-bold text-slate-900 font-serif italic">
                        {p.name}
                      </span>
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />}
                    </div>
                    <span className="text-[11px] text-slate-500 mt-1 line-clamp-3 leading-snug font-sans">
                      {p.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Input Sliders & Controls (7 cols) */}
            <div className="lg:col-span-7 bg-white rounded-[28px] p-6 sm:p-7 border border-slate-200/80 shadow-sm flex flex-col gap-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <Cpu className="w-5 h-5 text-purple-600" />
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                    Telemetry Input Parameters
                  </h2>
                </div>
                <button
                  onClick={() => applyPreset(PRESETS[0])}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-purple-700 font-medium transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset to baseline</span>
                </button>
              </div>

              {/* Sliders Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Latency */}
                <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">Latency</span>
                    <span className="font-mono font-bold text-purple-700">{latency} ms</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="250"
                    step="1"
                    value={latency}
                    onChange={(e) => setLatency(Number(e.target.value))}
                    className="w-full accent-purple-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] font-mono text-slate-400 mt-0.5">
                    <span>5 ms</span>
                    <span>Nominal &lt; 50 ms</span>
                    <span>250 ms</span>
                  </div>
                </div>

                {/* Packet Loss */}
                <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">Packet Loss</span>
                    <span className="font-mono font-bold text-purple-700">{packetLoss.toFixed(1)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="15"
                    step="0.1"
                    value={packetLoss}
                    onChange={(e) => setPacketLoss(Number(e.target.value))}
                    className="w-full accent-purple-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] font-mono text-slate-400 mt-0.5">
                    <span>0%</span>
                    <span>Nominal &lt; 1%</span>
                    <span>15%</span>
                  </div>
                </div>

                {/* Throughput */}
                <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">Throughput</span>
                    <span className="font-mono font-bold text-purple-700">{throughput} Mbps</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="1500"
                    step="10"
                    value={throughput}
                    onChange={(e) => setThroughput(Number(e.target.value))}
                    className="w-full accent-purple-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] font-mono text-slate-400 mt-0.5">
                    <span>10 Mbps</span>
                    <span>1500 Mbps</span>
                  </div>
                </div>

                {/* Resource Utilization */}
                <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">Resource Utilization</span>
                    <span className="font-mono font-bold text-purple-700">{resourceUtil.toFixed(1)}%</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="100"
                    step="0.5"
                    value={resourceUtil}
                    onChange={(e) => setResourceUtil(Number(e.target.value))}
                    className="w-full accent-purple-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] font-mono text-slate-400 mt-0.5">
                    <span>5%</span>
                    <span>Nominal &lt; 75%</span>
                    <span>100%</span>
                  </div>
                </div>

                {/* Traffic Load */}
                <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">Traffic Load</span>
                    <span className="font-mono font-bold text-purple-700">{trafficLoad.toFixed(1)}%</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="100"
                    step="0.5"
                    value={trafficLoad}
                    onChange={(e) => setTrafficLoad(Number(e.target.value))}
                    className="w-full accent-purple-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] font-mono text-slate-400 mt-0.5">
                    <span>5%</span>
                    <span>Nominal &lt; 70%</span>
                    <span>100%</span>
                  </div>
                </div>

                {/* Call Drop Rate */}
                <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">Call Drop Rate</span>
                    <span className="font-mono font-bold text-purple-700">{callDropRate.toFixed(2)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="8"
                    step="0.05"
                    value={callDropRate}
                    onChange={(e) => setCallDropRate(Number(e.target.value))}
                    className="w-full accent-purple-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] font-mono text-slate-400 mt-0.5">
                    <span>0%</span>
                    <span>Nominal &lt; 1%</span>
                    <span>8%</span>
                  </div>
                </div>

                {/* Signal Strength */}
                <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">Signal Strength</span>
                    <span className="font-mono font-bold text-purple-700">{signalStrength} dBm</span>
                  </div>
                  <input
                    type="range"
                    min="-120"
                    max="-50"
                    step="1"
                    value={signalStrength}
                    onChange={(e) => setSignalStrength(Number(e.target.value))}
                    className="w-full accent-purple-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] font-mono text-slate-400 mt-0.5">
                    <span>-120 dBm (Poor)</span>
                    <span>-50 dBm (Strong)</span>
                  </div>
                </div>

                {/* Connected Users */}
                <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">Connected Users</span>
                    <span className="font-mono font-bold text-purple-700">{connectedUsers.toLocaleString()}</span>
                  </div>
                  <input
                    type="range"
                    min="100"
                    max="12000"
                    step="100"
                    value={connectedUsers}
                    onChange={(e) => setConnectedUsers(Number(e.target.value))}
                    className="w-full accent-purple-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] font-mono text-slate-400 mt-0.5">
                    <span>100</span>
                    <span>12,000</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-400">
                  Target: POST /api/analyze-telemetry
                </span>
                <button
                  type="button"
                  onClick={handleEvaluate}
                  disabled={isLoading}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-slate-900 hover:bg-purple-700 disabled:bg-slate-300 text-white font-semibold text-xs shadow-sm transition-all cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Evaluating Model Inference...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Evaluate Telemetry Pattern</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Diagnostic Output Panel (5 cols) */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              {errorNotice && (
                <div className="bg-rose-50 border border-rose-200 rounded-[24px] p-5 text-xs text-rose-800 flex flex-col gap-2">
                  <div className="flex items-center gap-2 font-bold">
                    <ServerCrash className="w-4 h-4 text-rose-600" />
                    <span>Inference Service Notice</span>
                  </div>
                  <p className="leading-relaxed">{errorNotice}</p>
                </div>
              )}

              {result ? (
                <div className="bg-white rounded-[28px] p-6 border border-slate-200/80 shadow-md flex flex-col gap-5 animate-page-transition">
                  {/* Result Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <span className="text-xs font-bold uppercase tracking-wider text-purple-700 font-sans">
                      Inference Diagnostic Output
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      Confidence: <strong>{result.confidence_level}</strong>
                    </span>
                  </div>

                  {/* Probability Gauge & Risk Badges */}
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col gap-2.5">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-sans">
                        Predicted Degradation Probability
                      </span>
                      <span className="font-mono text-2xl font-black text-slate-900">
                        {(result.predicted_probability * 100).toFixed(1)}%
                      </span>
                    </div>

                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          result.predicted_probability >= 0.70
                            ? 'bg-rose-500'
                            : result.predicted_probability >= 0.50
                            ? 'bg-orange-500'
                            : result.predicted_probability >= 0.35
                            ? 'bg-amber-400'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, result.predicted_probability * 100)}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <RiskBadge level={result.risk_level} size="sm" />
                      <UrgencyBadge urgency={result.urgency} size="sm" />
                    </div>
                  </div>

                  {/* Priority & Severity Metric Row */}
                  <div className="grid grid-cols-2 gap-3 text-center">
                    <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-sans">
                        Priority Score (0.000 - 1.000)
                      </span>
                      <span className="font-mono text-lg font-black text-purple-700">
                        {result.priority_score.toFixed(4)}
                      </span>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-sans">
                        Operational Severity
                      </span>
                      <span className="font-mono text-lg font-black text-slate-800">
                        {(result.operational_severity_score ?? 0.0).toFixed(3)}
                      </span>
                    </div>
                  </div>

                  {/* Derived Network Health Indicators (Display-only Operational Insights) */}
                  {(() => {
                    const tpPerUser = connectedUsers > 0 ? throughput / connectedUsers : 0.0;
                    const rawSig = ((signalStrength + 105.0) / 50.0) * 100.0;
                    const sigQuality = Math.min(100.0, Math.max(0.0, rawSig));
                    const stressIdx = (trafficLoad + resourceUtil + packetLoss + callDropRate) / 4.0;

                    const tpStatus = connectedUsers === 0 ? 'nominal' : tpPerUser >= 0.15 ? 'nominal' : tpPerUser >= 0.05 ? 'elevated' : 'critical';
                    const sigStatus = sigQuality >= 60 ? 'nominal' : sigQuality >= 30 ? 'elevated' : 'critical';
                    const stressStatus = stressIdx < 50 ? 'nominal' : stressIdx < 75 ? 'elevated' : 'critical';

                    const badgeStyle = (st: string) =>
                      st === 'critical'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : st === 'elevated'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200';

                    const labelText = (st: string) => (st === 'critical' ? 'Critical' : st === 'elevated' ? 'Elevated' : 'Nominal');

                    return (
                      <div className="p-4 bg-purple-50/40 rounded-2xl border border-purple-100 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 text-purple-900 text-xs font-bold font-sans">
                            <Activity className="w-3.5 h-3.5 text-purple-600" />
                            <span className="font-serif italic text-sm">Derived Network Health Indicators</span>
                          </div>
                          <span className="text-[9px] font-mono text-purple-600 bg-purple-100/70 px-2 py-0.5 rounded-full">
                            Display Insights
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {/* 1. Throughput per User */}
                          <div className="p-3 bg-white rounded-xl border border-purple-100 flex flex-col justify-between gap-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-sans">
                                Throughput/User
                              </span>
                              <span className={`px-1.5 py-0.2 rounded text-[8px] font-mono font-bold border ${badgeStyle(tpStatus)}`}>
                                {labelText(tpStatus)}
                              </span>
                            </div>
                            <div className="flex items-baseline gap-1 my-0.5">
                              <span className="font-mono text-base font-black text-slate-900">
                                {connectedUsers > 0 ? tpPerUser.toFixed(4) : '0.0000'}
                              </span>
                              <span className="text-[9px] font-mono text-slate-400">Mbps</span>
                            </div>
                            <span className="text-[10px] text-slate-500 font-sans leading-tight">
                              Bandwidth allocation density across active subscribers.
                            </span>
                          </div>

                          {/* 2. Signal Quality */}
                          <div className="p-3 bg-white rounded-xl border border-purple-100 flex flex-col justify-between gap-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-sans">
                                Signal Quality
                              </span>
                              <span className={`px-1.5 py-0.2 rounded text-[8px] font-mono font-bold border ${badgeStyle(sigStatus)}`}>
                                {labelText(sigStatus)}
                              </span>
                            </div>
                            <div className="flex items-baseline gap-1 my-0.5">
                              <span className="font-mono text-base font-black text-slate-900">
                                {sigQuality.toFixed(1)}%
                              </span>
                              <span className="text-[9px] font-mono text-slate-400">({signalStrength} dBm)</span>
                            </div>
                            <span className="text-[10px] text-slate-500 font-sans leading-tight">
                              Clamped RF link efficiency on standard 50 dB dynamic range.
                            </span>
                          </div>

                          {/* 3. Network Stress Index */}
                          <div className="p-3 bg-white rounded-xl border border-purple-100 flex flex-col justify-between gap-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-sans">
                                Stress Index
                              </span>
                              <span className={`px-1.5 py-0.2 rounded text-[8px] font-mono font-bold border ${badgeStyle(stressStatus)}`}>
                                {labelText(stressStatus)}
                              </span>
                            </div>
                            <div className="flex items-baseline gap-1 my-0.5">
                              <span className="font-mono text-base font-black text-purple-700">
                                {stressIdx.toFixed(1)}%
                              </span>
                              <span className="text-[9px] font-mono text-slate-400">Stress</span>
                            </div>
                            <span className="text-[10px] text-slate-500 font-sans leading-tight">
                              Equally-weighted 4-KPI operational pressure score.
                            </span>
                          </div>
                        </div>

                        <p className="text-[10px] text-purple-700/80 italic font-sans">
                          These indicators are calculated from prediction-time telemetry to support operator interpretation. They are not direct model inputs.
                        </p>
                      </div>
                    );
                  })()}

                  {/* Likely Issue Category */}
                  <div className="p-3.5 bg-amber-50/70 border border-amber-200/70 rounded-2xl flex flex-col gap-1">
                    <div className="flex items-center gap-1.5 text-amber-800 text-[10px] font-bold uppercase tracking-wider font-sans">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      <span>Likely Issue Category</span>
                    </div>
                    <p className="text-xs font-semibold text-slate-900 font-sans">
                      {result.likely_issue_category.replace(/_/g, ' ')}
                    </p>
                  </div>

                  {/* Why this result? section */}
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 text-slate-700 text-xs font-bold font-sans">
                      <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                      <span className="font-serif italic text-sm">Why this result?</span>
                    </div>
                    <div className="flex flex-col gap-1.5 text-xs text-slate-600 font-sans leading-relaxed">
                      {latency >= 80 && (
                        <div className="flex items-start gap-1.5">
                          <span className="text-purple-600 font-bold">•</span>
                          <span>
                            Latency is <strong className="font-mono text-slate-800">{latency} ms</strong>, which is above the nominal threshold of 50 ms.
                          </span>
                        </div>
                      )}
                      {packetLoss >= 1.0 && (
                        <div className="flex items-start gap-1.5">
                          <span className="text-purple-600 font-bold">•</span>
                          <span>
                            Packet loss is <strong className="font-mono text-slate-800">{packetLoss.toFixed(1)}%</strong>, which is above the nominal threshold of 1.0%.
                          </span>
                        </div>
                      )}
                      {signalStrength <= -95 && (
                        <div className="flex items-start gap-1.5">
                          <span className="text-purple-600 font-bold">•</span>
                          <span>
                            RF signal strength is weakened at <strong className="font-mono text-slate-800">{signalStrength} dBm</strong>.
                          </span>
                        </div>
                      )}
                      {signalStrength > -85 && (latency >= 80 || packetLoss >= 2.0) && (
                        <div className="flex items-start gap-1.5">
                          <span className="text-purple-600 font-bold">•</span>
                          <span>
                            RF signal strength remains stable at <strong className="font-mono text-slate-800">{signalStrength} dBm</strong> while transport layer metrics degrade.
                          </span>
                        </div>
                      )}
                      {resourceUtil >= 80 && (
                        <div className="flex items-start gap-1.5">
                          <span className="text-purple-600 font-bold">•</span>
                          <span>
                            Resource utilization is stressed at <strong className="font-mono text-slate-800">{resourceUtil.toFixed(1)}%</strong>.
                          </span>
                        </div>
                      )}
                      <p className="mt-1 pt-2 border-t border-slate-200/60 text-[11px] text-slate-500 italic">
                        {result.explanation}
                      </p>
                    </div>
                  </div>

                  {/* What should the operator check? section */}
                  <div className="p-4 bg-purple-50/70 border border-purple-200/70 rounded-2xl flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 text-purple-800 text-xs font-bold font-sans">
                      <Lightbulb className="w-3.5 h-3.5 text-purple-600" />
                      <span className="font-serif italic text-sm">What should the operator check?</span>
                    </div>
                    <p className="text-xs font-medium text-slate-900 font-sans leading-relaxed">
                      {result.recommended_investigation_area}
                    </p>
                    {result.investigation_checklist && (
                      <div className="mt-2 pt-2 border-t border-purple-200/60 flex flex-col gap-1 font-mono text-[10px] text-purple-950 whitespace-pre-line leading-relaxed">
                        {result.investigation_checklist}
                      </div>
                    )}
                  </div>

                  {/* Comparison Panel */}
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-slate-700 text-xs font-bold font-sans">
                        <FileSearch className="w-3.5 h-3.5 text-slate-500" />
                        <span className="font-serif italic text-sm">Input Threshold Comparison</span>
                      </div>
                      <span className="text-[9px] font-mono text-slate-400">Green / Amber / Rose</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-100">
                        <span className="text-slate-600">Latency</span>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                          latency >= 120 ? 'bg-rose-50 text-rose-700' : latency >= 80 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                        }`}>
                          {latency >= 120 ? 'Critical' : latency >= 80 ? 'Elevated' : 'Nominal'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-100">
                        <span className="text-slate-600">Packet Loss</span>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                          packetLoss >= 4.0 ? 'bg-rose-50 text-rose-700' : packetLoss >= 2.0 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                        }`}>
                          {packetLoss >= 4.0 ? 'Critical' : packetLoss >= 2.0 ? 'Elevated' : 'Nominal'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-100">
                        <span className="text-slate-600">Resource Util</span>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                          resourceUtil >= 90 ? 'bg-rose-50 text-rose-700' : resourceUtil >= 80 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                        }`}>
                          {resourceUtil >= 90 ? 'Critical' : resourceUtil >= 80 ? 'Elevated' : 'Nominal'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-100">
                        <span className="text-slate-600">Traffic Load</span>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                          trafficLoad >= 90 ? 'bg-rose-50 text-rose-700' : trafficLoad >= 80 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                        }`}>
                          {trafficLoad >= 90 ? 'Critical' : trafficLoad >= 80 ? 'Elevated' : 'Nominal'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Clear Disclaimer */}
                  <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-2xl text-[10px] text-slate-400 italic font-sans leading-relaxed">
                    <strong>Disclaimer:</strong> This is an interactive what-if analysis using synthetic telemetry inputs. It does not represent a live network status.
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-[28px] p-8 border border-slate-200/80 shadow-sm flex flex-col items-center justify-center min-h-[380px] text-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
                    <Cpu className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-800">
                    Awaiting Telemetry Evaluation
                  </h3>
                  <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
                    Select a preset scenario or adjust the sliders, then click <strong>Evaluate Telemetry Pattern</strong> to run real-time model inference.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
