import React from 'react';
import { AlertCircle, RefreshCw, ServerCrash } from 'lucide-react';
import { useIntelligence, BACKEND_UNAVAILABLE_MESSAGE } from '../../context/IntelligenceContext';

export const OfflineBanner: React.FC = () => {
  const { isBackendOnline, isCheckingBackend, checkBackend } = useIntelligence();

  // If backend is online or currently checking for the first time, don't show the error banner
  if (isBackendOnline === true || isBackendOnline === null) {
    return null;
  }

  return (
    <div className="relative z-50 w-full bg-rose-50 border-b border-rose-200/80 px-6 py-3.5 shadow-sm transition-all duration-200">
      <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-rose-900 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center shrink-0 text-rose-600">
            <ServerCrash className="w-4 h-4" />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
            <span className="font-semibold text-rose-950">Connection Error:</span>
            <span className="font-medium text-rose-800">
              {BACKEND_UNAVAILABLE_MESSAGE}
            </span>
          </div>
        </div>

        <button
          onClick={() => checkBackend()}
          disabled={isCheckingBackend}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 disabled:bg-rose-400 text-white font-semibold text-[11px] shadow-sm transition-all cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isCheckingBackend ? 'animate-spin' : ''}`} />
          <span>{isCheckingBackend ? 'Checking Server...' : 'Retry Connection'}</span>
        </button>
      </div>
    </div>
  );
};
