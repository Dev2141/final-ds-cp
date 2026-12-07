import React, { useEffect, useState, useCallback } from 'react';
import { useIntelligence, BACKEND_UNAVAILABLE_MESSAGE } from '../context/IntelligenceContext';
import { getNetworkOverview } from '../api/client';
import { NetworkOverviewResponse } from '../types/intelligence';
import { FleetHealthCards } from '../components/overview/FleetHealthCards';
import { OperatingModeSummary } from '../components/overview/OperatingModeSummary';
import { BatchUploadSection } from '../components/overview/BatchUploadSection';
import { ServerCrash, RefreshCw } from 'lucide-react';

const DEFAULT_OVERVIEW_DATA: NetworkOverviewResponse = {
  total_assets: 500,
  healthy_assets: 377,
  watchlist_assets: 85,
  critical_assets: 38,
  high_risk_assets: 230,
  investigation_required_assets: 306,
  active_incidents: 12,
  predicted_high_risk: 230,
  health_score_pct: 87.4,
  operating_mode_counts: {
    surveillance: 427,
    balanced: 306,
    dispatch: 286,
  },
};

export const Overview: React.FC = () => {
  const { isBackendOnline, checkBackend, operatingMode } = useIntelligence();
  const [data, setData] = useState<NetworkOverviewResponse>(DEFAULT_OVERVIEW_DATA);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch data whenever operating mode changes or backend reconnects
  const loadOverviewData = useCallback(() => {
    if (isBackendOnline) {
      setLoading(true);
      setError(null);
      getNetworkOverview(operatingMode)
        .then((res) => {
          if (res) {
            setData(res);
          }
        })
        .catch((err) => {
          setError(err.message || BACKEND_UNAVAILABLE_MESSAGE);
        })
        .finally(() => {
          setLoading(false);
        });
    } else if (isBackendOnline === false) {
      setError(BACKEND_UNAVAILABLE_MESSAGE);
    }
  }, [isBackendOnline, operatingMode]);

  useEffect(() => {
    loadOverviewData();
  }, [loadOverviewData]);

  return (
    <div className="w-full max-w-7xl mx-auto flex flex-col gap-8 pb-12 animate-page-transition">
      {/* 1. Page Title & Narrative Subtitle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Network <span className="font-serif italic text-purple-700 font-normal">Overview</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1 font-normal">
            AI-powered degradation-risk intelligence across {data.total_assets.toLocaleString()} synthetic network assets.
          </p>
        </div>
      </div>

      {/* Backend Offline Warning Banner */}
      {isBackendOnline === false && (
        <div className="w-full bg-amber-50 rounded-2xl p-4 md:p-5 border border-amber-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <ServerCrash className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-amber-950">Backend Server Offline</h3>
              <p className="text-xs text-amber-800">
                Run <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono text-amber-900">uvicorn backend.server:app --port 8000</code> in your terminal to connect live.
              </p>
            </div>
          </div>
          <button
            onClick={() => checkBackend()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shadow transition-all cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Connection</span>
          </button>
        </div>
      )}

      {/* Connected Dashboard Content */}
      <div className="flex flex-col gap-8">
        {/* Fleet Summary Cards */}
        <FleetHealthCards data={data} mode={operatingMode} />

        {/* Operating Mode Selector & Explanation Cards */}
        <OperatingModeSummary alertCounts={data.operating_mode_counts} />

        {/* Batch Dataset Evaluation & Triage Results */}
        <BatchUploadSection onUploadSuccess={loadOverviewData} />
      </div>
    </div>
  );
};
