import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { RotateCcw } from 'lucide-react';
import { STATE_META_MAP } from '../../data/nationalAnalyticsData';
import { useTheme } from '../../context/ThemeContext';

export interface StateMapMetric {
  state: string;
  parcels: number;
  areaHa: number;
  acquiredHa: number;
  completionPct: number;
  disbursedCr: number;
  pendingCr: number;
  delayedProjects: number;
}

const INDIA_CENTER: [number, number] = [22.35, 79.4];
const INDIA_ZOOM = 4.6;

const colorForCompletion = (pct: number): string => {
  if (pct >= 85) return '#0F6B5C';
  if (pct >= 65) return '#2563EB';
  if (pct >= 45) return '#B45309';
  return '#B91C1C';
};

export const IndiaAcquisitionMap: React.FC<{
  stateMetrics: StateMapMetric[];
  selectedState: string;
  onSelectState: (state: string) => void;
}> = ({ stateMetrics, selectedState, onSelectState }) => {
  const { isDark } = useTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: INDIA_CENTER,
      zoom: INDIA_ZOOM,
      minZoom: 4,
      maxZoom: 8,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    tileRef.current = L.tileLayer(
      isDark
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      {
        attribution: '&copy; OpenStreetMap &copy; CARTO · Illustrative demo data',
        subdomains: 'abcd',
        maxZoom: 18,
      }
    ).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileRef.current) {
      map.removeLayer(tileRef.current);
      tileRef.current = null;
    }
    tileRef.current = L.tileLayer(
      isDark
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      {
        attribution: '&copy; OpenStreetMap &copy; CARTO · Illustrative demo data',
        subdomains: 'abcd',
        maxZoom: 18,
      }
    ).addTo(map);
    tileRef.current.bringToBack();
  }, [isDark]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const maxArea = Math.max(1, ...stateMetrics.map((m) => m.areaHa));

    stateMetrics.forEach((metric) => {
      const geo = STATE_META_MAP.get(metric.state);
      if (!geo) return;
      const isSelected = selectedState === metric.state;
      const isDimmed = selectedState !== 'All' && !isSelected;
      const color = colorForCompletion(metric.completionPct);
      const radius = 14 + (metric.areaHa / maxArea) * 20;

      const circle = L.circleMarker([geo.lat, geo.lng], {
        radius: isSelected ? radius + 3 : radius,
        fillColor: color,
        color: isSelected ? '#0B1524' : '#FFFFFF',
        weight: isSelected ? 2.5 : 1.5,
        opacity: isDimmed ? 0.35 : 0.95,
        fillOpacity: isDimmed ? 0.25 : 0.78,
      });

      circle.bindTooltip(
        `<div style="font-family:Public Sans,sans-serif;line-height:1.4;min-width:170px">
          <div style="font-weight:600;font-size:13px;margin-bottom:4px;color:#F8F8F6">${metric.state} (${geo.code})</div>
          <div style="font-size:11.5px;color:#CBD5E1;display:flex;justify-content:space-between;gap:12px"><span>Parcels</span><strong style="color:#fff">${metric.parcels.toLocaleString('en-IN')}</strong></div>
          <div style="font-size:11.5px;color:#CBD5E1;display:flex;justify-content:space-between;gap:12px"><span>Area</span><strong style="color:#fff">${metric.areaHa.toFixed(0)} ha</strong></div>
          <div style="font-size:11.5px;color:#CBD5E1;display:flex;justify-content:space-between;gap:12px"><span>Completion</span><strong style="color:#7DD3C4">${metric.completionPct.toFixed(1)}%</strong></div>
          <div style="font-size:11.5px;color:#CBD5E1;display:flex;justify-content:space-between;gap:12px"><span>Disbursed</span><strong style="color:#fff">₹${metric.disbursedCr.toFixed(1)} Cr</strong></div>
          <div style="font-size:11.5px;color:#CBD5E1;display:flex;justify-content:space-between;gap:12px"><span>Pending</span><strong style="color:#FBBF24">₹${metric.pendingCr.toFixed(1)} Cr</strong></div>
        </div>`,
        {
          className: 'bhusetu-parcel-tooltip',
          direction: 'top',
          offset: [0, -radius * 0.6],
        }
      );

      // Subtle state code label centered inside marker
      const label = L.marker([geo.lat, geo.lng], {
        interactive: false,
        icon: L.divIcon({
          className: '',
          html: `<div style="font-family:'IBM Plex Mono',monospace;font-size:11px;font-weight:600;color:${
            isDimmed ? 'rgba(11,21,36,0.4)' : '#FFFFFF'
          };text-align:center;line-height:1;pointer-events:none;text-shadow:0 1px 2px rgba(11,21,36,0.45)">${
            geo.code
          }</div>`,
          iconSize: [28, 12],
          iconAnchor: [14, 6],
        }),
      });

      circle.on('click', () => {
        onSelectState(selectedState === metric.state ? 'All' : metric.state);
      });

      circle.addTo(group);
      label.addTo(group);
    });

    if (selectedState !== 'All') {
      const geo = STATE_META_MAP.get(selectedState);
      if (geo) {
        map.flyTo([geo.lat, geo.lng], 6.0, { duration: 0.45 });
      }
    } else {
      map.flyTo(INDIA_CENTER, INDIA_ZOOM, { duration: 0.45 });
    }
  }, [stateMetrics, selectedState, onSelectState]);

  const resetView = () => {
    onSelectState('All');
    mapRef.current?.flyTo(INDIA_CENTER, INDIA_ZOOM, { duration: 0.4 });
  };

  return (
    <div className="relative w-full h-[360px] rounded-[4px] overflow-hidden border border-[#0B1524]/9 dark:border-slate-200/10 bg-[#ECECE8] dark:bg-[#1E2E42]">
      <div ref={containerRef} className="w-full h-full" />

      {/* Top-right Reset View button */}
      <button
        type="button"
        onClick={resetView}
        className="absolute top-3 right-3 z-[400] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11.5px] font-semibold bg-white dark:bg-[#111A26] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] shadow-xs hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B] transition-colors"
      >
        <RotateCcw className="w-3 h-3" />
        Reset View
      </button>

      {/* Bottom-left Legend */}
      <div className="absolute bottom-3 left-3 z-[400] bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] px-3 py-2 shadow-xs text-[11px] text-[#334155] dark:text-[#C5D0DD]">
        <p className="font-semibold text-[#0B1524] dark:text-[#EDF1F5] mb-1">Acquisition Completion (Demo)</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0F6B5C]" />
            85%+
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
            65–84%
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#B45309]" />
            45–64%
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#B91C1C]" />
            &lt;45%
          </span>
        </div>
      </div>
    </div>
  );
};
