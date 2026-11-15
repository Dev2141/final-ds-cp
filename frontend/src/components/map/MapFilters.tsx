import React from 'react';
import {
  AssetType,
  TechnologyGeneration,
  RiskLevel,
  UrgencyLevel,
  LikelyIssueCategory,
  Continent,
} from '../../types/intelligence';
import { Filter, RotateCcw, X, Search } from 'lucide-react';

export interface MapFilterState {
  search: string;
  continent: Continent | string;
  country: string;
  assetType: AssetType | '';
  technology: TechnologyGeneration | '';
  riskLevel: RiskLevel | '';
  urgency: UrgencyLevel | '';
  likelyIssue: LikelyIssueCategory | '';
}

export const INITIAL_MAP_FILTERS: MapFilterState = {
  search: '',
  continent: '',
  country: '',
  assetType: '',
  technology: '',
  riskLevel: '',
  urgency: '',
  likelyIssue: '',
};

interface MapFiltersProps {
  filters: MapFilterState;
  onFilterChange: (patch: Partial<MapFilterState>) => void;
  onReset: () => void;
  availableCountries: string[];
  totalAssets: number;
  filteredAssets: number;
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

const ISSUE_LABELS: Record<LikelyIssueCategory, string> = {
  Congestion_Like_Pattern: 'Congestion Pattern',
  Radio_Coverage_Issue: 'Radio Coverage Issue',
  Backhaul_Degradation_Pattern: 'Backhaul Degradation',
  Hardware_Resource_Stress_Pattern: 'Hardware / Resource Stress',
  Packet_Loss_Degradation_Pattern: 'Packet Loss Degradation',
  Unusual_Telemetry_Pattern: 'Unusual Telemetry',
  No_Immediate_Issue_Detected: 'No Immediate Issue',
};

const selectStyle =
  'h-8 pl-3 pr-7 bg-white border border-slate-200 rounded-full text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all appearance-none cursor-pointer truncate';

export const MapFilters: React.FC<MapFiltersProps> = ({
  filters,
  onFilterChange,
  onReset,
  availableCountries,
  totalAssets,
  filteredAssets,
}) => {
  const hasActiveFilters =
    filters.search !== '' ||
    filters.continent !== '' ||
    filters.country !== '' ||
    filters.assetType !== '' ||
    filters.technology !== '' ||
    filters.riskLevel !== '' ||
    filters.urgency !== '' ||
    filters.likelyIssue !== '';

  return (
    <div className="bg-white rounded-[24px] border border-slate-200/80 shadow-sm p-4 flex flex-col gap-3">
      {/* Top row: search + quick count info */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by Asset ID, City, or Country..."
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
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <span>
            Filtered: <strong className="text-slate-900 font-semibold">{filteredAssets}</strong> / {totalAssets}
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

        {/* Risk Level */}
        <select
          value={filters.riskLevel}
          onChange={(e) => onFilterChange({ riskLevel: e.target.value as RiskLevel | '' })}
          className={selectStyle}
          style={{ minWidth: '120px' }}
        >
          <option value="">All Risks</option>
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

        {/* Likely Issue Category */}
        <select
          value={filters.likelyIssue}
          onChange={(e) =>
            onFilterChange({ likelyIssue: e.target.value as LikelyIssueCategory | '' })
          }
          className={selectStyle}
          style={{ minWidth: '170px' }}
        >
          <option value="">All Issue Categories</option>
          {(Object.entries(ISSUE_LABELS) as [LikelyIssueCategory, string][]).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
