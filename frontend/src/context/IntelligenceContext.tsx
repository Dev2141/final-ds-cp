import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { OperatingMode } from '../types/intelligence';
import { checkBackendHealth } from '../api/client';

interface IntelligenceContextType {
  operatingMode: OperatingMode;
  setOperatingMode: (mode: OperatingMode) => void;
  isBackendOnline: boolean | null;
  isCheckingBackend: boolean;
  checkBackend: () => Promise<void>;
  backendError: string | null;
}

const IntelligenceContext = createContext<IntelligenceContextType | undefined>(undefined);

const OPERATING_MODE_KEY = 'nexusnet_operating_mode';
export const BACKEND_UNAVAILABLE_MESSAGE =
  'Backend unavailable. Start the FastAPI server at http://localhost:8000 to load NEXUSNET intelligence data.';

export const IntelligenceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [operatingMode, setOperatingModeState] = useState<OperatingMode>(() => {
    const saved = localStorage.getItem(OPERATING_MODE_KEY);
    if (saved === 'surveillance' || saved === 'balanced' || saved === 'dispatch') {
      return saved;
    }
    return 'balanced';
  });

  const [isBackendOnline, setIsBackendOnline] = useState<boolean | null>(null);
  const [isCheckingBackend, setIsCheckingBackend] = useState<boolean>(true);
  const [backendError, setBackendError] = useState<string | null>(null);

  const checkBackend = useCallback(async () => {
    setIsCheckingBackend(true);
    try {
      const online = await checkBackendHealth();
      setIsBackendOnline(online);
      if (online) {
        setBackendError(null);
      } else {
        setBackendError(BACKEND_UNAVAILABLE_MESSAGE);
      }
    } catch {
      setIsBackendOnline(false);
      setBackendError(BACKEND_UNAVAILABLE_MESSAGE);
    } finally {
      setIsCheckingBackend(false);
    }
  }, []);

  const setOperatingMode = useCallback((mode: OperatingMode) => {
    setOperatingModeState(mode);
    localStorage.setItem(OPERATING_MODE_KEY, mode);
  }, []);

  useEffect(() => {
    checkBackend();
  }, [checkBackend]);

  return (
    <IntelligenceContext.Provider
      value={{
        operatingMode,
        setOperatingMode,
        isBackendOnline,
        isCheckingBackend,
        checkBackend,
        backendError,
      }}
    >
      {children}
    </IntelligenceContext.Provider>
  );
};

export const useIntelligence = (): IntelligenceContextType => {
  const context = useContext(IntelligenceContext);
  if (!context) {
    throw new Error('useIntelligence must be used within an IntelligenceProvider');
  }
  return context;
};
