import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Layers, ZoomIn, ZoomOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import { INITIAL_PARCELS } from '../../data/demoData';
import { AcquisitionStatus } from '../../types/bhusetu';
import { STATUS_COLORS, formatHectares, formatINRFromLakhs } from '../../utils/format';

interface ParcelPlot {
  id: string;
  parcelIndex: number;
  points: string;
  labelX: number;
  labelY: number;
}

const HERO_PLOTS: ParcelPlot[] = [
  { id: 'UP-LKO-001', parcelIndex: 0, points: '38,62 162,48 176,126 48,138', labelX: 108, labelY: 96 },
  { id: 'UP-LKO-002', parcelIndex: 1, points: '170,47 296,36 308,116 184,125', labelX: 240, labelY: 84 },
  { id: 'UP-LKO-003', parcelIndex: 2, points: '304,35 426,28 438,108 316,115', labelX: 372, labelY: 74 },
  { id: 'UP-LKO-004', parcelIndex: 3, points: '50,146 178,134 192,216 62,228', labelX: 122, labelY: 184 },
  { id: 'UP-LKO-005', parcelIndex: 4, points: '186,133 310,124 326,204 200,215', labelX: 256, labelY: 172 },
  { id: 'UP-LKO-006', parcelIndex: 5, points: '318,123 440,116 452,196 334,203', labelX: 386, labelY: 162 },
  { id: 'UP-LKO-007', parcelIndex: 6, points: '64,236 196,224 214,302 80,316', labelX: 138, labelY: 272 },
  { id: 'UP-LKO-009', parcelIndex: 8, points: '204,223 332,212 346,290 222,301', labelX: 276, labelY: 258 },
  { id: 'UP-LKO-008', parcelIndex: 7, points: '340,211 454,204 468,282 354,289', labelX: 404, labelY: 248 },
];

const FILTERS: ('All' | 'Acquired' | 'Assessment' | 'Disputed')[] = ['All', 'Acquired', 'Assessment', 'Disputed'];

export const InteractiveHeroMap: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>('UP-LKO-001');
  const [filter, setFilter] = useState<'All' | 'Acquired' | 'Assessment' | 'Disputed'>('All');
  const [zoom, setZoom] = useState<number>(1);

  const selected = useMemo(
    () => INITIAL_PARCELS.find((p) => p.id === selectedId) || INITIAL_PARCELS[0],
    [selectedId]
  );

  const matchesFilter = (status: AcquisitionStatus) => {
    if (filter === 'All') return true;
    if (filter === 'Acquired') return status === 'Acquired' || status === 'Disbursed';
    if (filter === 'Assessment')
      return status === 'Under Assessment' || status === 'Compensation Approved' || status === 'Notified';
    return status === 'Disputed' || status === 'Under Verification';
  };

  const palette = STATUS_COLORS[selected.acquisitionStatus];

  return (
    <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[6px] overflow-hidden shadow-[0_24px_56px_-24px_rgba(11,21,36,0.16)] flex flex-col">
      {/* Top Map Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#0B1524]/8 dark:border-slate-200/9 bg-[#F8F8F6] dark:bg-[#0C1219]">
        <div className="flex items-center gap-2 text-[12.5px] font-medium text-[#0B1524] dark:text-[#EDF1F5]">
          <Layers className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE]" />
          <span>Lucknow Corridor · Mohanlalganj</span>
        </div>
        <div className="flex items-center gap-1 p-0.5 bg-[#EAE8E1] rounded-[4px]">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-2.5 py-1 text-[11.5px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                filter === f ? 'bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5] shadow-sm' : 'text-[#5F6875] dark:text-[#8F9CAE] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive SVG Cadastral Canvas */}
      <div className="relative bg-[#F2F0E9] h-[300px] sm:h-[325px] overflow-hidden select-none">
        {/* subtle cadastral grid */}
        <div
          className="absolute inset-0 opacity-45 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(11,21,36,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(11,21,36,0.06) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />

        <motion.svg
          viewBox="0 0 500 340"
          className="w-full h-full"
          animate={{ scale: zoom }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Proposed Highway Corridor Centerline */}
          <path
            d="M 10 218 Q 220 148 492 92"
            fill="none"
            stroke="#0B1524"
            strokeOpacity="0.16"
            strokeWidth="22"
            strokeLinecap="round"
          />
          <path
            d="M 10 218 Q 220 148 492 92"
            fill="none"
            stroke="#0B1524"
            strokeOpacity="0.48"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />

          {/* Subtle village road lines */}
          <path d="M 162 12 L 222 332" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeOpacity="0.85" />
          <path d="M 304 12 L 356 332" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeOpacity="0.85" />

          {/* Interactive Parcel Polygons */}
          {HERO_PLOTS.map((plot) => {
            const p = INITIAL_PARCELS[plot.parcelIndex];
            const color = STATUS_COLORS[p.acquisitionStatus];
            const isSelected = p.id === selectedId;
            const visible = matchesFilter(p.acquisitionStatus);

            return (
              <g
                key={plot.id}
                onClick={() => setSelectedId(p.id)}
                className="cursor-pointer focus:outline-none"
                role="button"
                tabIndex={0}
                aria-label={`Select parcel ${p.parcelCode}, Khasra ${p.khasraNo}, status ${p.acquisitionStatus}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(p.id);
                  }
                }}
              >
                <polygon
                  points={plot.points}
                  fill={color.fill}
                  fillOpacity={visible ? (isSelected ? 0.42 : 0.22) : 0.05}
                  stroke={isSelected ? '#0B1524' : color.stroke}
                  strokeWidth={isSelected ? 2.4 : 1.25}
                  strokeOpacity={visible ? 1 : 0.25}
                  className="transition-all duration-200 hover:fill-opacity-35"
                />
                <text
                  x={plot.labelX}
                  y={plot.labelY}
                  textAnchor="middle"
                  className="pointer-events-none select-none"
                  style={{
                    fontFamily: 'IBM Plex Mono, monospace',
                    fontSize: '11px',
                    fontWeight: isSelected ? 600 : 500,
                    fill: visible ? '#0B1524' : '#94A3B8',
                  }}
                >
                  {p.khasraNo}
                </text>
                {visible && (
                  <text
                    x={plot.labelX}
                    y={plot.labelY + 13}
                    textAnchor="middle"
                    className="pointer-events-none select-none"
                    style={{
                      fontFamily: 'Public Sans, sans-serif',
                      fontSize: '9.5px',
                      fill: '#334155',
                    }}
                  >
                    {p.areaHectares.toFixed(2)} ha
                  </text>
                )}
              </g>
            );
          })}
        </motion.svg>

        {/* Zoom Controls */}
        <div className="absolute top-3 right-3 flex flex-col bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[6px] overflow-hidden shadow-sm">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
            aria-label="Zoom in map preview"
            className="p-2 text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F4F2EC] dark:hover:bg-[#1B293B] border-b border-[#0B1524]/8 dark:border-slate-200/9 transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.95, Number((z - 0.15).toFixed(2))))}
            aria-label="Zoom out map preview"
            className="p-2 text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F4F2EC] dark:hover:bg-[#1B293B] transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Quiet Corner Label */}
        <div className="absolute bottom-2.5 left-3 text-[11px] text-[#475569] dark:text-[#9DA9B9] bg-[#F8F8F6]/95 dark:bg-[#0C1219]/95 px-2 py-0.5 rounded border border-[#0B1524]/8 dark:border-slate-200/9">
          Demo Cadastral Preview · Click any parcel
        </div>
      </div>

      {/* Selected Parcel Inspector Strip */}
      <div className="p-4 sm:p-5 border-t border-[#0B1524]/8 dark:border-slate-200/9 bg-white dark:bg-[#111A26]">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#5F6875] dark:text-[#8F9CAE]">
              <span className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5] font-medium">{selected.parcelCode}</span>
              <span aria-hidden="true">·</span>
              <span>Khasra {selected.khasraNo}</span>
              <span aria-hidden="true">·</span>
              <span>{selected.village}</span>
            </div>
            <p className="font-display text-[15px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 truncate">
              {selected.ownerName}
            </p>
          </div>
          <span
            className="text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 mt-0.5"
            style={{ color: palette.text }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: palette.stroke }} />
            {selected.acquisitionStatus}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-4 pt-3.5 border-t border-[#0B1524]/6 dark:border-slate-200/8">
          <div>
            <p className="text-[11.5px] text-[#5F6875] dark:text-[#8F9CAE]">Parcel Area</p>
            <p className="font-mono-num text-[13.5px] font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
              {formatHectares(selected.areaHectares)}
            </p>
          </div>
          <div>
            <p className="text-[11.5px] text-[#5F6875] dark:text-[#8F9CAE]">Classification</p>
            <p className="text-[13.5px] font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">{selected.classification}</p>
          </div>
          <div>
            <p className="text-[11.5px] text-[#5F6875] dark:text-[#8F9CAE]">Demo Award</p>
            <p className="font-mono-num text-[13.5px] font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
              {selected.assessedAmountLakhs > 0 ? formatINRFromLakhs(selected.assessedAmountLakhs) : 'Pending'}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 mt-4 pt-3 border-t border-[#0B1524]/6 dark:border-slate-200/8">
          <span className="text-[11.5px] text-[#5F6875] dark:text-[#8F9CAE]">
            Workflow stage {selected.workflowStep} of 8 · {selected.district}, UP
          </span>
          <Link
            to="/app/map"
            className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE] hover:text-[#0B5448] dark:hover:text-[#7DD3C4] transition-colors whitespace-nowrap shrink-0"
          >
            Open full GIS map
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};
