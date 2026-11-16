import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  FileText,
  Bookmark,
  Eye,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { WorkQueueItem } from '../../types/intelligence';
import { RiskBadge } from '../common/RiskBadge';
import { UrgencyBadge } from '../common/UrgencyBadge';
import { SortKey, SortDir } from './WorkQueueFilters';

interface WorkQueueTableProps {
  items: WorkQueueItem[];
  sortKey: SortKey;
  sortDir: SortDir;
  onSortChange: (key: SortKey) => void;
  onCreateTask: (item: WorkQueueItem) => void;
  onAddWatchlist: (item: WorkQueueItem) => void;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

const ISSUE_LABELS: Record<string, string> = {
  Congestion_Like_Pattern: 'Congestion Pattern',
  Radio_Coverage_Issue: 'Radio Coverage',
  Backhaul_Degradation_Pattern: 'Backhaul Degradation',
  Hardware_Resource_Stress_Pattern: 'Hardware/Resource Stress',
  Packet_Loss_Degradation_Pattern: 'Packet Loss',
  Unusual_Telemetry_Pattern: 'Unusual Telemetry',
  No_Immediate_Issue_Detected: 'No Immediate Issue',
};

const getAssetDetailUrl = (assetId: string, timestamp?: string) =>
  timestamp
    ? `/assets/${encodeURIComponent(assetId)}?timestamp=${encodeURIComponent(timestamp)}`
    : `/assets/${encodeURIComponent(assetId)}`;

/** Mobile card shown at sm breakpoint and below */
const MobileCard: React.FC<{
  item: WorkQueueItem;
  rank: number;
  onCreateTask: () => void;
  onAddWatchlist: () => void;
}> = ({ item, rank, onCreateTask, onAddWatchlist }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-white rounded-[20px] border border-slate-200/80 shadow-sm p-4 flex flex-col gap-3">
      {/* Top row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-slate-400 font-bold w-6 text-center">
            #{rank}
          </span>
          <div>
            <Link
              to={getAssetDetailUrl(item.Asset_ID, item.Timestamp)}
              className="font-mono font-bold text-sm text-slate-900 hover:text-purple-600 transition-colors"
            >
              {item.Asset_ID}
            </Link>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {item.Asset_Type} ·{' '}
              {item.City ? `${item.City}, ` : ''}
              {item.Region}
            </p>
          </div>
        </div>
        <UrgencyBadge urgency={item.Recommended_Urgency} size="sm" />
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-[14px] p-3 border border-slate-100">
        <div className="flex flex-col gap-0.5">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
            Degradation Prob.
          </span>
          <span className="font-mono font-bold text-sm text-slate-900">
            {(item.Predicted_Probability * 100).toFixed(1)}%
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
            Priority
          </span>
          <span className="font-mono font-bold text-sm text-purple-700">
            {item.Priority_Score.toFixed(3)}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
            Users
          </span>
          <span className="font-mono font-bold text-sm text-slate-900">
            {item.Connected_Users.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Badges */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <RiskBadge level={item.Risk_Level} size="sm" />
        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-medium border border-slate-200">
          {ISSUE_LABELS[item.Likely_Issue_Category] ??
            item.Likely_Issue_Category.replace(/_/g, ' ')}
        </span>
      </div>

      {/* Recommended action preview */}
      <p className="text-[11px] text-slate-500 leading-relaxed truncate" title={item.Recommended_Action}>
        <span className="font-semibold text-slate-600">Recommended: </span>
        {item.Recommended_Action}
      </p>

      {/* Expandable evidence */}
      <button
        onClick={() => setExpanded((p) => !p)}
        className="inline-flex items-center gap-1.5 text-[11px] text-purple-600 font-medium hover:text-purple-700 transition-colors w-fit"
      >
        {expanded ? (
          <ChevronDown className="w-3.5 h-3.5" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5" />
        )}
        {expanded ? 'Hide evidence' : 'Show evidence summary'}
      </button>

      {expanded && (
        <div className="bg-purple-50/60 border border-purple-100 rounded-[14px] p-3 text-[11px] text-slate-700 leading-relaxed whitespace-pre-line">
          {item.Evidence_Summary || 'No evidence summary available from the backend.'}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1 border-t border-slate-100 flex-wrap">
        <Link
          to={getAssetDetailUrl(item.Asset_ID, item.Timestamp)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-900 hover:bg-purple-600 text-white text-[11px] font-semibold transition-colors"
        >
          Open Investigation <ArrowUpRight className="w-3 h-3" />
        </Link>
        <button
          onClick={onCreateTask}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-slate-200 hover:border-purple-200 hover:bg-purple-50 text-slate-600 hover:text-purple-700 text-[11px] font-medium transition-all"
        >
          <FileText className="w-3 h-3" /> Create Task
        </button>
        <button
          onClick={onAddWatchlist}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-slate-200 hover:border-blue-200 hover:bg-blue-50 text-slate-600 hover:text-blue-700 text-[11px] font-medium transition-all"
        >
          <Bookmark className="w-3 h-3" /> Watchlist
        </button>
      </div>
    </div>
  );
};

/** Sort icon helper */
const SortIcon: React.FC<{ col: SortKey; active: SortKey; dir: SortDir }> = ({
  col,
  active,
  dir,
}) => {
  if (col !== active) return <ArrowUpDown className="w-3 h-3 text-slate-300 ml-1" />;
  return dir === 'desc' ? (
    <ArrowDown className="w-3 h-3 text-purple-500 ml-1" />
  ) : (
    <ArrowUp className="w-3 h-3 text-purple-500 ml-1" />
  );
};

export const WorkQueueTable: React.FC<WorkQueueTableProps> = ({
  items,
  sortKey,
  sortDir,
  onSortChange,
  onCreateTask,
  onAddWatchlist,
  currentPage,
  pageSize,
  onPageChange,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const pageStart = (currentPage - 1) * pageSize;
  const pageEnd = Math.min(pageStart + pageSize, items.length);
  const pageItems = items.slice(pageStart, pageEnd);

  const thCls = (key: SortKey) =>
    `py-3 px-4 text-left text-[10px] font-bold uppercase tracking-wider cursor-pointer select-none transition-colors ${
      sortKey === key ? 'text-purple-600' : 'text-slate-400 hover:text-slate-600'
    }`;

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-sm p-16 flex flex-col items-center gap-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center">
          <Eye className="w-7 h-7 text-slate-300" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-700">No assets match the selected filters.</p>
          <p className="text-xs text-slate-400 mt-1">Try broadening your search or resetting the filters.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Mobile cards (< md) */}
      <div className="flex flex-col gap-3 md:hidden">
        {pageItems.map((item, idx) => (
          <MobileCard
            key={`${item.Asset_ID}-mobile`}
            item={item}
            rank={pageStart + idx + 1}
            onCreateTask={() => onCreateTask(item)}
            onAddWatchlist={() => onAddWatchlist(item)}
          />
        ))}
      </div>

      {/* Desktop View (≥ md) */}
      {items.length < 5 ? (
        /* Small Result Card View (< 5 assets) */
        <div className="hidden md:grid grid-cols-1 md:grid-cols-2 gap-4">
          {pageItems.map((item, idx) => {
            const rank = pageStart + idx + 1;
            return (
              <div
                key={`${item.Asset_ID}-card`}
                className="bg-white rounded-[24px] border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between gap-4 hover:border-purple-200 transition-all"
              >
                {/* Header Row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 font-mono font-bold text-xs flex items-center justify-center border border-purple-100 shrink-0">
                      #{rank}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          to={getAssetDetailUrl(item.Asset_ID, item.Timestamp)}
                          className="font-mono font-bold text-sm text-slate-900 hover:text-purple-600 transition-colors"
                        >
                          {item.Asset_ID}
                        </Link>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                          {item.Asset_Type}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 font-sans">
                        {item.City ? `${item.City}, ` : ''}{item.Region} · {item.Continent}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <RiskBadge level={item.Risk_Level} size="sm" />
                    <UrgencyBadge urgency={item.Recommended_Urgency} size="sm" />
                  </div>
                </div>

                {/* KPI Metrics */}
                <div className="grid grid-cols-3 gap-2 bg-slate-50/80 rounded-2xl p-3 border border-slate-100 text-center">
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-sans">
                      Degradation Prob.
                    </span>
                    <span className="font-mono font-bold text-sm text-slate-900">
                      {(item.Predicted_Probability * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-sans">
                      Priority Score
                    </span>
                    <span className="font-mono font-bold text-sm text-purple-700">
                      {item.Priority_Score.toFixed(4)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-sans">
                      Connected Users
                    </span>
                    <span className="font-mono font-bold text-sm text-slate-900">
                      {item.Connected_Users.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Pattern & Recommendation Preview */}
                <div className="flex flex-col gap-1.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/60">
                      {ISSUE_LABELS[item.Likely_Issue_Category] || item.Likely_Issue_Category.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed font-sans">
                    {item.Recommended_Action || item.Evidence_Summary || 'General engineering investigation advised.'}
                  </p>
                </div>

                {/* Card Actions Footer */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onCreateTask(item)}
                      title="Create investigation task"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-slate-200 hover:bg-slate-50 text-[11px] text-slate-600 font-sans transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-slate-400" />
                      <span>Task</span>
                    </button>
                    <button
                      onClick={() => onAddWatchlist(item)}
                      title="Add to watchlist"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-slate-200 hover:bg-slate-50 text-[11px] text-slate-600 font-sans transition-colors cursor-pointer"
                    >
                      <Bookmark className="w-3.5 h-3.5 text-slate-400" />
                      <span>Watch</span>
                    </button>
                  </div>
                  <Link
                    to={getAssetDetailUrl(item.Asset_ID, item.Timestamp)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-900 hover:bg-purple-600 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    <span>Open Investigation</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="hidden md:block bg-white rounded-[28px] border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[980px]">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80">
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 w-10">
                  #
                </th>
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Asset ID
                </th>
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Type
                </th>
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Location
                </th>
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 text-right">
                  Users
                </th>
                <th
                  className={thCls('Predicted_Probability')}
                  onClick={() => onSortChange('Predicted_Probability')}
                >
                  <span className="inline-flex items-center">
                    Degradation Prob.
                    <SortIcon col="Predicted_Probability" active={sortKey} dir={sortDir} />
                  </span>
                </th>
                <th className="py-3 px-3 text-left text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Risk
                </th>
                <th className="py-3 px-3 text-left text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Likely Issue
                </th>
                <th
                  className={thCls('Recommended_Urgency')}
                  onClick={() => onSortChange('Recommended_Urgency')}
                >
                  <span className="inline-flex items-center">
                    Urgency
                    <SortIcon col="Recommended_Urgency" active={sortKey} dir={sortDir} />
                  </span>
                </th>
                <th
                  className={thCls('Priority_Score')}
                  onClick={() => onSortChange('Priority_Score')}
                >
                  <span className="inline-flex items-center">
                    Priority Score
                    <SortIcon col="Priority_Score" active={sortKey} dir={sortDir} />
                  </span>
                </th>
                <th className="py-3 px-3 text-right text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((item, idx) => {
                const globalRank = pageStart + idx + 1;
                const isExpanded = expandedId === item.Asset_ID;

                return (
                  <React.Fragment key={`${item.Asset_ID}-${globalRank}`}>
                    <tr
                      className={`group border-b border-slate-100 hover:bg-purple-50/20 transition-colors cursor-pointer ${
                        isExpanded ? 'bg-purple-50/30' : ''
                      }`}
                      onClick={() =>
                        setExpandedId(isExpanded ? null : item.Asset_ID)
                      }
                    >
                      {/* Rank */}
                      <td className="py-3.5 px-3">
                        <span className="font-mono text-xs font-bold text-slate-400">
                          {globalRank}
                        </span>
                      </td>

                      {/* Asset ID */}
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedId(isExpanded ? null : item.Asset_ID);
                            }}
                            className="text-slate-300 hover:text-purple-500 transition-colors"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <Link
                            to={getAssetDetailUrl(item.Asset_ID, item.Timestamp)}
                            onClick={(e) => e.stopPropagation()}
                            className="font-mono font-bold text-xs text-slate-900 hover:text-purple-600 transition-colors"
                          >
                            {item.Asset_ID}
                          </Link>
                        </div>
                      </td>

                      {/* Type */}
                      <td className="py-3.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                        {item.Asset_Type}
                      </td>

                      {/* Location */}
                      <td className="py-3.5 px-3 text-xs text-slate-500 whitespace-nowrap">
                        {item.City ? `${item.City}, ` : ''}
                        {item.Country ? `${item.Country}` : item.Region}
                      </td>

                      {/* Users */}
                      <td
                        className="py-3.5 px-3 font-mono text-xs font-medium text-slate-700 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {item.Connected_Users.toLocaleString()}
                      </td>

                      {/* Degradation probability */}
                      <td className="py-3.5 px-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-xs text-slate-900">
                            {(item.Predicted_Probability * 100).toFixed(1)}%
                          </span>
                          {/* Mini bar */}
                          <div className="w-12 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                item.Predicted_Probability >= 0.7
                                  ? 'bg-rose-500'
                                  : item.Predicted_Probability >= 0.5
                                  ? 'bg-orange-400'
                                  : 'bg-amber-400'
                              }`}
                              style={{
                                width: `${Math.min(100, item.Predicted_Probability * 100)}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Risk */}
                      <td className="py-3.5 px-3" onClick={(e) => e.stopPropagation()}>
                        <RiskBadge level={item.Risk_Level} size="sm" />
                      </td>

                      {/* Likely Issue */}
                      <td className="py-3.5 px-3 text-xs text-slate-600 max-w-[180px]">
                        <span
                          className="truncate block"
                          title={item.Likely_Issue_Category.replace(/_/g, ' ')}
                        >
                          {ISSUE_LABELS[item.Likely_Issue_Category] ??
                            item.Likely_Issue_Category.replace(/_/g, ' ')}
                        </span>
                      </td>

                      {/* Urgency */}
                      <td className="py-3.5 px-3" onClick={(e) => e.stopPropagation()}>
                        <UrgencyBadge urgency={item.Recommended_Urgency} size="sm" />
                      </td>

                      {/* Priority Score */}
                      <td className="py-3.5 px-3" onClick={(e) => e.stopPropagation()}>
                        <span className="font-mono font-bold text-xs text-purple-700">
                          {item.Priority_Score.toFixed(4)}
                        </span>
                      </td>

                      {/* Actions */}
                      <td
                        className="py-3.5 px-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onCreateTask(item)}
                            title="Create investigation task"
                            className="w-7 h-7 rounded-full flex items-center justify-center border border-slate-200 hover:border-purple-200 hover:bg-purple-50 text-slate-400 hover:text-purple-600 transition-all"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onAddWatchlist(item)}
                            title="Add to watchlist"
                            className="w-7 h-7 rounded-full flex items-center justify-center border border-slate-200 hover:border-blue-200 hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-all"
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                          </button>
                          <Link
                            to={getAssetDetailUrl(item.Asset_ID, item.Timestamp)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-900 group-hover:bg-purple-600 text-white text-[10px] font-semibold transition-colors whitespace-nowrap"
                          >
                            Investigate <ArrowUpRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </td>
                    </tr>

                    {/* Expandable evidence row */}
                    {isExpanded && (
                      <tr className="border-b border-slate-100 bg-purple-50/20">
                        <td colSpan={11} className="px-6 py-4">
                          <div className="flex flex-col gap-3 max-w-5xl">
                            {/* Evidence summary */}
                            <div>
                              <p className="text-[10px] font-bold text-purple-600 uppercase tracking-wider mb-1.5">
                                Pattern-based assessment
                              </p>
                              <p className="text-xs text-slate-700 leading-relaxed font-sans">
                                {item.Evidence_Summary ||
                                  'No evidence summary available from the backend for this asset.'}
                              </p>
                            </div>

                            {/* Derived Operational Indicator: Network Stress Index */}
                            <div className="bg-white/80 rounded-2xl p-3.5 border border-purple-100 flex items-center justify-between gap-4">
                              <div>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-sans">
                                  Supporting Operational Context · Network Stress Index
                                </span>
                                <p className="text-xs text-slate-600 font-sans mt-0.5">
                                  Derived composite of load, CPU utilization, packet loss, and call drop rate.
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-base font-black text-purple-700">
                                  {typeof item.Network_Stress_Index === 'number'
                                    ? `${item.Network_Stress_Index.toFixed(1)}%`
                                    : (item.Traffic_Load_pct !== undefined && item.Resource_Utilization_pct !== undefined)
                                    ? `${(((item.Traffic_Load_pct || 0) + (item.Resource_Utilization_pct || 0) + (item.Packet_Loss_pct || 0) + (item.Call_Drop_Rate_pct || 0)) / 4.0).toFixed(1)}%`
                                    : 'N/A'}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border ${
                                    (item.Network_Stress_Index ?? 0) >= 75
                                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                                      : (item.Network_Stress_Index ?? 0) >= 50
                                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  }`}
                                >
                                  {(item.Network_Stress_Index ?? 0) >= 75 ? 'Critical' : (item.Network_Stress_Index ?? 0) >= 50 ? 'Elevated' : 'Nominal'}
                                </span>
                              </div>
                            </div>

                            {/* Recommended action */}
                            <div>
                              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                                Recommended investigation area
                              </p>
                              <p className="text-xs text-slate-700 leading-relaxed font-sans">
                                {item.Recommended_Action}
                              </p>
                            </div>

                            {/* Checklist preview */}
                            {item.Investigation_Checklist && (
                              <div>
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                                  Investigation checklist (preview)
                                </p>
                                <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 italic">
                                  {item.Investigation_Checklist}
                                </p>
                                <Link
                                  to={getAssetDetailUrl(item.Asset_ID, item.Timestamp)}
                                  className="inline-flex items-center gap-1 text-[11px] text-purple-600 font-medium hover:text-purple-700 mt-1.5 transition-colors"
                                >
                                  View full checklist in asset detail{' '}
                                  <ArrowUpRight className="w-3 h-3" />
                                </Link>
                              </div>
                            )}

                            {/* Quick actions in expanded row */}
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                onClick={() => onCreateTask(item)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 text-[11px] font-medium transition-all"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                Create Investigation Task
                              </button>
                              <button
                                onClick={() => onAddWatchlist(item)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-medium transition-all"
                              >
                                <Bookmark className="w-3.5 h-3.5" />
                                Add to Watchlist
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-white rounded-[20px] border border-slate-200/80 shadow-sm px-5 py-3">
          <p className="text-xs text-slate-500 font-mono">
            Showing{' '}
            <strong className="text-slate-800">{pageStart + 1}–{pageEnd}</strong>{' '}
            of{' '}
            <strong className="text-slate-800">{items.length}</strong> flagged assets
          </p>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="h-8 w-8 rounded-full border border-slate-200 text-xs text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center font-mono"
            >
              ‹
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => {
                if (totalPages <= 7) return true;
                if (p === 1 || p === totalPages) return true;
                if (Math.abs(p - currentPage) <= 2) return true;
                return false;
              })
              .reduce<(number | '...')[]>((acc, p, idx, arr) => {
                if (idx > 0 && typeof arr[idx - 1] === 'number' && (p as number) - (arr[idx - 1] as number) > 1) {
                  acc.push('...');
                }
                acc.push(p);
                return acc;
              }, [])
              .map((p, idx) =>
                p === '...' ? (
                  <span key={`ellipsis-${idx}`} className="text-slate-400 text-xs px-1">
                    …
                  </span>
                ) : (
                  <button
                    key={p}
                    onClick={() => onPageChange(p as number)}
                    className={`h-8 w-8 rounded-full border text-xs font-semibold transition-all font-mono ${
                      currentPage === p
                        ? 'bg-purple-600 border-purple-600 text-white shadow-sm'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {p}
                  </button>
                )
              )}
            <button
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="h-8 w-8 rounded-full border border-slate-200 text-xs text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center font-mono"
            >
              ›
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
