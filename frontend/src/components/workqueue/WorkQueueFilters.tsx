import React from 'react';
import { Search, X, SlidersHorizontal } from 'lucide-react';
import { AssetType, UrgencyLevel, LikelyIssueCategory, Continent } from '../../types/intelligence';

export type SortKey = 'Priority_Score' | 'Predicted_Probability' | 'Connected_Users' | 'Recommended_Urgency';
export type SortDir = 'desc' | 'asc';

export interface WorkQueueFilterState {
  search: string;
  assetType: AssetType | '';
  continent: Continent | string;
  urgency: UrgencyLevel | '';
  likelyIssue: LikelyIssueCategory | '';
  sortKey: SortKey;
  sortDir: SortDir;
}

interface WorkQueueFiltersProps {
  filters: WorkQueueFilterState;
  onFilterChange: (patch: Partial<WorkQueueFilterState>) => void;
  onReset: () => void;
  totalItems: number;
  filteredCount: number;
}

const ASSET_TYPES: AssetType[] = [
  'Macro Cell Tower',
  'Base Station',
  'Small Cell',
  'Network Gateway',
];

const CONTINENTS: string[] = [
  'Asia',
  'Europe',
  'North America',
  'Africa',
  'South America',
  'Oceania',
];

const URGENCY_LEVELS: UrgencyLevel[] = ['Critical', 'High', 'Medium', 'Low'];

const ISSUE_LABELS: Record<LikelyIssueCategory, string> = {
  Congestion_Like_Pattern: 'Congestion Pattern',
  Radio_Coverage_Issue: 'Radio Coverage',
  Backhaul_Degradation_Pattern: 'Backhaul Degradation',
  Hardware_Resource_Stress_Pattern: 'Hardware/Resource Stress',
  Packet_Loss_Degradation_Pattern: 'Packet Loss',
  Unusual_Telemetry_Pattern: 'Unusual Telemetry',
  No_Immediate_Issue_Detected: 'No Immediate Issue',
};

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'Priority_Score', label: 'Priority Score' },
  { key: 'Predicted_Probability', label: 'Degradation Probability' },
  { key: 'Connected_Users', label: 'Connected Users' },
  { key: 'Recommended_Urgency', label: 'Urgency' },
];

const selectCls =
  'h-8 pl-3 pr-7 bg-white border border-slate-200 rounded-full text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all appearance-none cursor-pointer truncate';

export const WorkQueueFilters: React.FC<WorkQueueFiltersProps> = ({
  filters,
  onFilterChange,
  onReset,
  totalItems,
  filteredCount,
}) => {
  const hasActiveFilters =
    filters.search !== '' ||
    filters.assetType !== '' ||
    filters.continent !== '' ||
    filters.urgency !== '' ||
    filters.likelyIssue !== '' ||
    filters.sortKey !== 'Priority_Score' ||
    filters.sortDir !== 'desc';

  return (
    <div className="bg-white rounded-[24px] border border-slate-200/80 shadow-sm p-4 flex flex-col gap-3">
      {/* Row 1 — Search + item count */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by Asset ID, city, country, or type…"
            value={filters.search}
            onChange={(e) => onFilterChange({ search: e.target.value })}
            className="w-full pl-9 pr-4 py-2 h-8 bg-slate-50 border border-slate-200 rounded-full text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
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

        <div className="flex items-center gap-2 ml-auto text-xs text-slate-500 font-mono whitespace-nowrap">
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
          <span>
            Showing{' '}
            <strong className="text-slate-800 font-semibold font-mono">
              {filteredCount}
            </strong>{' '}
            of{' '}
            <strong className="text-slate-800 font-semibold font-mono">
              {totalItems}
            </strong>{' '}
            flagged assets
          </span>
        </div>
      </div>

      {/* Row 2 — Dropdowns + sort + reset */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Asset Type */}
        <div className="relative">
          <select
            value={filters.assetType}
            onChange={(e) =>
              onFilterChange({ assetType: e.target.value as AssetType | '' })
            }
            className={selectCls}
            style={{ minWidth: '140px' }}
          >
            <option value="">All asset types</option>
            {ASSET_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* Continent */}
        <div className="relative">
          <select
            value={filters.continent}
            onChange={(e) => onFilterChange({ continent: e.target.value })}
            className={selectCls}
            style={{ minWidth: '130px' }}
          >
            <option value="">All regions</option>
            {CONTINENTS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Urgency */}
        <div className="relative">
          <select
            value={filters.urgency}
            onChange={(e) =>
              onFilterChange({ urgency: e.target.value as UrgencyLevel | '' })
            }
            className={selectCls}
            style={{ minWidth: '110px' }}
          >
            <option value="">All urgencies</option>
            {URGENCY_LEVELS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>

        {/* Likely Issue */}
        <div className="relative">
          <select
            value={filters.likelyIssue}
            onChange={(e) =>
              onFilterChange({
                likelyIssue: e.target.value as LikelyIssueCategory | '',
              })
            }
            className={selectCls}
            style={{ minWidth: '170px' }}
          >
            <option value="">All issue categories</option>
            {(Object.entries(ISSUE_LABELS) as [LikelyIssueCategory, string][]).map(
              ([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              )
            )}
          </select>
        </div>

        {/* Sort key */}
        <div className="relative ml-auto">
          <select
            value={filters.sortKey}
            onChange={(e) =>
              onFilterChange({ sortKey: e.target.value as SortKey })
            }
            className={selectCls}
            style={{ minWidth: '170px' }}
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.key} value={o.key}>
                Sort: {o.label}
              </option>
            ))}
          </select>
        </div>

        {/* Sort direction */}
        <button
          onClick={() =>
            onFilterChange({ sortDir: filters.sortDir === 'desc' ? 'asc' : 'desc' })
          }
          className="h-8 w-8 flex items-center justify-center rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 transition-colors text-xs font-mono font-bold"
          title={filters.sortDir === 'desc' ? 'Descending' : 'Ascending'}
        >
          {filters.sortDir === 'desc' ? '↓' : '↑'}
        </button>

        {/* Reset */}
        {hasActiveFilters && (
          <button
            onClick={onReset}
            className="h-8 inline-flex items-center gap-1.5 px-3 rounded-full border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 text-slate-500 text-xs font-medium transition-all"
          >
            <X className="w-3 h-3" />
            Reset filters
          </button>
        )}
      </div>
    </div>
  );
};
