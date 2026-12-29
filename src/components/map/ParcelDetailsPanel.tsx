import React from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileText,
  LocateFixed,
  MapPin,
  PanelRightClose,
  Plus,
  Users,
  X,
} from 'lucide-react';
import {
  AcquisitionStatus,
  DocumentItem,
  LandParcel,
  UserRole,
} from '../../types/bhusetu';
import {
  COMPENSATION_COLOR,
  STATUS_COLORS,
  VERIFICATION_COLOR,
  formatHectares,
  formatINRFromLakhs,
  haToSqm,
} from '../../utils/format';
import { NearbyParcelEntry, getParcelGisMeta, haToAcres } from '../../utils/gis';
import { StatusText } from '../shared/Primitives';

const ALL_STAGES: AcquisitionStatus[] = [
  'Identified',
  'Under Verification',
  'Notified',
  'Under Assessment',
  'Compensation Approved',
  'Disbursed',
  'Acquired',
  'Disputed',
];

interface ParcelDetailsPanelProps {
  parcel: LandParcel;
  selectedParcels: LandParcel[];
  nearbyParcels: NearbyParcelEntry[];
  linkedDocs: DocumentItem[];
  role: UserRole;
  copiedCoords: boolean;
  onClose: () => void;
  onCollapse?: () => void;
  onZoomTo: () => void;
  onCopyCoords: () => void;
  onRaiseGrievance: () => void;
  onUpdateStatus: (status: AcquisitionStatus) => void;
  onSelectParcel: (parcel: LandParcel) => void;
  onToggleMultiParcel: (parcel: LandParcel) => void;
  onRemoveFromSelection: (parcelId: string) => void;
  onClearSelection: () => void;
  onExportSelected: (parcels: LandParcel[]) => void;
  onZoomToSelection: () => void;
  projectTitle?: string;
}

export const ParcelDetailsPanel: React.FC<ParcelDetailsPanelProps> = ({
  parcel,
  selectedParcels,
  nearbyParcels,
  linkedDocs,
  role,
  copiedCoords,
  onClose,
  onCollapse,
  onZoomTo,
  onCopyCoords,
  onRaiseGrievance,
  onUpdateStatus,
  onSelectParcel,
  onToggleMultiParcel,
  onRemoveFromSelection,
  onClearSelection,
  onExportSelected,
  onZoomToSelection,
  projectTitle,
}) => {
  const isMulti = selectedParcels.length > 1;
  const selectedIdSet = new Set(selectedParcels.map((p) => p.id));

  // Multi-selection aggregate summary
  if (isMulti) {
    const totalHa = selectedParcels.reduce((sum, p) => sum + p.areaHectares, 0);
    const totalAssessed = selectedParcels.reduce((sum, p) => sum + p.assessedAmountLakhs, 0);
    const totalDisbursed = selectedParcels.reduce((sum, p) => sum + p.disbursedAmountLakhs, 0);
    const disbursedPct =
      totalAssessed > 0 ? Math.min(100, Math.round((totalDisbursed / totalAssessed) * 100)) : 0;

    const statusBreakdown = new Map<string, { label: string; count: number; color: string }>();
    selectedParcels.forEach((p) => {
      const meta = getParcelGisMeta(p.acquisitionStatus);
      const curr = statusBreakdown.get(meta.key);
      if (curr) {
        curr.count += 1;
      } else {
        statusBreakdown.set(meta.key, { label: meta.shortLabel, count: 1, color: meta.fill });
      }
    });

    const villages = Array.from(new Set(selectedParcels.map((p) => p.village)));
    const districts = Array.from(new Set(selectedParcels.map((p) => p.district)));

    return (
      <div className="flex flex-col h-full bg-white dark:bg-[#111A26]">
        {/* Multi-select header */}
        <div className="px-4 py-3.5 border-b border-[#0B1524]/8 dark:border-slate-200/9 bg-[#FBFBFA] dark:bg-[#141F2E] shrink-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE]">
                Multi-parcel selection
              </p>
              <h2 className="font-display text-[17px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] leading-snug mt-0.5 tabular-nums">
                {selectedParcels.length} parcels selected
              </h2>
              <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB] truncate mt-0.5">
                {districts.join(', ')} · {villages.slice(0, 3).join(', ')}
                {villages.length > 3 ? ` +${villages.length - 3}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              {onCollapse && (
                <button
                  type="button"
                  onClick={onCollapse}
                  aria-label="Collapse panel"
                  title="Collapse panel"
                  className="p-1.5 rounded-[4px] text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] hover:bg-[#ECECE8] dark:hover:bg-[#223349] transition-colors"
                >
                  <PanelRightClose className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="p-1.5 rounded-[4px] text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] hover:bg-[#ECECE8] dark:hover:bg-[#223349] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 mt-3">
            <button
              type="button"
              onClick={onZoomToSelection}
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 px-2.5 text-[11.5px] font-medium bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F3F3F0] dark:hover:bg-[#1B293B] transition-colors whitespace-nowrap"
            >
              <LocateFixed className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE]" />
              Fit bounds
            </button>
            <button
              type="button"
              onClick={() => onExportSelected(selectedParcels)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 px-2.5 text-[11.5px] font-medium bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F3F3F0] dark:hover:bg-[#1B293B] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE]" />
              Export GeoJSON
            </button>
          </div>
        </div>

        {/* Multi-select scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-[12px]">
            <div>
              <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB]">Combined area</p>
              <p className="font-mono-num text-[15px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                {totalHa.toFixed(2)} ha
              </p>
              <p className="font-mono-num text-[10.5px] text-[#7A8594] dark:text-[#7D8A9E]">
                {haToAcres(totalHa)} acres
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB]">Total assessed</p>
              <p className="font-mono-num text-[15px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                {formatINRFromLakhs(totalAssessed)}
              </p>
              <p className="font-mono-num text-[10.5px] text-[#0F6B5C] dark:text-[#4CC4AE]">
                {disbursedPct}% disbursed
              </p>
            </div>
          </div>

          {/* Status summary */}
          <section className="pt-4 border-t border-[#0B1524]/8 dark:border-slate-200/9 space-y-2">
            <h3 className="text-[11px] font-semibold text-[#64748B] dark:text-[#8C99AB]">Status breakdown</h3>
            <ul className="space-y-1.5 text-[12px]">
              {Array.from(statusBreakdown.values()).map((entry) => (
                <li key={entry.label} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[#334155] dark:text-[#C5D0DD]">
                    <span
                      className="w-2 h-2 rounded-[1px] shrink-0"
                      style={{ backgroundColor: entry.color }}
                    />
                    {entry.label}
                  </span>
                  <span className="font-mono-num font-medium text-[#0B1524] dark:text-[#EDF1F5]">{entry.count}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* List of selected parcels */}
          <section className="pt-4 border-t border-[#0B1524]/8 dark:border-slate-200/9 space-y-1.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold text-[#64748B] dark:text-[#8C99AB]">Selected parcels</h3>
              <button
                type="button"
                onClick={onClearSelection}
                className="text-[11px] font-medium text-[#64748B] dark:text-[#8C99AB] hover:text-[#B91C1C] dark:hover:text-[#F87171] transition-colors"
              >
                Clear all
              </button>
            </div>
            <ul className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8 -mx-1">
              {selectedParcels.map((p) => {
                const meta = getParcelGisMeta(p.acquisitionStatus);
                return (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-2 py-2 px-1 hover:bg-[#FBFBFA] dark:hover:bg-[#162231] rounded-[4px] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectParcel(p)}
                      className="min-w-0 flex-1 text-left group"
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-[1px] shrink-0"
                          style={{ backgroundColor: meta.fill }}
                        />
                        <span className="font-mono-num text-[11.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] group-hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA]">
                          {p.parcelCode}
                        </span>
                        <span className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E] font-mono-num">
                          · {p.khasraNo}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-[#526071] dark:text-[#97A3B4] truncate mt-0.5">
                        {p.ownerName} · {p.village} ·{' '}
                        <span className="font-mono-num">{formatHectares(p.areaHectares)}</span>
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveFromSelection(p.id)}
                      aria-label={`Remove ${p.parcelCode}`}
                      title="Remove from selection"
                      className="p-1 text-[#94A3B8] hover:text-[#B91C1C] dark:hover:text-[#F87171] rounded-[3px] transition-colors shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <div className="px-4 py-3 border-t border-[#0B1524]/8 dark:border-slate-200/9 bg-[#FBFBFA] dark:bg-[#141F2E] shrink-0 text-[11px] text-[#64748B] dark:text-[#8C99AB]">
          Hold <kbd className="font-mono-num px-1 py-0.5 bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[3px] text-[10px] text-[#0B1524] dark:text-[#EDF1F5]">Shift</kbd> or enable Multi-select to add or remove parcels on the map.
        </div>
      </div>
    );
  }

  // Single-parcel inspector
  const category = getParcelGisMeta(parcel.acquisitionStatus);
  const compColor = COMPENSATION_COLOR[parcel.compensationStatus].dot;
  const verColor = VERIFICATION_COLOR[parcel.verificationStatus].dot;
  const disbursedPct =
    parcel.assessedAmountLakhs > 0
      ? Math.min(100, Math.round((parcel.disbursedAmountLakhs / parcel.assessedAmountLakhs) * 100))
      : 0;
  const pendingLakhs = Math.max(0, parcel.assessedAmountLakhs - parcel.disbursedAmountLakhs);

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#111A26]">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-[#0B1524]/8 dark:border-slate-200/9 bg-[#FBFBFA] dark:bg-[#141F2E] shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11.5px]">
              <span className="font-mono-num font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                {parcel.parcelCode}
              </span>
              <span aria-hidden="true" className="text-[#CBD5E1]">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: category.text }}>
                <span
                  className="w-2 h-2 rounded-[1px] shrink-0"
                  style={{ backgroundColor: category.fill }}
                />
                {category.shortLabel}
              </span>
            </div>
            <h2 className="font-display text-[17px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 leading-snug truncate">
              {parcel.ownerName}
            </h2>
            <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB] mt-0.5 truncate">
              {parcel.village}, {parcel.tehsil} · {parcel.district}
            </p>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            {onCollapse && (
              <button
                type="button"
                onClick={onCollapse}
                aria-label="Collapse parcel panel"
                title="Collapse panel"
                className="p-1.5 rounded-[4px] text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] hover:bg-[#ECECE8] dark:hover:bg-[#223349] transition-colors"
              >
                <PanelRightClose className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close parcel details"
              title="Deselect parcel"
              className="p-1.5 rounded-[4px] text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] hover:bg-[#ECECE8] dark:hover:bg-[#223349] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Compact Quick Actions */}
        <div className="flex items-center gap-1.5 mt-3">
          <button
            type="button"
            onClick={onZoomTo}
            className="flex-1 inline-flex items-center justify-center gap-1.5 h-7 px-2 text-[11.5px] font-medium bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F3F3F0] dark:hover:bg-[#1B293B] transition-colors whitespace-nowrap"
          >
            <LocateFixed className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE]" />
            Center
          </button>
          <button
            type="button"
            onClick={onCopyCoords}
            className="flex-1 inline-flex items-center justify-center gap-1.5 h-7 px-2 text-[11.5px] font-medium bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F3F3F0] dark:hover:bg-[#1B293B] transition-colors whitespace-nowrap"
          >
            {copiedCoords ? (
              <Check className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#64748B] dark:text-[#8C99AB]" />
            )}
            {copiedCoords ? 'Copied' : 'Coords'}
          </button>
          <button
            type="button"
            onClick={() => onExportSelected([parcel])}
            title="Export parcel GeoJSON"
            aria-label="Export parcel GeoJSON"
            className="inline-flex items-center justify-center h-7 w-8 bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#526071] dark:text-[#97A3B4] hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] hover:bg-[#F3F3F0] dark:hover:bg-[#1B293B] transition-colors shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Body (Hairline-separated, flat single-elevation) */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {/* Cadastral Identification */}
        <section className="space-y-2.5">
          <h3 className="text-[11px] font-semibold text-[#64748B] dark:text-[#8C99AB]">
            Parcel &amp; Revenue Record
          </h3>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[12px]">
            <div>
              <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">Khasra No.</p>
              <p className="font-mono-num font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                {parcel.khasraNo}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">Khata No.</p>
              <p className="font-mono-num font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                {parcel.khataNo}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">Survey No.</p>
              <p className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">{parcel.surveyNo}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">Land Class</p>
              <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">{parcel.classification}</p>
            </div>
            <div className="col-span-2 flex items-baseline justify-between gap-2 pt-2 border-t border-[#0B1524]/6 dark:border-slate-200/8">
              <span className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">Total Area</span>
              <div className="text-right">
                <span className="font-mono-num font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                  {formatHectares(parcel.areaHectares)}
                </span>
                <span className="font-mono-num text-[11px] text-[#7A8594] dark:text-[#7D8A9E] ml-2">
                  {haToSqm(parcel.areaHectares)} m² · {haToAcres(parcel.areaHectares)} ac
                </span>
              </div>
            </div>
            <div className="col-span-2 flex items-center justify-between gap-2 text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 text-[#0F6B5C] dark:text-[#4CC4AE]" />
                Centroid
              </span>
              <span className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5]">
                {parcel.center[0].toFixed(5)}°N, {parcel.center[1].toFixed(5)}°E
              </span>
            </div>
          </div>
        </section>

        {/* Ownership */}
        <section className="pt-4 border-t border-[#0B1524]/8 dark:border-slate-200/9 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-semibold text-[#64748B] dark:text-[#8C99AB]">Ownership</h3>
            <StatusText label={parcel.verificationStatus} color={verColor} />
          </div>
          <p className="text-[13px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">{parcel.ownerName}</p>
          {parcel.coOwners.length > 0 && (
            <div className="flex items-start gap-1.5 text-[11.5px] text-[#526071] dark:text-[#97A3B4]">
              <Users className="w-3.5 h-3.5 text-[#7A8594] dark:text-[#7D8A9E] mt-0.5 shrink-0" />
              <span>Co-owners: {parcel.coOwners.join(', ')}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-[11.5px] pt-1">
            <span className="text-[#7A8594] dark:text-[#7D8A9E]">Masked contact</span>
            <span className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5]">{parcel.ownerPhoneMasked}</span>
          </div>
        </section>

        {/* Acquisition & Progress */}
        <section className="pt-4 border-t border-[#0B1524]/8 dark:border-slate-200/9 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-semibold text-[#64748B] dark:text-[#8C99AB]">Acquisition Progress</h3>
            <span className="font-mono-num text-[11px] text-[#64748B] dark:text-[#8C99AB]">
              Step {parcel.workflowStep}/8
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <StatusText
              label={parcel.acquisitionStatus}
              color={STATUS_COLORS[parcel.acquisitionStatus].stroke}
            />
            <span className="font-mono-num text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">
              {parcel.lastUpdated}
            </span>
          </div>
          <div
            className="grid grid-cols-8 gap-1"
            aria-label={`Acquisition workflow step ${parcel.workflowStep} of 8`}
          >
            {Array.from({ length: 8 }).map((_, idx) => (
              <span
                key={idx}
                className="h-1.5 rounded-[1px]"
                style={{
                  backgroundColor:
                    idx < parcel.workflowStep ? category.fill : 'rgba(11, 21, 36, 0.08)',
                }}
              />
            ))}
          </div>
          {projectTitle && (
            <p className="text-[11.5px] text-[#526071] dark:text-[#97A3B4] leading-snug">
              Project: <span className="font-medium text-[#0B1524] dark:text-[#EDF1F5]">{projectTitle}</span>
            </p>
          )}
          {(role === 'admin' || role === 'state_admin' || role === 'officer') && (
            <div className="pt-1">
              <label htmlFor="gis-status-select" className="block text-[11px] text-[#7A8594] dark:text-[#7D8A9E] mb-1">
                Update stage
              </label>
              <select
                id="gis-status-select"
                value={parcel.acquisitionStatus}
                onChange={(e) => onUpdateStatus(e.target.value as AcquisitionStatus)}
                className="w-full h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
              >
                {ALL_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          )}
        </section>

        {/* Compensation */}
        <section className="pt-4 border-t border-[#0B1524]/8 dark:border-slate-200/9 space-y-2 text-[12px]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-semibold text-[#64748B] dark:text-[#8C99AB]">Compensation (Demo)</h3>
            <StatusText label={parcel.compensationStatus} color={compColor} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#526071] dark:text-[#97A3B4]">Assessed award</span>
            <span className="font-mono-num font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
              {parcel.assessedAmountLakhs > 0
                ? formatINRFromLakhs(parcel.assessedAmountLakhs)
                : 'Pending'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#526071] dark:text-[#97A3B4]">Disbursed</span>
            <span className="font-mono-num font-semibold text-[#0F6B5C] dark:text-[#4CC4AE]">
              {formatINRFromLakhs(parcel.disbursedAmountLakhs)}
            </span>
          </div>
          {pendingLakhs > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-[#526071] dark:text-[#97A3B4]">Remaining</span>
              <span className="font-mono-num text-[#B45309] dark:text-[#FBBF24]">
                {formatINRFromLakhs(pendingLakhs)}
              </span>
            </div>
          )}
          {parcel.assessedAmountLakhs > 0 && (
            <div className="pt-1 space-y-1">
              <div className="h-1 bg-[#ECECE8] dark:bg-[#1E2E42] rounded-[1px] overflow-hidden">
                <div
                  className="h-full bg-[#0F6B5C] transition-all duration-300"
                  style={{ width: `${disbursedPct}%` }}
                />
              </div>
              <p className="text-right font-mono-num text-[10.5px] text-[#7A8594] dark:text-[#7D8A9E]">
                {disbursedPct}% disbursed
              </p>
            </div>
          )}
        </section>

        {/* Nearby Parcels */}
        {nearbyParcels.length > 0 && (
          <section className="pt-4 border-t border-[#0B1524]/8 dark:border-slate-200/9 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold text-[#64748B] dark:text-[#8C99AB]">Nearby Parcels</h3>
              <span className="text-[10.5px] font-mono-num text-[#7A8594] dark:text-[#7D8A9E]">
                Centroid distance
              </span>
            </div>
            <ul className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8 -mx-1">
              {nearbyParcels.map(({ parcel: np, distanceLabel }) => {
                const npMeta = getParcelGisMeta(np.acquisitionStatus);
                const alreadySelected = selectedIdSet.has(np.id);
                return (
                  <li
                    key={np.id}
                    className="flex items-center justify-between gap-2 py-2 px-1 hover:bg-[#FBFBFA] dark:hover:bg-[#162231] rounded-[4px] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectParcel(np)}
                      className="min-w-0 flex-1 text-left group"
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-[1px] shrink-0"
                          style={{ backgroundColor: npMeta.fill }}
                        />
                        <span className="font-mono-num text-[11.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] group-hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] truncate">
                          Khasra {np.khasraNo}
                        </span>
                        <span className="font-mono-num text-[10.5px] text-[#7A8594] dark:text-[#7D8A9E] shrink-0">
                          · {distanceLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] truncate mt-0.5">
                        {np.ownerName} · {np.village}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleMultiParcel(np)}
                      title={alreadySelected ? 'Remove from selection' : 'Add to selection'}
                      aria-label={alreadySelected ? `Remove ${np.parcelCode}` : `Add ${np.parcelCode} to selection`}
                      className={`h-6 w-6 rounded-[4px] inline-flex items-center justify-center shrink-0 transition-colors ${
                        alreadySelected
                          ? 'bg-[#0F6B5C] text-white'
                          : 'border border-[#0B1524]/12 dark:border-slate-200/14 text-[#64748B] dark:text-[#8C99AB] hover:border-[#0F6B5C] dark:hover:border-[#2EA68F] hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA]'
                      }`}
                    >
                      {alreadySelected ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Plus className="w-3 h-3" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Field Remarks */}
        <section className="pt-4 border-t border-[#0B1524]/8 dark:border-slate-200/9 space-y-1">
          <h3 className="text-[11px] font-semibold text-[#64748B] dark:text-[#8C99AB]">Field Remarks</h3>
          <p className="text-[12px] leading-relaxed text-[#526071] dark:text-[#97A3B4]">{parcel.remarks}</p>
        </section>

        {/* Linked Documents */}
        {linkedDocs.length > 0 && (
          <section className="pt-4 border-t border-[#0B1524]/8 dark:border-slate-200/9 space-y-2">
            <h3 className="text-[11px] font-semibold text-[#64748B] dark:text-[#8C99AB]">
              Documents ({linkedDocs.length})
            </h3>
            <ul className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8">
              {linkedDocs.map((doc) => (
                <li key={doc.id} className="flex items-start gap-2 py-2 text-[12px]">
                  <FileText className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE] mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] truncate">{doc.title}</p>
                    <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">
                      {doc.category} · {doc.status}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Footer Action */}
      <div className="px-4 py-3 border-t border-[#0B1524]/8 dark:border-slate-200/9 bg-[#FBFBFA] dark:bg-[#141F2E] shrink-0">
        <button
          type="button"
          onClick={onRaiseGrievance}
          className="w-full inline-flex items-center justify-center gap-1.5 h-8 px-3 text-[12px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#162336] transition-colors"
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          Raise Grievance
        </button>
      </div>
    </div>
  );
};
