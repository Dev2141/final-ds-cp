import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { ServerCrash, RefreshCw, Loader2, Sparkles, Server } from 'lucide-react';
import { useIntelligence, BACKEND_UNAVAILABLE_MESSAGE } from '../context/IntelligenceContext';
import { getAssetDetail, getAssetHistory } from '../api/client';
import { AssetDetailResponse, AssetHistoryResponse } from '../types/intelligence';
import { AmbientGlow } from '../components/common/AmbientGlow';
import { AssetIdentityHeader } from '../components/assetdetail/AssetIdentityHeader';
import { TelemetryKPICards } from '../components/assetdetail/TelemetryKPICards';
import { DerivedNetworkHealthIndicators } from '../components/assetdetail/DerivedNetworkHealthIndicators';
import { TelemetryCharts } from '../components/assetdetail/TelemetryCharts';
import { PredictionCard } from '../components/assetdetail/PredictionCard';
import { ExplanationNarrative } from '../components/assetdetail/ExplanationAndChecklist';
import { AssetActionPanel } from '../components/assetdetail/AssetActionPanel';
import { QuickActionModal } from '../components/workqueue/QuickActionModal';
import { WorkQueueItem } from '../types/intelligence';
import { ChevronDown, ChevronRight, ShieldAlert } from 'lucide-react';

// ─── Skeleton ─────────────────────────────────────────────────────────────────

const SkeletonBlock: React.FC<{ h?: string }> = ({ h = 'h-32' }) => (
  <div
    className={`bg-white rounded-[28px] border border-slate-200/80 shadow-sm ${h} animate-pulse`}
  />
);

// ─── Main component ───────────────────────────────────────────────────────────

export const AssetDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const assetId = id || '';
  const timestamp = searchParams.get('timestamp') || undefined;
  const { isBackendOnline, checkBackend } = useIntelligence();

  const [detail, setDetail] = useState<AssetDetailResponse | null>(null);
  const [history, setHistory] = useState<AssetHistoryResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Modal state (reuse QuickActionModal from workqueue)
  type ModalAction = 'create_investigation_task' | 'add_to_watchlist';
  const [modalAction, setModalAction] = useState<ModalAction | null>(null);

  // Demonstration Ground Truth Collapsible Section (collapsed by default)
  const [showDemonstrationGt, setShowDemonstrationGt] = useState<boolean>(false);

  // ── Fetch detail ──────────────────────────────────────────────────────────

  const fetchDetail = () => {
    if (!assetId) return;
    setLoadingDetail(true);
    setDetailError(null);
    getAssetDetail(assetId, timestamp)
      .then(setDetail)
      .catch((err) => setDetailError(err.message || BACKEND_UNAVAILABLE_MESSAGE))
      .finally(() => setLoadingDetail(false));
  };

  const fetchHistory = () => {
    if (!assetId) return;
    setLoadingHistory(true);
    setHistoryError(null);
    getAssetHistory(assetId, timestamp)
      .then(setHistory)
      .catch((err) => setHistoryError(err.message || BACKEND_UNAVAILABLE_MESSAGE))
      .finally(() => setLoadingHistory(false));
  };

  useEffect(() => {
    if (!isBackendOnline) return;
    fetchDetail();
    fetchHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBackendOnline, assetId, timestamp]);

  // ── Compose a minimal WorkQueueItem stub for modal (uses obs fields) ──────

  const modalItem: WorkQueueItem | null =
    detail && detail.latest_observation
      ? {
          Work_Queue_Rank: 0,
          Asset_ID: detail.asset_id,
          Timestamp: detail.latest_observation.Timestamp,
          Asset_Type: detail.asset_type,
          Region: detail.region,
          Continent: detail.continent,
          City: detail.city,
          Country: detail.country,
          Connected_Users: detail.latest_observation.Connected_Users,
          Predicted_Probability: detail.latest_observation.Predicted_Probability,
          Risk_Level: detail.latest_observation.Risk_Level,
          Likely_Issue_Category: detail.latest_observation.Likely_Issue_Category,
          Priority_Score: detail.latest_observation.Priority_Score,
          Recommended_Urgency: detail.latest_observation.Recommended_Urgency,
          Recommended_Action_Category:
            detail.latest_observation.Recommended_Action_Category,
          Recommended_Action: detail.latest_observation.Recommended_Action,
          Evidence_Summary: '',
          Investigation_Checklist: detail.latest_observation.Investigation_Checklist,
        }
      : null;

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="relative w-full max-w-screen-xl mx-auto flex flex-col gap-6 pb-16 animate-page-transition">
      <AmbientGlow />

      {/* ── No asset ID ───────────────────────────────────────────────────── */}
      {!assetId && (
        <div className="bg-white rounded-[28px] p-12 border border-slate-200 shadow-sm text-center flex flex-col items-center gap-4">
          <p className="text-sm text-slate-500">No asset ID specified in the URL.</p>
          <Link
            to="/work-queue"
            className="text-xs font-semibold text-purple-600 hover:text-purple-700 transition-colors"
          >
            ← Back to Work Queue
          </Link>
        </div>
      )}

      {/* ── Backend offline ───────────────────────────────────────────────── */}
      {assetId && isBackendOnline === false && (
        <>
          {/* Back nav still visible */}
          <Link
            to="/work-queue"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-purple-600 transition-colors w-fit group"
          >
            <span className="group-hover:-translate-x-0.5 transition-transform">←</span>
            Back to Work Queue
          </Link>

          <div className="w-full bg-white rounded-[28px] p-12 border border-rose-200 shadow-sm flex flex-col items-center text-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center">
              <ServerCrash className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Backend Connection Required</h2>
              <p className="text-sm text-rose-700 mt-1.5 max-w-md leading-relaxed">
                {BACKEND_UNAVAILABLE_MESSAGE}
              </p>
              <p className="font-mono text-xs text-slate-400 mt-2">
                Requested asset: <strong>{assetId}</strong>
              </p>
            </div>
            <button
              onClick={checkBackend}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-all shadow-sm"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Connection
            </button>
          </div>
        </>
      )}

      {/* ── Checking / initial load ───────────────────────────────────────── */}
      {assetId && isBackendOnline === null && (
        <div className="flex flex-col gap-5">
          <div className="h-6 w-32 bg-slate-100 rounded-full animate-pulse" />
          <SkeletonBlock h="h-48" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonBlock key={i} h="h-28" />
            ))}
          </div>
          <SkeletonBlock h="h-72" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <SkeletonBlock h="h-64" />
            <SkeletonBlock h="h-64" />
          </div>
        </div>
      )}

      {/* ── Backend online ────────────────────────────────────────────────── */}
      {assetId && isBackendOnline === true && (
        <>
          {/* Loading detail */}
          {loadingDetail && (
            <div className="flex flex-col gap-5">
              <div className="h-6 w-32 bg-slate-100 rounded-full animate-pulse" />
              <SkeletonBlock h="h-48" />
              <p className="text-center text-xs text-slate-400 animate-pulse flex items-center justify-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Loading asset intelligence for {assetId}…
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {Array.from({ length: 8 }).map((_, i) => (
                  <SkeletonBlock key={i} h="h-28" />
                ))}
              </div>
            </div>
          )}

          {/* Detail error */}
          {!loadingDetail && detailError && (
            <>
              <Link
                to="/work-queue"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-purple-600 transition-colors w-fit"
              >
                ← Back to Work Queue
              </Link>
              <div className="bg-white rounded-[28px] p-10 border border-rose-200 shadow-sm flex flex-col items-center text-center gap-4">
                <ServerCrash className="w-8 h-8 text-rose-400" />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Asset intelligence unavailable
                  </p>
                  <p className="text-xs text-rose-600 mt-1 max-w-sm">{detailError}</p>
                </div>
                <button
                  onClick={fetchDetail}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-sm transition-all"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </button>
              </div>
            </>
          )}

          {/* Data loaded */}
          {!loadingDetail && !detailError && detail && (
            <div className="flex flex-col gap-6">

              {/* 1. Asset identity header (back nav inside) */}
              <AssetIdentityHeader
                data={detail}
                onCreateTask={() => setModalAction('create_investigation_task')}
                onAddWatchlist={() => setModalAction('add_to_watchlist')}
                actionLoading={false}
              />

              {/* Simulated Observation Banner */}
              {detail.latest_observation?.is_simulated_initial_observation && (
                <div className="bg-gradient-to-r from-purple-50 via-indigo-50 to-purple-50 border border-purple-200/80 rounded-[22px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-purple-100/90 border border-purple-200 flex items-center justify-center text-purple-700 shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-purple-950 font-sans">
                          Initial Simulated Observation
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-purple-200 text-purple-800">
                          PROVISIONED SITE
                        </span>
                      </div>
                      <p className="text-[11px] text-purple-800 mt-0.5 font-sans">
                        First observation generated during asset provisioning demonstration. ML model inference evaluated on-the-fly.
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] text-purple-600 font-mono hidden md:inline-block">
                    Synthetic Baseline Inference
                  </span>
                </div>
              )}

              {/* Safe Initial State Notice (No Telemetry Yet) */}
              {!detail.latest_observation && (
                <div className="bg-white rounded-[28px] p-10 border border-slate-200/80 shadow-sm text-center flex flex-col items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center">
                    <Server className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 font-sans">
                      Safe Initial Provisioning State
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-md font-sans leading-relaxed">
                      This asset is cataloged with <strong>No Telemetry Yet</strong>. No degradation predictions or work queue alerts have been generated. Real-time telemetry ingestion will begin during the next collection cycle.
                    </p>
                  </div>
                </div>
              )}

              {/* 2. 8 KPI telemetry cards */}
              {detail.latest_observation && (
                <TelemetryKPICards obs={detail.latest_observation} />
              )}

              {/* 2b. Derived Network Health Indicators */}
              {detail.latest_observation && (
                <DerivedNetworkHealthIndicators obs={detail.latest_observation} />
              )}

              {/* 3. Historical trend charts */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Historical Telemetry Trend
                  </h2>
                  {loadingHistory && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />
                  )}
                </div>
                {loadingHistory && <SkeletonBlock h="h-72" />}
                {!loadingHistory && historyError && (
                  <div className="bg-white rounded-[28px] border border-slate-200 shadow-sm p-8 text-center flex flex-col items-center gap-3">
                    <p className="text-xs text-slate-400">{historyError}</p>
                    <button
                      onClick={fetchHistory}
                      className="text-xs text-purple-600 hover:text-purple-700 font-medium transition-colors"
                    >
                      Retry loading history
                    </button>
                  </div>
                )}
                {!loadingHistory && !historyError && history && (
                  <TelemetryCharts
                    history={history.history}
                    assetId={assetId}
                  />
                )}
              </div>

              {/* 4. AI Prediction & AI Explanation Narrative Side by Side */}
              {detail.latest_observation && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                  <PredictionCard obs={detail.latest_observation} />
                  <ExplanationNarrative obs={detail.latest_observation} />
                </div>
              )}

              {/* 5. Operator Actions (Compact, Placed Below) */}
              <AssetActionPanel
                assetId={detail.asset_id}
                urgency={detail.latest_observation?.Recommended_Urgency ?? 'Low'}
                probability={detail.latest_observation?.Predicted_Probability ?? 0}
              />

              {/* 6. Demonstration Ground Truth (Collapsed by Default) */}
              <div className="bg-white rounded-[24px] border border-slate-200/80 shadow-xs overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowDemonstrationGt((prev) => !prev)}
                  className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <ShieldAlert className="w-4 h-4 text-purple-600" />
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Demonstration Ground Truth
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                      Audit Only
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <span>{showDemonstrationGt ? 'Hide' : 'Expand'}</span>
                    {showDemonstrationGt ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </div>
                </button>

                {showDemonstrationGt && (
                  <div className="px-6 pb-6 pt-2 border-t border-slate-100 flex flex-col gap-3 animate-page-transition">
                    <div className="p-4 bg-amber-50/70 border border-amber-200/70 rounded-2xl text-xs text-amber-900 leading-relaxed font-sans">
                      <strong>Evaluation Notice: </strong>
                      This information is synthetic ground truth used for evaluation. It is not a live network status.
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                          Simulation Mode
                        </span>
                        <span className="font-mono text-slate-800 font-semibold">
                          Synthetic Telemetry
                        </span>
                      </div>

                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                          Evaluation Target
                        </span>
                        <span className="font-mono text-slate-800 font-semibold">
                          Degradation_Next_6h
                        </span>
                      </div>

                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                          Validation Baseline
                        </span>
                        <span className="font-mono text-slate-800 font-semibold">
                          HistGradientBoosting
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 7. Governance footer */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-[20px] px-5 py-3.5 text-[11px] text-slate-400 leading-relaxed">
                <strong className="text-slate-500">Important:</strong> NEXUSNET is an AI-powered
                decision-support system trained on synthetic telecom telemetry. Predictions,
                explanations, and investigation checklists are pattern-based assessments to assist
                operator triage — not confirmed diagnoses of physical network causes. All
                investigation and resolution actions require human operator judgment.
              </div>
            </div>
          )}
        </>
      )}

      {/* Quick Action Modal */}
      {modalItem && modalAction && (
        <QuickActionModal
          item={modalItem}
          actionType={modalAction}
          onClose={() => setModalAction(null)}
          onSuccess={() => {}}
        />
      )}
    </div>
  );
};
