import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AssetItem, RiskLevel, UrgencyLevel } from '../../types/intelligence';
import { RiskBadge } from '../common/RiskBadge';
import { UrgencyBadge } from '../common/UrgencyBadge';
import { AssetSortKey, AssetSortDir } from './AssetFilters';
import {
  ArrowUpRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Activity,
  RadioTower,
  Eye,
  Users,
  MapPin,
  Clock,
} from 'lucide-react';

interface AssetListTableProps {
  items: AssetItem[];
  sortKey: AssetSortKey;
  sortDir: AssetSortDir;
  onSortChange: (key: AssetSortKey) => void;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

const SortIcon: React.FC<{ col: AssetSortKey; active: AssetSortKey; dir: AssetSortDir }> = ({
  col,
  active,
  dir,
}) => {
  if (col !== active) return <ArrowUpDown className="w-3 h-3 text-slate-300 ml-1 inline" />;
  return dir === 'asc' ? (
    <ArrowUp className="w-3 h-3 text-purple-600 ml-1 inline" />
  ) : (
    <ArrowDown className="w-3 h-3 text-purple-600 ml-1 inline" />
  );
};

export const AssetListTable: React.FC<AssetListTableProps> = ({
  items,
  sortKey,
  sortDir,
  onSortChange,
  currentPage,
  pageSize,
  onPageChange,
}) => {
  const navigate = useNavigate();

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const pageStart = (currentPage - 1) * pageSize;
  const pageEnd = Math.min(pageStart + pageSize, items.length);
  const pageItems = items.slice(pageStart, pageEnd);

  const thCls = (key: AssetSortKey) =>
    `py-3 px-3 text-left text-[10px] font-bold uppercase tracking-wider cursor-pointer select-none transition-colors ${
      sortKey === key ? 'text-purple-600 font-extrabold' : 'text-slate-400 hover:text-slate-600'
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
    <div className="flex flex-col gap-4">
      {/* Mobile Card Layout (< md) */}
      <div className="flex flex-col gap-3 md:hidden">
        {pageItems.map((asset) => {
          const hasTelemetry = asset.has_telemetry !== false;
          const prob = asset.latest_probability;

          return (
            <div
              key={asset.asset_id}
              onClick={() => navigate(`/assets/${asset.asset_id}`)}
              className="bg-white rounded-[22px] border border-slate-200/80 shadow-sm p-4 flex flex-col gap-3 cursor-pointer hover:border-purple-200 transition-all"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-slate-900">
                      {asset.asset_id}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200 font-mono">
                      {asset.technology}
                    </span>
                  </div>
                  {asset.asset_name && (
                    <p className="text-xs font-semibold text-slate-700 mt-0.5">{asset.asset_name}</p>
                  )}
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {asset.asset_type} • {asset.city || asset.region}, {asset.country || asset.continent}
                  </p>
                </div>

                {hasTelemetry && asset.urgency ? (
                  <UrgencyBadge urgency={asset.urgency} size="sm" />
                ) : (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200 font-mono">
                    Pending
                  </span>
                )}
              </div>

              {/* KPIs & Telemetry */}
              <div className="grid grid-cols-2 gap-2 bg-slate-50 rounded-[14px] p-3 border border-slate-100 text-xs">
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                    Degradation Prob.
                  </span>
                  {hasTelemetry && prob != null ? (
                    <span className="font-mono font-bold text-sm text-slate-900">
                      {(prob * 100).toFixed(1)}%
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400 italic">No telemetry yet</span>
                  )}
                </div>

                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                    Connected Users
                  </span>
                  <span className="font-mono font-bold text-sm text-slate-900">
                    {asset.connected_users.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  {hasTelemetry && asset.risk_level ? (
                    <RiskBadge level={asset.risk_level} size="sm" />
                  ) : (
                    <span className="text-[10px] font-mono text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" /> No telemetry yet
                    </span>
                  )}
                </div>

                <Link
                  to={`/assets/${asset.asset_id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-900 text-white font-medium text-[11px] hover:bg-purple-700 transition-colors"
                >
                  <span>Investigate</span>
                  <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop / Tablet Table Layout (≥ md) */}
      {/* Desktop Table (≥ md) */}
      <div className="hidden md:block bg-white rounded-[28px] border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[960px]">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80">
                <th className={`${thCls('asset_id')} sticky left-0 bg-slate-50/95 z-10 shadow-[2px_0_6px_-2px_rgba(0,0,0,0.04)]`} onClick={() => onSortChange('asset_id')}>
                  Asset ID <SortIcon col="asset_id" active={sortKey} dir={sortDir} />
                </th>
                <th className={thCls('asset_type')} onClick={() => onSortChange('asset_type')}>
                  Type <SortIcon col="asset_type" active={sortKey} dir={sortDir} />
                </th>
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Tech
                </th>
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Location
                </th>
                <th
                  className={`${thCls('connected_users')} text-right`}
                  onClick={() => onSortChange('connected_users')}
                >
                  Users <SortIcon col="connected_users" active={sortKey} dir={sortDir} />
                </th>
                <th
                  className={thCls('latest_probability')}
                  onClick={() => onSortChange('latest_probability')}
                >
                  <span className="inline-block max-w-[130px] leading-tight">
                    Degradation Prob. <SortIcon col="latest_probability" active={sortKey} dir={sortDir} />
                  </span>
                </th>
                <th className={thCls('risk_level')} onClick={() => onSortChange('risk_level')}>
                  Risk <SortIcon col="risk_level" active={sortKey} dir={sortDir} />
                </th>
                <th className={thCls('urgency')} onClick={() => onSortChange('urgency')}>
                  Urgency <SortIcon col="urgency" active={sortKey} dir={sortDir} />
                </th>
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Stress Index
                </th>
                <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Telemetry Status
                </th>
                <th className="py-3 px-4 text-right text-[10px] font-bold uppercase tracking-wider text-slate-400 sticky right-0 bg-slate-50/95 z-10 shadow-[-3px_0_6px_-2px_rgba(0,0,0,0.04)]">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {pageItems.map((asset) => {
                const hasTelemetry = asset.has_telemetry !== false;
                const prob = asset.latest_probability;

                return (
                  <tr
                    key={asset.asset_id}
                    onClick={() => navigate(`/assets/${asset.asset_id}`)}
                    className="hover:bg-purple-50/20 transition-colors cursor-pointer group"
                  >
                    {/* Asset ID (Sticky Left) */}
                    <td className="py-3 px-3 sticky left-0 bg-white group-hover:bg-purple-50/30 z-10 shadow-[2px_0_6px_-2px_rgba(0,0,0,0.04)] transition-colors">
                      <div className="flex flex-col">
                        <Link
                          to={`/assets/${asset.asset_id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-mono font-bold text-xs text-slate-900 group-hover:text-purple-600 transition-colors"
                        >
                          {asset.asset_id}
                        </Link>
                        {asset.asset_name && (
                          <span className="text-[10px] text-slate-400 font-sans truncate max-w-[110px]">
                            {asset.asset_name}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Type */}
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap font-medium text-xs">
                      {asset.asset_type}
                    </td>

                    {/* Technology */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="px-1.5 py-0.5 rounded-full text-[9px] font-mono font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                        {asset.technology}
                      </span>
                    </td>

                    {/* Location */}
                    <td className="py-3 px-3 text-slate-500 whitespace-nowrap max-w-[160px]">
                      <div className="flex items-center gap-1.5 truncate">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate" title={`${asset.city ? `${asset.city}, ` : ''}${asset.country || asset.region}`}>
                          {asset.city ? `${asset.city}, ` : ''}
                          {asset.country || asset.region}
                        </span>
                      </div>
                    </td>

                    {/* Users */}
                    <td className="py-3 px-3 font-mono font-medium text-slate-800 text-right whitespace-nowrap text-xs">
                      {asset.connected_users.toLocaleString()}
                    </td>

                    {/* Predicted Degradation Probability */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      {hasTelemetry && prob != null ? (
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-xs text-slate-900">
                            {(prob * 100).toFixed(1)}%
                          </span>
                          <div className="w-10 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                prob >= 0.70
                                  ? 'bg-rose-500'
                                  : prob >= 0.50
                                  ? 'bg-orange-500'
                                  : prob >= 0.35
                                  ? 'bg-amber-400'
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.min(100, prob * 100)}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">
                          No telemetry yet
                        </span>
                      )}
                    </td>

                    {/* Risk Level */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      {hasTelemetry && asset.risk_level ? (
                        <RiskBadge level={asset.risk_level} size="sm" />
                      ) : (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-400 font-mono">
                          Pending
                        </span>
                      )}
                    </td>

                    {/* Urgency */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      {hasTelemetry && asset.urgency ? (
                        <UrgencyBadge urgency={asset.urgency} size="sm" />
                      ) : (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-400 font-mono">
                          Pending
                        </span>
                      )}
                    </td>

                    {/* Network Stress Index (Derived Display Indicator) */}
                    <td className="py-3 px-3 whitespace-nowrap font-mono text-xs">
                      {hasTelemetry && asset.network_stress_index !== undefined && asset.network_stress_index !== null ? (
                        <span
                          className={`font-bold ${
                            asset.network_stress_index >= 75
                              ? 'text-rose-600'
                              : asset.network_stress_index >= 50
                              ? 'text-amber-600'
                              : 'text-emerald-600'
                          }`}
                          title={`Network Stress Index: ${asset.network_stress_index.toFixed(1)}%`}
                        >
                          {asset.network_stress_index.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">--</span>
                      )}
                    </td>

                    {/* Telemetry Status */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      {hasTelemetry ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Activity className="w-2.5 h-2.5 text-emerald-500" />
                          Streaming
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200"
                          title="Prediction will appear after the next scheduled observation"
                        >
                          <RadioTower className="w-2.5 h-2.5 text-amber-500" />
                          No Telemetry
                        </span>
                      )}
                    </td>

                    {/* Actions (Sticky Right) */}
                    <td className="py-3 px-4 text-right whitespace-nowrap sticky right-0 bg-white group-hover:bg-purple-50/30 z-10 shadow-[-3px_0_6px_-2px_rgba(0,0,0,0.04)] transition-colors">
                      <Link
                        to={`/assets/${asset.asset_id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-900 group-hover:bg-purple-600 text-white font-medium text-[11px] transition-colors shadow-xs"
                      >
                        <span>Investigate</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-white rounded-[20px] border border-slate-200/80 shadow-sm px-5 py-3">
          <p className="text-xs text-slate-500 font-mono">
            Showing <strong className="text-slate-800">{pageStart + 1}–{pageEnd}</strong> of{' '}
            <strong className="text-slate-800">{items.length}</strong> assets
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
                if (
                  idx > 0 &&
                  typeof arr[idx - 1] === 'number' &&
                  (p as number) - (arr[idx - 1] as number) > 1
                ) {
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
