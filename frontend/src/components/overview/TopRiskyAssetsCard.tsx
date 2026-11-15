import React from 'react';
import { Link } from 'react-router-dom';
import { OverviewTopAsset, OperatingMode } from '../../types/intelligence';
import { RiskBadge } from '../common/RiskBadge';
import { UrgencyBadge } from '../common/UrgencyBadge';
import { ArrowUpRight, ShieldAlert, Users, Layers } from 'lucide-react';

interface TopRiskyAssetsCardProps {
  assets: OverviewTopAsset[];
  mode: OperatingMode;
}

export const TopRiskyAssetsCard: React.FC<TopRiskyAssetsCardProps> = ({ assets, mode }) => {
  const top5 = assets.slice(0, 5);

  return (
    <div className="w-full bg-white rounded-[28px] p-7 md:p-8 border border-slate-200/80 shadow-[0_4px_24px_-2px_rgba(15,23,42,0.04)] flex flex-col justify-between">
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-600" />
              <span>Top 5 Assets Needing Attention</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Highest-priority degradation alerts for active{' '}
              <strong className="capitalize text-slate-700">{mode} Mode</strong>, ranked strictly by Priority Score.
            </p>
          </div>
          <Link
            to="/work-queue"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-700 font-semibold text-xs transition-colors self-start sm:self-auto"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Open Work Queue</span>
          </Link>
        </div>

        {top5.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No assets match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-3">Rank</th>
                  <th className="py-3 px-3">Asset ID</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Location</th>
                  <th className="py-3 px-3">Users</th>
                  <th className="py-3 px-3">Probability</th>
                  <th className="py-3 px-3">Risk</th>
                  <th className="py-3 px-3">Likely Issue</th>
                  <th className="py-3 px-3">Urgency</th>
                  <th className="py-3 px-3">Priority</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {top5.map((asset) => (
                  <tr
                    key={asset.asset_id}
                    className="hover:bg-purple-50/30 transition-colors group"
                  >
                    <td className="py-3.5 px-3 font-mono font-bold text-slate-700">
                      #{asset.rank}
                    </td>
                    <td className="py-3.5 px-3 font-mono font-bold text-slate-900">
                      <Link
                        to={`/assets/${asset.asset_id}`}
                        className="hover:text-purple-600 transition-colors"
                      >
                        {asset.asset_id}
                      </Link>
                    </td>
                    <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                      {asset.asset_type}
                    </td>
                    <td className="py-3.5 px-3 text-slate-500 whitespace-nowrap">
                      {asset.location}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                      {asset.connected_users.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 font-mono font-bold text-slate-900">
                      {(asset.predicted_probability * 100).toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-3">
                      <RiskBadge level={asset.risk_level} size="sm" />
                    </td>
                    <td
                      className="py-3.5 px-3 text-slate-700 max-w-[200px] truncate"
                      title={asset.likely_issue_category}
                    >
                      {asset.likely_issue_category.replace(/_/g, ' ')}
                    </td>
                    <td className="py-3.5 px-3">
                      <UrgencyBadge urgency={asset.urgency} size="sm" />
                    </td>
                    <td className="py-3.5 px-3 font-mono font-bold text-purple-700">
                      {asset.priority_score.toFixed(4)}
                    </td>
                    <td className="py-3.5 px-3 text-right whitespace-nowrap">
                      <Link
                        to={`/assets/${asset.asset_id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-900 hover:bg-purple-900 text-white font-semibold text-[11px] shadow-sm transition-all"
                      >
                        <span>Open Investigation</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
