import React from 'react';
import { useIntelligence } from '../../context/IntelligenceContext';
import { ShieldCheck } from 'lucide-react';

export const Footer: React.FC = () => {
  const { operatingMode } = useIntelligence();

  return (
    <footer className="w-full border-t border-slate-200/60 bg-white/50 backdrop-blur-md py-6 px-6 mt-auto relative z-10">
      <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-indigo-500" />
          <span className="font-semibold text-slate-700">NEXUSNET</span>
          <span>•</span>
          <span>Controlled Synthetic Telecom Intelligence & Decision Support</span>
        </div>

        <div className="flex items-center gap-4 text-[11px]">
          <span>
            Active Stance: <strong className="capitalize text-slate-700 font-mono">{operatingMode} Mode</strong>
          </span>
          <span>•</span>
          <span className="text-slate-400">
            Advisory Engineering Guidance • Non-Actuating
          </span>
        </div>
      </div>
    </footer>
  );
};
