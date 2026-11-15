import React from 'react';

interface MapLegendProps {
  className?: string;
  isFloating?: boolean;
}

export const MapLegend: React.FC<MapLegendProps> = ({ className = '', isFloating = false }) => {
  const legendItems = [
    {
      label: 'Critical Priority',
      description: 'Prob ≥ 70% or Critical Risk',
      color: '#E11D48',
      dotClass: 'bg-rose-600',
      pulse: true,
      tag: 'Critical',
      tagClass: 'bg-rose-50 text-rose-700 border-rose-200',
    },
    {
      label: 'High Urgency',
      description: 'Prob ≥ 50% or High Risk',
      color: '#EA580C',
      dotClass: 'bg-orange-500',
      pulse: false,
      tag: 'High',
      tagClass: 'bg-orange-50 text-orange-700 border-orange-200',
    },
    {
      label: 'Watchlist / Surveillance',
      description: 'Prob ≥ 35% (Early Warning)',
      color: '#8B5CF6',
      dotClass: 'bg-purple-600',
      pulse: false,
      tag: 'Watchlist',
      tagClass: 'bg-purple-50 text-purple-700 border-purple-200',
    },
    {
      label: 'Nominal / Low Risk',
      description: 'Baseline Operation',
      color: '#059669',
      dotClass: 'bg-emerald-500',
      pulse: false,
      tag: 'Nominal',
      tagClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
  ];

  return (
    <div
      className={`${
        isFloating
          ? 'bg-white/95 backdrop-blur-md rounded-[20px] p-3.5 border border-slate-200/80 shadow-lg'
          : 'bg-white rounded-[20px] p-4 border border-slate-200/80 shadow-sm'
      } ${className}`}
    >
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          Marker Classification
        </span>
        <span className="text-[9px] font-mono text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
          GIS Radar
        </span>
      </div>

      <div className="flex flex-col gap-2">
        {legendItems.map((item) => (
          <div key={item.label} className="flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <div className="relative w-3.5 h-3.5 flex items-center justify-center shrink-0">
                {item.pulse && (
                  <span
                    className="absolute inset-0 rounded-full animate-ping opacity-75"
                    style={{ backgroundColor: item.color }}
                  />
                )}
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white shadow-sm relative z-10"
                  style={{ backgroundColor: item.color }}
                />
              </div>
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-slate-800 leading-tight">
                  {item.label}
                </span>
                <span className="text-[9px] text-slate-400 font-mono">
                  {item.description}
                </span>
              </div>
            </div>
            <span
              className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${item.tagClass}`}
            >
              {item.tag}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
