import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  PieChart,
  Pie,
} from 'recharts';

interface BreakdownItem {
  name: string;
  count: number;
}

interface BreakdownChartsProps {
  assetTypeData: Record<string, number> | BreakdownItem[];
  technologyData: Record<string, number> | BreakdownItem[];
  regionalData: Record<string, number> | BreakdownItem[];
}

const PALETTE = ['#6366F1', '#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#EC4899'];

function normalizeData(input: Record<string, number> | BreakdownItem[] | undefined): BreakdownItem[] {
  if (!input) return [];
  if (Array.isArray(input)) return input;
  return Object.entries(input).map(([name, count]) => ({ name, count }));
}

export const BreakdownCharts: React.FC<BreakdownChartsProps> = ({
  assetTypeData,
  technologyData,
  regionalData,
}) => {
  const assetTypes = normalizeData(assetTypeData);
  const technologies = normalizeData(technologyData);
  const regions = normalizeData(regionalData);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* 1. Asset Type Breakdown */}
      <div className="bg-white rounded-[28px] p-7 border border-slate-200/80 shadow-[0_4px_24px_-2px_rgba(15,23,42,0.04)] flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Asset Type Distribution
            </h3>
            <span className="text-[10px] font-mono text-slate-400">4 Categories</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Macro Towers, Base Stations, Small Cells, and Gateways.
          </p>
        </div>

        <div className="h-56 w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={assetTypes} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10, fill: '#64748B' }}
                interval={0}
                angle={-15}
                textAnchor="end"
              />
              <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0F172A',
                  border: 'none',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '11px',
                }}
                formatter={(val: any) => [`${val} Assets`, 'Fleet Count']}
              />
              <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                {assetTypes.map((_, index) => (
                  <Cell key={`cell-type-${index}`} fill={PALETTE[index % PALETTE.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. Technology Generation Breakdown */}
      <div className="bg-white rounded-[28px] p-7 border border-slate-200/80 shadow-[0_4px_24px_-2px_rgba(15,23,42,0.04)] flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Technology Generation
            </h3>
            <span className="text-[10px] font-mono text-slate-400">5G NR vs 4G LTE</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Carrier cellular generation mix across 500 assets.
          </p>
        </div>

        <div className="h-56 w-full mt-4 flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={technologies}
                dataKey="count"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={80}
                paddingAngle={4}
              >
                {technologies.map((_, index) => (
                  <Cell key={`cell-tech-${index}`} fill={index === 0 ? '#7C3AED' : '#3B82F6'} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0F172A',
                  border: 'none',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '11px',
                }}
                formatter={(val: any) => [`${val} Nodes`, 'Count']}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="flex items-center justify-center gap-6 pt-2 border-t border-slate-100 text-xs">
          {technologies.map((t, idx) => (
            <div key={t.name} className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: idx === 0 ? '#7C3AED' : '#3B82F6' }}
              />
              <span className="font-semibold text-slate-700">{t.name}:</span>
              <span className="font-mono text-slate-500">{t.count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Regional Distribution */}
      <div className="bg-white rounded-[28px] p-7 border border-slate-200/80 shadow-[0_4px_24px_-2px_rgba(15,23,42,0.04)] flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Continental Coverage
            </h3>
            <span className="text-[10px] font-mono text-slate-400">6 Continents</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Global geographic asset deployment across continents.
          </p>
        </div>

        <div className="h-56 w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={regions}
              margin={{ top: 5, right: 20, left: 25, bottom: 5 }}
            >
              <XAxis type="number" tick={{ fontSize: 10, fill: '#64748B' }} />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fontSize: 10, fill: '#64748B' }}
                width={80}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0F172A',
                  border: 'none',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '11px',
                }}
                formatter={(val: any) => [`${val} Nodes`, 'Continental Count']}
              />
              <Bar dataKey="count" radius={[0, 8, 8, 0]}>
                {regions.map((_, index) => (
                  <Cell key={`cell-reg-${index}`} fill={PALETTE[index % PALETTE.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
