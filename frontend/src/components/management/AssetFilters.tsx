import React from 'react';
import {
  AssetType,
  TechnologyGeneration,
  RiskLevel,
  UrgencyLevel,
  Continent,
} from '../../types/intelligence';
import { Search, X, RotateCcw, SlidersHorizontal, ArrowUpDown } from 'lucide-react';

export type AssetSortKey =
  | 'asset_id'
  | 'asset_type'
  | 'connected_users'
  | 'latest_probability'
  | 'risk_level'
  | 'urgency';

export type AssetSortDir = 'asc' | 'desc';

export type TelemetryFilter = 'all' | 'with_telemetry' | 'without_telemetry';

export interface AssetFilterState {
  search: string;
  assetType: AssetType | '';
  technology: TechnologyGeneration | '';
  continent: Continent | string;
  country: string;
  riskLevel: RiskLevel | '';
  urgency: UrgencyLevel | '';
  telemetry: TelemetryFilter;
  sortKey: AssetSortKey;
  sortDir: AssetSortDir;
}

export const INITIAL_ASSET_FILTERS: AssetFilterState = {
  search: '',
  assetType: '',
  technology: '',
  continent: '',
  country: '',
  riskLevel: '',
  urgency: '',
  telemetry: 'all',
  sortKey: 'asset_id',
  sortDir: 'asc',
};

interface AssetFiltersProps {
  filters: AssetFilterState;
  onFilterChange: (patch: Partial<AssetFilterState>) => void;
  onReset: () => void;
  availableCountries: string[];
  totalAssets: number;
  filteredCount: number;
}

const ASSET_TYPES: AssetType[] = [
  'Macro Cell Tower',
  'Base Station',
  'Small Cell',
  'Network Gateway',
];

const TECHNOLOGIES: TechnologyGeneration[] = ['5G NR', '4G LTE'];

const CONTINENTS: string[] = [
  'Asia',
  'Europe',
  'North America',
  'Africa',
  'South America',
  'Oceania',
];

const RISK_LEVELS: RiskLevel[] = ['Critical', 'High', 'Medium', 'Low'];

const URGENCY_LEVELS: UrgencyLevel[] = ['Critical', 'High', 'Medium', 'Low'];

const SORT_OPTIONS: { key: AssetSortKey; label: string }[] = [
  { key: 'asset_id', label: 'Asset ID' },
  { key: 'asset_type', label: 'Asset Type' },
  { key: 'connected_users', label: 'Connected Users' },
  { key: 'latest_probability', label: 'Degradation Probability' },
  { key: 'risk_level', label: 'Risk Level' },
  { key: 'urgency', label: 'Urgency' },
];

const selectStyle =
  'h-8 pl-3 pr-7 bg-white border border-slate-200 rounded-full text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all appearance-none cursor-pointer truncate';

export const AssetFilters: React.FC<AssetFiltersProps> = ({
  filters,
  onFilterChange,
  onReset,
  availableCountries,
  totalAssets,
  filteredCount,
}) => {
  const hasActiveFilters =
    filters.search !== '' ||
    filters.assetType !== '' ||
    filters.technology !== '' ||
    filters.continent !== '' ||
    filters.country !== '' ||
    filters.riskLevel !== '' ||
    filters.urgency !== '' ||
    filters.telemetry !== 'all' ||
    filters.sortKey !== 'asset_id' ||
    filters.sortDir !== 'asc';

  return (
    <div className="bg-white rounded-[24px] border border-slate-200/80 shadow-sm p-4 flex flex-col gap-3">
      {/* Top row: search + item count info */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by ID, name, city, country, or type..."
            value={filters.search}
            onChange={(e) => onFilterChange({ search: e.target.value })}
            className="w-full pl-9 pr-4 py-1.5 h-8 bg-slate-50 border border-slate-200 rounded-full text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
          />
          {filters.search && (
            <button
              onClick={() => onFilterChange({ search: '' })}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 font-mono self-end sm:self-auto">
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
          <span>
            Showing <strong className="text-slate-900 font-semibold">{filteredCount}</strong> of{' '}
            <strong className="text-slate-900 font-semibold">{totalAssets}</strong> nodes
          </span>
          {hasActiveFilters && (
            <button
              onClick={onReset}
              className="ml-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 text-[11px] font-sans font-medium transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Dropdown filters grid */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Asset Type */}
        <select
          value={filters.assetType}
          onChange={(e) => onFilterChange({ assetType: e.target.value as AssetType | '' })}
          className={selectStyle}
          style={{ minWidth: '140px' }}
        >
          <option value="">All Asset Types</option>
          {ASSET_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        {/* Technology */}
        <select
          value={filters.technology}
          onChange={(e) =>
            onFilterChange({ technology: e.target.value as TechnologyGeneration | '' })
          }
          className={selectStyle}
          style={{ minWidth: '110px' }}
        >
          <option value="">All Tech</option>
          {TECHNOLOGIES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        {/* Continent */}
        <select
          value={filters.continent}
          onChange={(e) => onFilterChange({ continent: e.target.value })}
          className={selectStyle}
          style={{ minWidth: '130px' }}
        >
          <option value="">All Continents</option>
          {CONTINENTS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {/* Country */}
        <select
          value={filters.country}
          onChange={(e) => onFilterChange({ country: e.target.value })}
          className={selectStyle}
          style={{ minWidth: '130px' }}
        >
          <option value="">All Countries</option>
          {availableCountries.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {/* Risk Level */}
        <select
          value={filters.riskLevel}
          onChange={(e) => onFilterChange({ riskLevel: e.target.value as RiskLevel | '' })}
          className={selectStyle}
          style={{ minWidth: '120px' }}
        >
          <option value="">All Risk Levels</option>
          {RISK_LEVELS.map((r) => (
            <option key={r} value={r}>
              {r} Risk
            </option>
          ))}
        </select>

        {/* Urgency */}
        <select
          value={filters.urgency}
          onChange={(e) => onFilterChange({ urgency: e.target.value as UrgencyLevel | '' })}
          className={selectStyle}
          style={{ minWidth: '120px' }}
        >
          <option value="">All Urgencies</option>
          {URGENCY_LEVELS.map((u) => (
            <option key={u} value={u}>
              {u} Urgency
            </option>
          ))}
        </select>

        {/* Telemetry Availability */}
        <select
          value={filters.telemetry}
          onChange={(e) =>
            onFilterChange({ telemetry: e.target.value as TelemetryFilter })
          }
          className={selectStyle}
          style={{ minWidth: '150px' }}
        >
          <option value="all">All Telemetry Statuses</option>
          <option value="with_telemetry">Active Telemetry Only</option>
          <option value="without_telemetry">No Telemetry Yet</option>
        </select>

        {/* Sort Select */}
        <div className="relative ml-auto flex items-center gap-1.5">
          <select
            value={filters.sortKey}
            onChange={(e) =>
              onFilterChange({ sortKey: e.target.value as AssetSortKey })
            }
            className={selectStyle}
            style={{ minWidth: '170px' }}
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.key} value={o.key}>
                Sort: {o.label}
              </option>
            ))}
          </select>

          <button
            onClick={() =>
              onFilterChange({ sortDir: filters.sortDir === 'asc' ? 'desc' : 'asc' })
            }
            className="h-8 w-8 flex items-center justify-center rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 transition-colors text-xs font-mono font-bold"
            title={filters.sortDir === 'asc' ? 'Ascending' : 'Descending'}
          >
            {filters.sortDir === 'asc' ? '↑' : '↓'}
          </button>
        </div>
      </div>
    </div>
  );
};
