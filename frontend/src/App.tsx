import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { IntelligenceProvider } from './context/IntelligenceContext';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { AmbientGlow } from './components/common/AmbientGlow';
import { OfflineBanner } from './components/common/OfflineBanner';
import { ErrorBoundary } from './components/common/ErrorBoundary';

// Story-Based Main Pages
import { Overview } from './pages/Overview';
import { WorkQueue } from './pages/WorkQueue';
import { AssetDetail } from './pages/AssetDetail';
import { NetworkMap } from './pages/NetworkMap';
import { AssetManagement } from './pages/AssetManagement';
import { AnalyzeTelemetry } from './pages/AnalyzeTelemetry';

const PageRoutes: React.FC = () => {
  const location = useLocation();

  return (
    <div key={location.pathname} className="w-full animate-page-transition">
      <Routes location={location}>
        <Route path="/" element={<Navigate to="/overview" replace />} />
        <Route path="/overview" element={<Overview />} />
        <Route path="/work-queue" element={<WorkQueue />} />
        <Route path="/assets" element={<AssetManagement />} />
        <Route path="/assets/:id" element={<AssetDetail />} />
        <Route path="/map" element={<NetworkMap />} />
        <Route path="/analyze" element={<AnalyzeTelemetry />} />
        <Route path="*" element={<Navigate to="/overview" replace />} />
      </Routes>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <IntelligenceProvider>
      <Router>
        <div className="min-h-screen bg-[#FAF9FF] text-slate-900 font-sans relative flex flex-col selection:bg-purple-100 selection:text-purple-900 overflow-x-hidden">
          {/* Averon Ethereal Radial Ambient Glows */}
          <AmbientGlow />

          {/* Top Offline Connection Banner */}
          <OfflineBanner />

          {/* Frosted Floating Pill Header */}
          <Header />

          {/* Main Story-Based Workspace */}
          <main className="flex-1 w-full max-w-[1440px] mx-auto px-6 py-8 relative z-10">
            <ErrorBoundary>
              <PageRoutes />
            </ErrorBoundary>
          </main>

          {/* Averon SaaS System Footer */}
          <Footer />
        </div>
      </Router>
    </IntelligenceProvider>
  );
};

export default App;
