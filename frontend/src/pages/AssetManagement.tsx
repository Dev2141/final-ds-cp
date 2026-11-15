import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useIntelligence, BACKEND_UNAVAILABLE_MESSAGE } from '../context/IntelligenceContext';
import { getAssets } from '../api/client';
import { AssetItem } from '../types/intelligence';
import { AmbientGlow } from '../components/common/AmbientGlow';
import { AssetSummaryCards } from '../components/management/AssetSummaryCards';
import {
  AssetFilters,
  AssetFilterState,
  INITIAL_ASSET_FILTERS,
  AssetSortKey,
} from '../components/management/AssetFilters';
import { AssetListTable } from '../components/management/AssetListTable';
import { AddAssetModal } from '../components/management/AddAssetModal';
import { ServerCrash, RefreshCw, Plus, RotateCcw, Loader2, Database } from 'lucide-react';

const PAGE_SIZE = 20;

export const AssetManagement: React.FC = () => {
  const { isBackendOnline, checkBackend } = useIntelligence();

  const [rawAssets, setRawAssets] = useState<AssetItem[]>([]);
  const [totalCatalogCount, setTotalCatalogCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Filter state
  const [filters, setFilters] = useState<AssetFilterState>(INITIAL_ASSET_FILTERS);

  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Provisioning modal state
  const [isProvisionModalOpen, setIsProvisionModalOpen] = useState<boolean>(false);

  // Safe newly provisioned banner message
  const [provisionBanner, setProvisionBanner] = useState<string | null>(null);

  // Fetch asset catalog from backend
  const fetchInventory = useCallback(async () => {
    if (!isBackendOnline) return;
    setLoading(true);
    setError(null);

    try {
      // Query catalog
      const res = await getAssets({ limit: 1000 });
      setRawAssets(res.assets || []);
      setTotalCatalogCount(res.total || res.assets?.length || 0);
    } catch (err: any) {
      setError(err.message || BACKEND_UNAVAILABLE_MESSAGE);
    } finally {
      setLoading(false);
    }
  }, [isBackendOnline]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  // Extract unique countries dynamically from current asset catalog
  const availableCountries = useMemo(() => {
    const set = new Set<string>();
    rawAssets.forEach((a) => {
      if (a.country) set.add(a.country);
    });
    return Array.from(set).sort();
  }, [rawAssets]);

  // Filter & Sort pipeline
  const filteredAssets = useMemo(() => {
    const list = rawAssets.filter((asset) => {
      // Free text search: asset ID, name, city, country, or type
      if (filters.search) {
        const q = filters.search.toLowerCase().trim();
        const haystack = [
          asset.asset_id,
          asset.asset_name || '',
          asset.city || '',
          asset.country || '',
          asset.region || '',
          asset.continent || '',
          asset.asset_type || '',
        ]
          .join(' ')
          .toLowerCase();

        if (!haystack.includes(q)) return false;
      }

      // Asset Type
      if (filters.assetType && asset.asset_type !== filters.assetType) {
        return false;
      }

      // Technology
      if (filters.technology && asset.technology !== filters.technology) {
        return false;
      }

      // Continent
      if (filters.continent) {
        const target = filters.continent.toLowerCase();
        const c = (asset.continent || '').toLowerCase();
        const r = (asset.region || '').toLowerCase();
        if (!c.includes(target) && !r.includes(target)) return false;
      }

      // Country
      if (filters.country && asset.country !== filters.country) {
        return false;
      }

      // Risk Level
      if (filters.riskLevel && asset.risk_level !== filters.riskLevel) {
        return false;
      }

      // Urgency
      if (filters.urgency && asset.urgency !== filters.urgency) {
        return false;
      }

      // Telemetry availability
      if (filters.telemetry === 'with_telemetry' && asset.has_telemetry === false) {
        return false;
      }
      if (filters.telemetry === 'without_telemetry' && asset.has_telemetry !== false) {
        return false;
      }

      return true;
    });

    // Sort
    const sorted = [...list].sort((a, b) => {
      let comp = 0;
      switch (filters.sortKey) {
        case 'asset_id':
          comp = a.asset_id.localeCompare(b.asset_id);
          break;
        case 'asset_type':
          comp = a.asset_type.localeCompare(b.asset_type);
          break;
        case 'connected_users':
          comp = (a.connected_users || 0) - (b.connected_users || 0);
          break;
        case 'latest_probability':
          comp = (a.latest_probability ?? -1) - (b.latest_probability ?? -1);
          break;
        case 'risk_level': {
          const rankMap: Record<string, number> = { Critical: 4, High: 3, Medium: 2, Low: 1 };
          comp = (rankMap[a.risk_level || ''] || 0) - (rankMap[b.risk_level || ''] || 0);
          break;
        }
        case 'urgency': {
          const rankMap: Record<string, number> = { Critical: 4, High: 3, Medium: 2, Low: 1 };
          comp = (rankMap[a.urgency || ''] || 0) - (rankMap[b.urgency || ''] || 0);
          break;
        }
        default:
          comp = a.asset_id.localeCompare(b.asset_id);
      }

      return filters.sortDir === 'asc' ? comp : -comp;
    });

    return sorted;
  }, [rawAssets, filters]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filters]);

  const handleFilterChange = useCallback((patch: Partial<AssetFilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_ASSET_FILTERS);
  }, []);

  const handleSortChange = useCallback((key: AssetSortKey) => {
    setFilters((prev) => ({
      ...prev,
      sortKey: key,
      sortDir: prev.sortKey === key && prev.sortDir === 'asc' ? 'desc' : 'asc',
    }));
  }, []);

  // Handler when a new asset is provisioned
  const handleAssetCreated = (newAsset: AssetItem) => {
    setRawAssets((prev) => [newAsset, ...prev]);
    setTotalCatalogCount((prev) => prev + 1);
    if (newAsset.has_telemetry) {
      setProvisionBanner(
        `Asset ${newAsset.asset_id} successfully provisioned with initial simulated telemetry. Model evaluation completed (${((newAsset.latest_probability || 0) * 100).toFixed(1)}% predicted probability, ${newAsset.status} status).`
      );
    } else {
      setProvisionBanner(
        `Asset ${newAsset.asset_id} successfully provisioned into registry. Safe state: No telemetry available yet. Prediction will appear after the next scheduled observation.`
      );
    }
  };

  return (
    <div className="relative w-full max-w-7xl mx-auto flex flex-col gap-6 pb-16 animate-page-transition">
      <AmbientGlow />

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Asset <span className="font-serif italic text-purple-700 font-normal">Inventory</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Search, inspect, and manage the worldwide NEXUSNET asset fleet.
          </p>
        </div>

        <button
          onClick={() => setIsProvisionModalOpen(true)}
          disabled={!isBackendOnline}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-900 hover:bg-purple-700 disabled:bg-slate-300 text-white font-semibold text-xs shadow-sm transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Provision New Asset</span>
        </button>
      </div>

      {/* Safe Post-Provisioning Banner */}
      {provisionBanner && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-[20px] flex items-center justify-between gap-4 text-xs text-emerald-800 animate-page-transition">
          <div>
            <strong>Catalog Update: </strong>
            <span>{provisionBanner}</span>
          </div>
          <button
            onClick={() => setProvisionBanner(null)}
            className="text-emerald-700 hover:text-emerald-900 font-bold px-2 py-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* Backend Unavailable Notice */}
      {isBackendOnline === false && (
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

      {/* Backend Online View */}
      {isBackendOnline && (
        <div className="flex flex-col gap-6">
          {/* Dynamic Summary KPI Cards */}
          <AssetSummaryCards
            assets={filteredAssets}
            totalCatalogCount={totalCatalogCount}
          />

          {/* Search & Multi-Criteria Filters Bar */}
          <AssetFilters
            filters={filters}
            onFilterChange={handleFilterChange}
            onReset={handleResetFilters}
            availableCountries={availableCountries}
            totalAssets={rawAssets.length}
            filteredCount={filteredAssets.length}
          />

          {/* Table Container with Loading / Error / Empty States */}
          {loading ? (
            <div className="w-full bg-white rounded-[28px] border border-slate-200/80 shadow-sm p-16 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
              <p className="text-sm font-semibold text-slate-700">Loading asset inventory…</p>
              <p className="text-xs text-slate-400 font-mono">
                Querying GET /api/assets from FastAPI backend
              </p>
            </div>
          ) : error ? (
            <div className="w-full bg-white rounded-[28px] border border-rose-200 shadow-sm p-12 flex flex-col items-center justify-center gap-4 text-center">
              <ServerCrash className="w-10 h-10 text-rose-500" />
              <p className="text-sm font-bold text-slate-900">Asset Inventory Unavailable</p>
              <p className="text-xs text-rose-700 max-w-md">{error}</p>
              <button
                onClick={fetchInventory}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-900 text-white font-semibold text-xs shadow-sm hover:bg-slate-800 transition-all cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry Connection</span>
              </button>
            </div>
          ) : filteredAssets.length === 0 ? (
            <div className="w-full bg-white rounded-[28px] border border-slate-200/80 shadow-sm p-16 flex flex-col items-center justify-center gap-4 text-center">
              <div className="w-16 h-16 rounded-3xl bg-slate-100 flex items-center justify-center text-slate-400">
                <Database className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">
                  No assets match the selected filters.
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  Adjust your search keyword or clear specific filters to view catalog entries.
                </p>
              </div>
              <button
                onClick={handleResetFilters}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-slate-900 text-white font-semibold text-xs shadow-sm hover:bg-purple-700 transition-all cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            </div>
          ) : (
            <AssetListTable
              items={filteredAssets}
              sortKey={filters.sortKey}
              sortDir={filters.sortDir}
              onSortChange={handleSortChange}
              currentPage={currentPage}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          )}

          {/* Governance Footer Disclaimer */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-[20px] p-4 text-[11px] text-slate-500 leading-relaxed">
            <span className="font-bold text-slate-700 uppercase tracking-wider block mb-1">
              Asset Registry & Telemetry Governance
            </span>
            Predicted Degradation Probabilities and Risk Levels shown in the inventory are pattern-based assessments derived from supervised telemetry features. Newly provisioned assets begin in a safe state with no telemetry streaming until connected to monitoring collectors.
          </div>
        </div>
      )}

      {/* Provision New Asset Modal */}
      <AddAssetModal
        isOpen={isProvisionModalOpen}
        onClose={() => setIsProvisionModalOpen(false)}
        onAssetCreated={handleAssetCreated}
        existingCount={totalCatalogCount}
      />
    </div>
  );
};
