import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import L from 'leaflet';
import { MapAssetPoint, OperatingMode } from '../../types/intelligence';
import { Maximize2, Radio, Activity, MapPin } from 'lucide-react';

interface GlobalNetworkMapProps {
  assets: MapAssetPoint[];
  selectedAsset: MapAssetPoint | null;
  onSelectAsset: (asset: MapAssetPoint) => void;
  operatingMode: OperatingMode;
}

const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';

// Inject keyframe animations for glowing beacon pulses
const STYLE_INJECTION = `
@keyframes radar-pulse-glow {
  0% { transform: scale(0.6); opacity: 0.9; }
  50% { opacity: 0.45; }
  100% { transform: scale(2.8); opacity: 0; }
}
@keyframes radar-pulse-secondary {
  0% { transform: scale(0.4); opacity: 0.7; }
  60% { opacity: 0.3; }
  100% { transform: scale(2.2); opacity: 0; }
}
.beacon-ping-glow {
  animation: radar-pulse-glow 2.2s cubic-bezier(0.2, 0.8, 0.4, 1) infinite;
}
.beacon-ping-secondary {
  animation: radar-pulse-secondary 2.2s cubic-bezier(0.2, 0.8, 0.4, 1) infinite 0.7s;
}
`;

export const GlobalNetworkMap: React.FC<GlobalNetworkMapProps> = ({
  assets,
  selectedAsset,
  onSelectAsset,
  operatingMode,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const rfCoverageLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const fiberTrunksLayerGroupRef = useRef<L.LayerGroup | null>(null);

  // Layer toggles
  const [showRfCoverage, setShowRfCoverage] = useState<boolean>(true);
  const [showFiberTrunks, setShowFiberTrunks] = useState<boolean>(true);

  // Currently inspected asset (defaults to selectedAsset or first flagged asset or first asset)
  const inspectedAsset = useMemo(() => {
    if (selectedAsset) return selectedAsset;
    const flagged = assets.find((a) => a.is_flagged_in_mode || a.risk_level === 'Critical');
    return flagged || assets[0] || null;
  }, [selectedAsset, assets]);

  // Derive top priority nodes for the Quick Select dock
  const quickNodes = useMemo(() => {
    if (assets.length === 0) return [];
    // Prioritize critical and high-risk nodes, then medium, then healthy
    const sorted = [...assets].sort((a, b) => (b.priority_score || 0) - (a.priority_score || 0));
    return sorted.slice(0, 8);
  }, [assets]);

  // Ensure CSS animations are in DOM
  useEffect(() => {
    const styleId = 'nexusnet-map-glow-styles';
    if (!document.getElementById(styleId)) {
      const styleEl = document.createElement('style');
      styleEl.id = styleId;
      styleEl.textContent = STYLE_INJECTION;
      document.head.appendChild(styleEl);
    }
  }, []);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Find initial center based on available assets
      let initialCenter: [number, number] = [19.076, 72.8777]; // Default Mumbai metropolitan cluster
      let initialZoom = 11;

      if (assets.length > 0) {
        initialCenter = [assets[0].latitude, assets[0].longitude];
        if (assets.length > 1) {
          initialZoom = 10;
        }
      }

      const map = L.map(mapContainerRef.current, {
        center: initialCenter,
        zoom: initialZoom,
        minZoom: 3,
        maxZoom: 18,
        scrollWheelZoom: true,
        attributionControl: true,
      });

      // Layer groups for clean layer management
      const fiberGroup = L.layerGroup().addTo(map);
      const rfGroup = L.layerGroup().addTo(map);
      const markersGroup = L.layerGroup().addTo(map);

      fiberTrunksLayerGroupRef.current = fiberGroup;
      rfCoverageLayerGroupRef.current = rfGroup;
      markersLayerGroupRef.current = markersGroup;

      // Standard Street tile layer (OpenStreetMap)
      const tile = L.tileLayer(OSM_TILE_URL, {
        maxZoom: 19,
        attribution: OSM_ATTRIBUTION,
      }).addTo(map);
      tileLayerRef.current = tile;

      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        tileLayerRef.current = null;
        markersLayerGroupRef.current = null;
        rfCoverageLayerGroupRef.current = null;
        fiberTrunksLayerGroupRef.current = null;
      }
    };
  }, []);

  // Compute and Render Fiber Backbone Trunks
  useEffect(() => {
    if (!fiberTrunksLayerGroupRef.current) return;
    const group = fiberTrunksLayerGroupRef.current;
    group.clearLayers();

    if (!showFiberTrunks || assets.length < 2) return;

    // Connect geographically proximal nodes (e.g. within same city / region or nearest neighbors)
    const drawnEdges = new Set<string>();

    assets.forEach((asset, i) => {
      // Find 1 to 2 nearest neighbors
      const neighbors = assets
        .map((target, j) => {
          if (i === j) return null;
          const dLat = target.latitude - asset.latitude;
          const dLng = target.longitude - asset.longitude;
          const distSq = dLat * dLat + dLng * dLng;
          return { target, distSq };
        })
        .filter((item): item is { target: MapAssetPoint; distSq: number } => item !== null)
        .sort((a, b) => a.distSq - b.distSq)
        .slice(0, 2);

      neighbors.forEach(({ target, distSq }) => {
        // Connect if reasonably close (within ~2 degrees or same city)
        const isSameCity = asset.city && target.city && asset.city.toLowerCase() === target.city.toLowerCase();
        if (distSq < 4.0 || isSameCity) {
          const edgeKey = [asset.asset_id, target.asset_id].sort().join('--');
          if (!drawnEdges.has(edgeKey)) {
            drawnEdges.add(edgeKey);

            const coords: [number, number][] = [
              [asset.latitude, asset.longitude],
              [target.latitude, target.longitude],
            ];

            // 1. Ambient Wide Neon Glow Polyline
            const glowLine = L.polyline(coords, {
              color: '#06B6D4',
              weight: 6,
              opacity: 0.35,
              lineCap: 'round',
            });

            // 2. Core Dashed Fiber Line
            const coreLine = L.polyline(coords, {
              color: '#0284C7',
              weight: 2.2,
              opacity: 0.9,
              dashArray: '6, 8',
              lineCap: 'round',
            });

            group.addLayer(glowLine);
            group.addLayer(coreLine);
          }
        }
      });
    });
  }, [assets, showFiberTrunks]);

  // Render Glowing Beacon Markers and RF Coverage Circles
  useEffect(() => {
    if (!markersLayerGroupRef.current || !rfCoverageLayerGroupRef.current) return;

    const markersGroup = markersLayerGroupRef.current;
    const rfGroup = rfCoverageLayerGroupRef.current;

    markersGroup.clearLayers();
    rfGroup.clearLayers();

    assets.forEach((asset) => {
      const isCritical =
        asset.risk_level === 'Critical' || (asset.predicted_probability != null && asset.predicted_probability >= 0.70);
      const isHigh =
        asset.risk_level === 'High' || (asset.predicted_probability != null && asset.predicted_probability >= 0.50);
      const isMedium =
        asset.risk_level === 'Medium' || (asset.predicted_probability != null && asset.predicted_probability >= 0.35);

      const isInspected = inspectedAsset?.asset_id === asset.asset_id;

      // Status badge display label
      const statusBadge = isCritical
        ? 'CRITICAL'
        : isHigh
        ? 'HIGH RISK'
        : isMedium
        ? 'WATCHLIST'
        : 'NOMINAL';

      // Color coding
      let coreColor = '#10B981'; // Green (Healthy / Nominal)
      let glowRgba = 'rgba(16, 185, 129, 0.55)';
      let rfOuterColor = '#10B981';
      let rfFillColor = '#34D399';
      let rfFillOpacity = 0.16;

      if (isCritical) {
        coreColor = '#EF4444'; // Red (Critical)
        glowRgba = 'rgba(239, 68, 68, 0.65)';
        rfOuterColor = '#6366F1';
        rfFillColor = '#EF4444';
        rfFillOpacity = 0.18;
      } else if (isHigh) {
        coreColor = '#F97316'; // Orange (High)
        glowRgba = 'rgba(249, 115, 22, 0.6)';
        rfOuterColor = '#818CF8';
        rfFillColor = '#F97316';
        rfFillOpacity = 0.15;
      } else if (isMedium) {
        coreColor = '#8B5CF6'; // Purple (Watchlist / Early Warning τ ≥ 0.35)
        glowRgba = 'rgba(139, 92, 246, 0.55)';
        rfOuterColor = '#818CF8';
        rfFillColor = '#C7D2FE';
        rfFillOpacity = 0.14;
      }

      // ── 1. RF Coverage Concentric Circles ────────────────────────────────────
      if (showRfCoverage) {
        const outerRadius = isCritical ? 3400 : isHigh ? 3000 : 2500;
        const innerRadius = Math.round(outerRadius * 0.5);

        // Outer concentric ring
        const outerCircle = L.circle([asset.latitude, asset.longitude], {
          radius: outerRadius,
          color: rfOuterColor,
          weight: isCritical ? 2 : 1.8,
          dashArray: isCritical ? '8, 8' : undefined,
          fillColor: rfFillColor,
          fillOpacity: rfFillOpacity,
        });

        // Inner concentric radar wave
        const innerCircle = L.circle([asset.latitude, asset.longitude], {
          radius: innerRadius,
          color: coreColor,
          weight: 1.2,
          fillColor: coreColor,
          fillOpacity: 0.12,
        });

        rfGroup.addLayer(outerCircle);
        rfGroup.addLayer(innerCircle);
      }

      // ── 2. Glowing Beacon Marker ───────────────────────────────────────────
      const markerSize = isInspected ? 22 : 18;
      const coreSize = isInspected ? 16 : 14;

      const markerHtml = `
        <div style="position: relative; width: ${markerSize}px; height: ${markerSize}px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
          <!-- Primary Glowing Radar Pulse -->
          <div class="beacon-ping-glow" style="position: absolute; inset: -10px; border-radius: 9999px; border: 2.5px solid ${coreColor}; background: ${glowRgba}; pointer-events: none;"></div>
          
          <!-- Secondary Staggered Radar Wave -->
          <div class="beacon-ping-secondary" style="position: absolute; inset: -16px; border-radius: 9999px; border: 1.5px solid ${coreColor}; opacity: 0.6; pointer-events: none;"></div>
          
          <!-- Solid Core Dot with Neon Box-Shadow -->
          <div style="
            width: ${coreSize}px;
            height: ${coreSize}px;
            border-radius: 9999px;
            background-color: ${coreColor};
            border: 2.5px solid #FFFFFF;
            box-shadow: 0 0 16px ${coreColor}, 0 0 28px ${glowRgba}, 0 2px 8px rgba(0,0,0,0.45);
            position: relative;
            z-index: 10;
            transition: transform 0.2s ease;
          "></div>
        </div>
      `;

      const customIcon = L.divIcon({
        className: 'nexusnet-glowing-beacon-marker',
        html: markerHtml,
        iconSize: [markerSize, markerSize],
        iconAnchor: [markerSize / 2, markerSize / 2],
      });

      const marker = L.marker([asset.latitude, asset.longitude], {
        icon: customIcon,
        zIndexOffset: isInspected ? 1000 : isCritical ? 500 : 100,
      });

      marker.on('click', () => {
        onSelectAsset(asset);
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([asset.latitude, asset.longitude], 13, { duration: 1.2 });
        }
      });

      // Quick hover popup
      const popupHtml = `
        <div style="font-family: 'Plus Jakarta Sans', sans-serif; padding: 4px 6px; font-size: 11px; min-width: 190px;">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
            <strong style="font-family: 'JetBrains Mono', monospace; font-size: 12px; color: #0F172A;">${asset.asset_id}</strong>
            <span style="font-size: 9px; font-weight: 700; color: ${coreColor}; text-transform: uppercase;">${statusBadge}</span>
          </div>
          <div style="color: #64748B; margin-top: 2px;">${asset.asset_type} • ${asset.city || asset.country || asset.region}</div>
          <div style="margin-top: 4px; font-family: 'JetBrains Mono', monospace; font-size: 11px; font-weight: 700; color: ${coreColor};">
            Degradation: ${(asset.predicted_probability * 100).toFixed(1)}%
          </div>
          <div style="margin-top: 5px; font-size: 10px; color: #7C3AED; font-weight: 600;">
            Click to inspect telemetry →
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml, { closeButton: false, offset: [0, -8] });
      marker.on('mouseover', () => marker.openPopup());

      markersGroup.addLayer(marker);
    });
  }, [assets, inspectedAsset, showRfCoverage, onSelectAsset]);

  // Center on selected asset if updated from outside
  useEffect(() => {
    if (!selectedAsset || !mapInstanceRef.current) return;
    mapInstanceRef.current.flyTo(
      [selectedAsset.latitude, selectedAsset.longitude],
      Math.max(mapInstanceRef.current.getZoom(), 12),
      { duration: 1.2 }
    );
  }, [selectedAsset]);

  // Fit all markers button handler
  const handleFitAll = useCallback(() => {
    if (!mapInstanceRef.current || assets.length === 0) return;
    const bounds = L.latLngBounds(assets.map((a) => [a.latitude, a.longitude]));
    mapInstanceRef.current.fitBounds(bounds, { padding: [60, 60], maxZoom: 12 });
  }, [assets]);

  const handleSelectNode = useCallback(
    (asset: MapAssetPoint) => {
      onSelectAsset(asset);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.flyTo([asset.latitude, asset.longitude], 13, { duration: 1.2 });
      }
    },
    [onSelectAsset]
  );

  const inspectedColor =
    inspectedAsset?.risk_level === 'Critical'
      ? '#EF4444'
      : inspectedAsset?.risk_level === 'High'
      ? '#F97316'
      : inspectedAsset?.risk_level === 'Medium'
      ? '#8B5CF6'
      : '#10B981';

  return (
    <div className="relative w-full h-[680px] rounded-[28px] overflow-hidden border border-slate-200/80 shadow-[0_4px_24px_-2px_rgba(15,23,42,0.06)] bg-slate-50">
      {/* Map container DOM */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* ── TOP-LEFT CONTROL PILL DOCK ──────────────────────────────────────── */}
      <div className="absolute top-4 left-4 z-[400] flex flex-wrap items-center gap-1.5 bg-white/95 backdrop-blur-md rounded-full px-2.5 py-1.5 border border-slate-200/90 shadow-lg text-xs font-semibold">
        {/* Basemap Indicator */}
        <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900 text-white shadow-sm font-semibold">
          <MapPin className="w-3.5 h-3.5 text-purple-400" />
          <span>Standard Street</span>
        </div>

        <div className="w-[1px] h-4 bg-slate-200 mx-1 hidden sm:block" />

        {/* RF Coverage Toggle */}
        <button
          onClick={() => setShowRfCoverage(!showRfCoverage)}
          className={`px-3 py-1.5 rounded-full border transition-all cursor-pointer flex items-center gap-1.5 ${
            showRfCoverage
              ? 'bg-purple-50 text-purple-700 border-purple-300 font-bold shadow-sm'
              : 'bg-white/60 text-slate-500 border-slate-200 hover:bg-slate-100'
          }`}
          title="Toggle RF coverage heatmap rings"
        >
          <Radio className="w-3.5 h-3.5 text-purple-600" />
          <span>RF Coverage</span>
        </button>

        {/* Fiber Trunks Toggle */}
        <button
          onClick={() => setShowFiberTrunks(!showFiberTrunks)}
          className={`px-3 py-1.5 rounded-full border transition-all cursor-pointer flex items-center gap-1.5 ${
            showFiberTrunks
              ? 'bg-blue-50 text-blue-700 border-blue-300 font-bold shadow-sm'
              : 'bg-white/60 text-slate-500 border-slate-200 hover:bg-slate-100'
          }`}
          title="Toggle glowing fiber backbone trunk lines"
        >
          <Activity className="w-3.5 h-3.5 text-blue-600" />
          <span>Fiber Trunks</span>
        </button>
      </div>

      {/* ── TOP-RIGHT INSPECTING PILL DOCK ──────────────────────────────────── */}
      <div className="absolute top-4 right-4 z-[400] hidden sm:flex items-center gap-2.5 bg-white/95 backdrop-blur-md rounded-full px-4 py-2 border border-slate-200/90 shadow-lg text-xs font-semibold">
        <div className="relative flex items-center justify-center">
          <span
            className="w-2.5 h-2.5 rounded-full animate-ping absolute"
            style={{ backgroundColor: inspectedColor, opacity: 0.75 }}
          />
          <span
            className="w-2.5 h-2.5 rounded-full relative"
            style={{ backgroundColor: inspectedColor }}
          />
        </div>
        <span className="text-slate-400 font-normal">Inspecting:</span>
        <span className="font-mono font-bold text-slate-900 tracking-tight">
          {inspectedAsset ? inspectedAsset.asset_id : 'No Node Selected'}
        </span>
      </div>

      {/* ── BOTTOM FLOATING QUICK SELECT DOCK ───────────────────────────────── */}
      <div className="absolute bottom-6 left-6 right-6 md:left-8 md:right-8 z-[400] bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/90 p-3.5 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-extrabold tracking-wider text-slate-400 font-mono mr-1">
          QUICK SELECT NODE:
        </span>

        {/* All Nodes pill */}
        <button
          onClick={handleFitAll}
          className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
            !selectedAsset
              ? 'bg-purple-900 text-white shadow-md'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Maximize2 className="w-3 h-3" />
          <span>All Nodes</span>
        </button>

        {/* Node quick pills */}
        {quickNodes.map((asset) => {
          const isSelected = inspectedAsset?.asset_id === asset.asset_id;
          const dotColor =
            asset.risk_level === 'Critical'
              ? '#EF4444'
              : asset.risk_level === 'High'
              ? '#F97316'
              : asset.risk_level === 'Medium'
              ? '#8B5CF6'
              : '#10B981';

          return (
            <button
              key={asset.asset_id}
              onClick={() => handleSelectNode(asset)}
              className={`px-3 py-1 rounded-full text-xs font-mono font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                isSelected
                  ? 'bg-slate-900 text-white shadow-md ring-2 ring-purple-500/30'
                  : 'bg-slate-50 border border-slate-200/80 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
              }`}
            >
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: dotColor }} />
              <span>{asset.asset_id}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
