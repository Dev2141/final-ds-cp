import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useIntelligence, BACKEND_UNAVAILABLE_MESSAGE } from '../context/IntelligenceContext';
import { getMapAssets } from '../api/client';
import { MapAssetsResponse, MapAssetPoint } from '../types/intelligence';
import { ModeSelectorPill } from '../components/common/ModeSelectorPill';
import { AmbientGlow } from '../components/common/AmbientGlow';
import { MapSummaryCards } from '../components/map/MapSummaryCards';
import { MapLegend } from '../components/map/MapLegend';
import { MapFilters, MapFilterState, INITIAL_MAP_FILTERS } from '../components/map/MapFilters';
import { GlobalNetworkMap } from '../components/map/GlobalNetworkMap';
import { AssetDrawer } from '../components/map/AssetDrawer';
import { ServerCrash, RefreshCw, Loader2, RotateCcw, MapPin } from 'lucide-react';

export const NetworkMap: React.FC = () => {
  const { isBackendOnline, checkBackend, operatingMode } = useIntelligence();

  const [data, setData] = useState<MapAssetsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Selected asset for slide-out drawer
  const [selectedAsset, setSelectedAsset] = useState<MapAssetPoint | null>(null);

  // Filters state
  const [filters, setFilters] = useState<MapFilterState>(INITIAL_MAP_FILTERS);

  // Fetch geographic asset points whenever operating mode or backend availability changes
  const fetchMapData = useCallback(() => {
    if (!isBackendOnline) return;
    setLoading(true);
    setError(null);
    getMapAssets(operatingMode)
      .then((res) => {
        setData(res);
        // If an asset was selected, update its reference in the new mode data if it exists
        if (selectedAsset) {
          const updated = res.assets.find((a) => a.asset_id === selectedAsset.asset_id);
          setSelectedAsset(updated || null);
        }
      })
      .catch((err) => {
        setError(err.message || BACKEND_UNAVAILABLE_MESSAGE);
      })
      .finally(() => setLoading(false));
  }, [isBackendOnline, operatingMode]);

  useEffect(() => {
    fetchMapData();
  }, [fetchMapData]);

  // Derive unique countries from the returned assets
  const availableCountries = useMemo(() => {
    if (!data?.assets) return [];
    const set = new Set<string>();
    data.assets.forEach((a) => {
      if (a.country) set.add(a.country);
    });
    return Array.from(set).sort();
  }, [data]);

  // Apply search and dropdown filters
  const filteredAssets = useMemo(() => {
    if (!data?.assets) return [];

    return data.assets.filter((asset) => {
      // Free-text search
      if (filters.search) {
        const query = filters.search.toLowerCase().trim();
        const haystack = [
          asset.asset_id,
          asset.city || '',
          asset.country || '',
          asset.region || '',
          asset.asset_type || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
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

      // Asset Type
      if (filters.assetType && asset.asset_type !== filters.assetType) {
        return false;
      }

      // Technology
      if (filters.technology && asset.technology !== filters.technology) {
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

      // Likely Issue Category
      if (filters.likelyIssue && asset.likely_issue !== filters.likelyIssue) {
        return false;
      }

      return true;
    });
  }, [data, filters]);

  const handleFilterChange = useCallback((patch: Partial<MapFilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_MAP_FILTERS);
  }, []);

  return (
    <div className="relative w-full max-w-7xl mx-auto flex flex-col gap-6 pb-16 animate-page-transition">
      <AmbientGlow />

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Geographic <span className="font-serif italic text-purple-700 font-normal">Network Map</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Explore degradation-risk intelligence across the worldwide NEXUSNET asset fleet.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ModeSelectorPill />
        </div>
      </div>

      {/* Backend Unavailable Notice */}
      {isBackendOnline === false && (
        <div className="w-full bg-white rounded-[28px] p-8 md:p-12 border border-rose-200 shadow-[0_4px_24px_-2px_rgba(15,23,42,0.04)] text-center flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
            <ServerCrash className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">
            Backend Connection Required
          </h2>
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

      {/* Backend Online / Loading State */}
      {isBackendOnline && (
        <div className="flex flex-col gap-6">
          {/* Summary Count Cards */}
          <MapSummaryCards
            assets={filteredAssets}
            totalFleetCount={data?.total_assets}
          />

          {/* Interactive Filters Bar */}
          <MapFilters
            filters={filters}
            onFilterChange={handleFilterChange}
            onReset={handleResetFilters}
            availableCountries={availableCountries}
            totalAssets={data?.assets.length || 0}
            filteredAssets={filteredAssets.length}
          />

          {/* Main Map View Area with Legend */}
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Full-width Map Container */}
            <div className="w-full flex-1 relative flex flex-col gap-4">
              {loading ? (
                <div className="w-full h-[640px] bg-white rounded-[28px] border border-slate-200/80 shadow-sm flex flex-col items-center justify-center gap-3 text-center">
                  <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
                  <p className="text-sm font-semibold text-slate-700">
                    Loading geographic network data…
                  </p>
                  <p className="text-xs text-slate-400 font-mono">
                    Querying GET /api/map/assets?mode={operatingMode}
                  </p>
                </div>
              ) : error ? (
                <div className="w-full h-[640px] bg-white rounded-[28px] border border-rose-200 shadow-sm flex flex-col items-center justify-center gap-4 text-center p-8">
                  <ServerCrash className="w-10 h-10 text-rose-500" />
                  <p className="text-sm font-bold text-slate-900">Map Data Unavailable</p>
                  <p className="text-xs text-rose-700 max-w-md">{error}</p>
                  <button
                    onClick={fetchMapData}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-900 text-white font-semibold text-xs shadow-sm hover:bg-slate-800 transition-all cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry Connection</span>
                  </button>
                </div>
              ) : filteredAssets.length === 0 ? (
                /* Empty state when filters match 0 assets */
                <div className="w-full h-[640px] bg-white rounded-[28px] border border-slate-200/80 shadow-sm flex flex-col items-center justify-center gap-4 text-center p-8">
                  <div className="w-16 h-16 rounded-3xl bg-slate-100 flex items-center justify-center text-slate-400">
                    <MapPin className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-800">
                      No assets match the selected map filters.
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm">
                      Try relaxing your filter criteria or clearing region and urgency restrictions.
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
                /* Global Leaflet Map */
                <GlobalNetworkMap
                  assets={filteredAssets}
                  selectedAsset={selectedAsset}
                  onSelectAsset={setSelectedAsset}
                  operatingMode={operatingMode}
                />
              )}
            </div>

            {/* Sidebar Legend and Context Panel on Desktop */}
            <div className="w-full lg:w-72 shrink-0 flex flex-col gap-4">
              <MapLegend />

              {/* Mode Guidance & Governance Notice */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-[20px] p-4 text-[11px] text-slate-500 leading-relaxed">
                <span className="font-bold text-slate-700 uppercase tracking-wider block mb-1">
                  Spatial Decision Support
                </span>
                Markers display supervised model predictions for active <strong>{operatingMode} Mode</strong>. All labels reflect pattern-based degradation assessments, not confirmed physical causes.
              </div>
            </div>
          </div>

          {/* Slide-out Asset Detail Drawer */}
          <AssetDrawer
            asset={selectedAsset}
            onClose={() => setSelectedAsset(null)}
          />
        </div>
      )}
    </div>
  );
};
