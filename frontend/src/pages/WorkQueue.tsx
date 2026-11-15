import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { ServerCrash, RefreshCw } from 'lucide-react';
import { useIntelligence, BACKEND_UNAVAILABLE_MESSAGE } from '../context/IntelligenceContext';
import { getWorkQueue } from '../api/client';
import { WorkQueueResponse, WorkQueueItem } from '../types/intelligence';
import { AmbientGlow } from '../components/common/AmbientGlow';
import { WorkQueueHeader } from '../components/workqueue/WorkQueueHeader';
import { WorkQueueFilters, WorkQueueFilterState, SortKey, SortDir } from '../components/workqueue/WorkQueueFilters';
import { WorkQueueTable } from '../components/workqueue/WorkQueueTable';
import { QuickActionModal } from '../components/workqueue/QuickActionModal';

// ─── Constants ───────────────────────────────────────────────────────────────

const PAGE_SIZE = 20;

const DEFAULT_FILTERS: WorkQueueFilterState = {
  search: '',
  assetType: '',
  continent: '',
  urgency: '',
  likelyIssue: '',
  sortKey: 'Priority_Score',
  sortDir: 'desc',
};

const URGENCY_ORDER: Record<string, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

// ─── Skeleton rows ────────────────────────────────────────────────────────────

const SkeletonTable: React.FC = () => (
  <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-sm overflow-hidden">
    <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-3 flex gap-6">
      {['w-6', 'w-24', 'w-28', 'w-32', 'w-16', 'w-20', 'w-16', 'w-28', 'w-16', 'w-20'].map(
        (w, i) => (
          <div key={i} className={`h-3 ${w} bg-slate-200/70 rounded-full animate-pulse`} />
        )
      )}
    </div>
    {Array.from({ length: 8 }).map((_, i) => (
      <div
        key={i}
        className="border-b border-slate-100 px-4 py-3.5 flex gap-6 items-center"
        style={{ opacity: 1 - i * 0.1 }}
      >
        {['w-6', 'w-24', 'w-28', 'w-32', 'w-16', 'w-14', 'w-16', 'w-28', 'w-16', 'w-24'].map(
          (w, j) => (
            <div
              key={j}
              className={`h-2.5 ${w} bg-slate-100 rounded-full animate-pulse`}
              style={{ animationDelay: `${(i * 10 + j) * 30}ms` }}
            />
          )
        )}
      </div>
    ))}
    <p className="text-center text-xs text-slate-400 py-4 animate-pulse">
      Loading work queue data…
    </p>
  </div>
);

// ─── Main page ────────────────────────────────────────────────────────────────

export const WorkQueue: React.FC = () => {
  const { isBackendOnline, checkBackend, operatingMode } = useIntelligence();

  const [data, setData] = useState<WorkQueueResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<WorkQueueFilterState>(DEFAULT_FILTERS);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Modal state
  type ModalAction = 'create_investigation_task' | 'add_to_watchlist';
  const [modalItem, setModalItem] = useState<WorkQueueItem | null>(null);
  const [modalAction, setModalAction] = useState<ModalAction>('create_investigation_task');

  // ── Fetch ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!isBackendOnline) return;
    setLoading(true);
    setError(null);
    getWorkQueue(operatingMode)
      .then((res) => {
        setData(res);
        setCurrentPage(1); // reset pagination on mode change
      })
      .catch((err) => {
        setError(err.message || BACKEND_UNAVAILABLE_MESSAGE);
      })
      .finally(() => setLoading(false));
  }, [isBackendOnline, operatingMode]);

  // ── Filter + sort pipeline ─────────────────────────────────────────────────

  const filteredSorted = useMemo(() => {
    const raw = data?.items ?? [];

    const q = filters.search.toLowerCase().trim();

    const filtered = raw.filter((item) => {
      // Search: asset ID, city, country, region, asset type
      if (q) {
        const haystack = [
          item.Asset_ID,
          item.Asset_Type,
          item.Region,
          item.City ?? '',
          item.Country ?? '',
          item.Continent ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      // Asset type filter
      if (filters.assetType && item.Asset_Type !== filters.assetType) return false;

      // Continent / region filter
      if (filters.continent) {
        const c = (item.Continent ?? '').toLowerCase();
        const r = (item.Region ?? '').toLowerCase();
        const target = filters.continent.toLowerCase();
        if (!c.includes(target) && !r.includes(target)) return false;
      }

      // Urgency filter
      if (
        filters.urgency &&
        item.Recommended_Urgency.toLowerCase() !== filters.urgency.toLowerCase()
      )
        return false;

      // Likely issue filter
      if (filters.likelyIssue && item.Likely_Issue_Category !== filters.likelyIssue) return false;

      return true;
    });

    // Sort
    const sorted = [...filtered].sort((a, b) => {
      let va: number;
      let vb: number;

      switch (filters.sortKey) {
        case 'Priority_Score':
          va = a.Priority_Score;
          vb = b.Priority_Score;
          break;
        case 'Predicted_Probability':
          va = a.Predicted_Probability;
          vb = b.Predicted_Probability;
          break;
        case 'Connected_Users':
          va = a.Connected_Users;
          vb = b.Connected_Users;
          break;
        case 'Recommended_Urgency':
          va = URGENCY_ORDER[a.Recommended_Urgency.toLowerCase()] ?? 0;
          vb = URGENCY_ORDER[b.Recommended_Urgency.toLowerCase()] ?? 0;
          break;
        default:
          va = a.Priority_Score;
          vb = b.Priority_Score;
      }

      return filters.sortDir === 'desc' ? vb - va : va - vb;
    });

    return sorted;
  }, [data, filters]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filters]);

  // ── Filter handlers ────────────────────────────────────────────────────────

  const handleFilterChange = useCallback((patch: Partial<WorkQueueFilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleReset = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  // ── Sort handler ───────────────────────────────────────────────────────────

  const handleSortChange = useCallback(
    (key: SortKey) => {
      setFilters((prev) => ({
        ...prev,
        sortKey: key,
        sortDir: prev.sortKey === key && prev.sortDir === 'desc' ? 'asc' : 'desc',
      }));
    },
    []
  );

  // ── Modal handlers ─────────────────────────────────────────────────────────

  const openCreateTask = useCallback((item: WorkQueueItem) => {
    setModalItem(item);
    setModalAction('create_investigation_task');
  }, []);

  const openAddWatchlist = useCallback((item: WorkQueueItem) => {
    setModalItem(item);
    setModalAction('add_to_watchlist');
  }, []);

  const closeModal = useCallback(() => {
    setModalItem(null);
  }, []);

  const handleActionSuccess = useCallback(
    (_ticketId: string, _actionType: ModalAction) => {
      // Keep modal open to show success state — user dismisses
    },
    []
  );

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="relative w-full max-w-screen-2xl mx-auto flex flex-col gap-6 pb-16 animate-page-transition">
      {/* Ambient glows */}
      <AmbientGlow />

      {/* Page header — always visible */}
      <WorkQueueHeader data={data} />

      {/* ── Backend offline ───────────────────────────────────────────────── */}
      {isBackendOnline === false && (
        <div className="w-full bg-white rounded-[28px] p-10 border border-rose-200 shadow-sm flex flex-col items-center text-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center">
            <ServerCrash className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Backend Connection Required</h2>
            <p className="text-sm text-rose-700 mt-1.5 max-w-md leading-relaxed">
              {BACKEND_UNAVAILABLE_MESSAGE}
            </p>
          </div>
          <button
            onClick={() => checkBackend()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-all shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Connection
          </button>
        </div>
      )}

      {/* ── Backend checking / loading ────────────────────────────────────── */}
      {isBackendOnline === null && (
        <SkeletonTable />
      )}

      {/* ── Backend online ────────────────────────────────────────────────── */}
      {isBackendOnline === true && (
        <>
          {/* Error from API */}
          {error && !loading && (
            <div className="w-full bg-white rounded-[28px] p-10 border border-rose-200 shadow-sm flex flex-col items-center text-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center">
                <ServerCrash className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Work Queue Unavailable</h2>
                <p className="text-sm text-rose-700 mt-1.5 max-w-md leading-relaxed">{error}</p>
              </div>
              <button
                onClick={() => {
                  setError(null);
                  setLoading(true);
                  getWorkQueue(operatingMode)
                    .then(setData)
                    .catch((e) => setError(e.message || BACKEND_UNAVAILABLE_MESSAGE))
                    .finally(() => setLoading(false));
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-all shadow-sm"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry Connection
              </button>
            </div>
          )}

          {/* Loading skeleton */}
          {loading && <SkeletonTable />}

          {/* Data loaded */}
          {!loading && !error && data && (
            <>
              {/* Filters bar */}
              <WorkQueueFilters
                filters={filters}
                onFilterChange={handleFilterChange}
                onReset={handleReset}
                totalItems={data.total_flagged}
                filteredCount={filteredSorted.length}
              />

              {/* Work queue table / cards */}
              <WorkQueueTable
                items={filteredSorted}
                sortKey={filters.sortKey}
                sortDir={filters.sortDir}
                onSortChange={handleSortChange}
                onCreateTask={openCreateTask}
                onAddWatchlist={openAddWatchlist}
                currentPage={currentPage}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
              />

              {/* Empty state after filters */}
              {filteredSorted.length === 0 && (
                <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-sm p-14 flex flex-col items-center gap-4 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    No assets match the selected filters.
                  </p>
                  <p className="text-xs text-slate-400">
                    Adjust your search or filters to view flagged assets.
                  </p>
                  <button
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 text-xs text-slate-600 font-medium hover:bg-slate-50 transition-all"
                  >
                    Reset Filters
                  </button>
                </div>
              )}

              {/* Governance disclaimer */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-[20px] px-5 py-3 text-[11px] text-slate-400 leading-relaxed max-w-3xl">
                <strong className="text-slate-500">Important:</strong> NEXUSNET predictions are
                pattern-based assessments from a supervised ML model trained on synthetic telemetry
                data. They support operator decision-making and are not confirmed diagnostics.
                Recommended investigation areas are general guidance — not evidence-backed
                conclusions about specific physical causes.
              </div>
            </>
          )}
        </>
      )}

      {/* Quick action modal */}
      {modalItem && (
        <QuickActionModal
          item={modalItem}
          actionType={modalAction}
          onClose={closeModal}
          onSuccess={handleActionSuccess}
        />
      )}
    </div>
  );
};
