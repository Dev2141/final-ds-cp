import React, { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { ModeSelectorPill } from '../common/ModeSelectorPill';
import { useIntelligence } from '../../context/IntelligenceContext';
import { Activity, Layers, MapPin, Database, Cpu, Menu, X } from 'lucide-react';

export const Header: React.FC = () => {
  const { isBackendOnline, isCheckingBackend } = useIntelligence();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { to: '/overview', label: 'Overview', icon: Activity },
    { to: '/work-queue', label: 'Work Queue', icon: Layers },
    { to: '/map', label: 'Network Map', icon: MapPin },
    { to: '/assets', label: 'Asset Registry', icon: Database },
    { to: '/analyze', label: 'Diagnostics', icon: Cpu },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/80 backdrop-blur-xl border-b border-slate-200/60 shadow-[0_1px_10px_rgba(0,0,0,0.02)] transition-all duration-300">
      <div className="max-w-[1440px] mx-auto px-6 h-20 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link to="/overview" className="flex items-center gap-3.5 group shrink-0">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#6366F1] to-[#7C3AED] flex items-center justify-center shadow-md shadow-indigo-500/20 group-hover:scale-105 group-hover:rotate-3 transition-all duration-300 text-white">
            <span className="font-extrabold text-base tracking-tighter">NX</span>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1">
              <span className="font-extrabold text-xl tracking-tight text-slate-900 group-hover:text-purple-700 transition-colors duration-200">
                NEXUS<span className="text-purple-600">NET</span>
              </span>
            </div>
            <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase -mt-0.5">
              Telecom Intelligence
            </span>
          </div>
        </Link>

        {/* Floating Pill Navigation Dock (Averon SaaS Visual DNA) */}
        <nav className="hidden lg:flex items-center bg-slate-100/80 p-1.5 rounded-full border border-slate-200/70 shadow-inner">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-4 py-2 rounded-full font-medium text-xs tracking-tight transition-all duration-200 ${
                    isActive
                      ? 'bg-slate-900 text-white font-semibold shadow-sm scale-[1.02]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Right Header Utilities */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Operating Mode Selector Pill */}
          <div className="hidden md:block">
            <ModeSelectorPill />
          </div>

          {/* Backend Connection Indicator Pill */}
          <div className="hidden xl:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-slate-700 text-[11px] font-medium">
            <span
              className={`w-2 h-2 rounded-full ${
                isCheckingBackend
                  ? 'bg-amber-400 animate-ping'
                  : isBackendOnline
                  ? 'bg-emerald-500 shadow-sm shadow-emerald-500/50'
                  : 'bg-rose-500'
              }`}
            />
            <span>
              {isCheckingBackend
                ? 'Connecting...'
                : isBackendOnline
                ? 'FastAPI Connected'
                : 'Backend Offline'}
            </span>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200/80 bg-white/95 backdrop-blur-xl px-6 py-4 flex flex-col gap-3 animate-in slide-in-from-top-2 duration-200 shadow-lg">
          <div className="pb-2 border-b border-slate-100">
            <ModeSelectorPill />
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-slate-900 text-white font-semibold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      )}
    </header>
  );
};
