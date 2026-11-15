import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { OverviewMapMarker, OperatingMode } from '../../types/intelligence';
import { MapPin, ArrowUpRight } from 'lucide-react';

interface OverviewMiniMapProps {
  markers: OverviewMapMarker[];
  mode: OperatingMode;
}

export const OverviewMiniMap: React.FC<OverviewMiniMapProps> = ({ markers, mode }) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet map instance once
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [20, 10],
        zoom: 2,
        minZoom: 1,
        maxZoom: 10,
        scrollWheelZoom: false,
        attributionControl: true,
      });

      // Standard OpenStreetMap basemap
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      }).addTo(map);

      const markerLayer = L.layerGroup().addTo(map);
      markerLayerRef.current = markerLayer;
      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerLayerRef.current = null;
      }
    };
  }, []);

  // Update markers when data or mode changes
  useEffect(() => {
    if (!mapInstanceRef.current || !markerLayerRef.current) return;

    const layer = markerLayerRef.current;
    layer.clearLayers();

    markers.forEach((marker) => {
      const isCritical =
        marker.risk_level === 'Critical' || (marker.predicted_probability && marker.predicted_probability >= 0.70);
      const isHigh =
        marker.risk_level === 'High' ||
        (marker.predicted_probability && marker.predicted_probability >= 0.50);
      const isMedium =
        marker.risk_level === 'Medium' ||
        (marker.predicted_probability && marker.predicted_probability >= 0.35);

      const color = isCritical
        ? '#E11D48'
        : isHigh
        ? '#EA580C'
        : isMedium
        ? '#D97706'
        : '#059669';

      const customIcon = L.divIcon({
        className: 'custom-leaflet-marker',
        html: `
          <div style="position: relative; width: 14px; height: 14px;">
            ${
              isCritical
                ? `<span style="position: absolute; inset: -4px; border-radius: 9999px; background-color: ${color}; opacity: 0.4; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></span>`
                : ''
            }
            <div style="width: 14px; height: 14px; border-radius: 9999px; background-color: ${color}; border: 2px solid white; box-shadow: 0 1px 4px rgba(0,0,0,0.3);"></div>
          </div>
        `,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });

      const popupContent = `
        <div style="font-family: 'Plus Jakarta Sans', sans-serif; padding: 4px; font-size: 11px;">
          <strong style="font-family: 'JetBrains Mono', monospace; font-size: 12px; color: #0F172A;">${marker.asset_id}</strong>
          <div style="color: #64748B; margin-top: 2px;">${marker.asset_type}</div>
          <div style="color: #64748B;">${marker.city || marker.region || 'Worldwide Site'}</div>
          <div style="margin-top: 6px; font-weight: 600; color: ${color};">
            Degradation Risk: ${(marker.predicted_probability * 100).toFixed(1)}%
          </div>
          <a href="/assets/${marker.asset_id}" style="display: inline-block; margin-top: 6px; color: #7C3AED; font-weight: 600; text-decoration: none;">
            Open Investigation →
          </a>
        </div>
      `;

      L.marker([marker.latitude, marker.longitude], { icon: customIcon })
        .bindPopup(popupContent)
        .addTo(layer);
    });
  }, [markers, mode]);

  return (
    <div className="w-full bg-white rounded-[28px] p-7 md:p-8 border border-slate-200/80 shadow-[0_4px_24px_-2px_rgba(15,23,42,0.04)] flex flex-col justify-between">
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <MapPin className="w-5 h-5 text-indigo-600" />
              <span>Geographic Fleet Mini-Map</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Live spatial coordinates and color-coded risk markers for active{' '}
              <strong className="capitalize text-slate-700 font-semibold">{mode} Mode</strong>.
            </p>
          </div>
          <Link
            to="/map"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 font-semibold text-xs transition-colors self-start sm:self-auto"
          >
            <span>Open Full Map</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Map Container */}
        <div className="w-full h-80 rounded-2xl overflow-hidden mt-5 border border-slate-200/80 relative z-0">
          <div ref={mapContainerRef} className="w-full h-full" />
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E11D48]" />
            <span>Critical</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#EA580C]" />
            <span>High Risk</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
            <span>Watchlist</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#059669]" />
            <span>Nominal</span>
          </div>
        </div>
        <span className="font-mono text-slate-400">
          Showing {markers.length} spatial points
        </span>
      </div>
    </div>
  );
};
