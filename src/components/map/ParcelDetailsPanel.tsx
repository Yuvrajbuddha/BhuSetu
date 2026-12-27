import React from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  FileText,
  LocateFixed,
  MapPin,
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
import { getParcelGisMeta, haToAcres } from '../../utils/gis';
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
  linkedDocs: DocumentItem[];
  role: UserRole;
  copiedCoords: boolean;
  onClose: () => void;
  onZoomTo: () => void;
  onCopyCoords: () => void;
  onRaiseGrievance: () => void;
  onUpdateStatus: (status: AcquisitionStatus) => void;
  projectTitle?: string;
}

export const ParcelDetailsPanel: React.FC<ParcelDetailsPanelProps> = ({
  parcel,
  linkedDocs,
  role,
  copiedCoords,
  onClose,
  onZoomTo,
  onCopyCoords,
  onRaiseGrievance,
  onUpdateStatus,
  projectTitle,
}) => {
  const category = getParcelGisMeta(parcel.acquisitionStatus);
  const compColor = COMPENSATION_COLOR[parcel.compensationStatus].dot;
  const verColor = VERIFICATION_COLOR[parcel.verificationStatus].dot;
  const disbursedPct =
    parcel.assessedAmountLakhs > 0
      ? Math.min(100, Math.round((parcel.disbursedAmountLakhs / parcel.assessedAmountLakhs) * 100))
      : 0;

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#0B1524]/8 bg-[#FAFAF8] shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono-num text-[12px] font-semibold text-[#0B1524]">
                {parcel.parcelCode}
              </span>
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-[4px] border"
                style={{
                  color: category.text,
                  backgroundColor: category.bgSoft,
                  borderColor: category.borderSoft,
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-[1px]"
                  style={{ backgroundColor: category.fill }}
                />
                {category.shortLabel}
              </span>
            </div>
            <h2 className="font-display text-[17.5px] font-bold text-[#0B1524] mt-1.5 leading-snug truncate">
              {parcel.ownerName}
            </h2>
            <p className="text-[12px] text-[#5F6B7A] mt-0.5 truncate">
              {parcel.village}, {parcel.tehsil} · {parcel.district}, {parcel.state}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close parcel details"
            className="p-1.5 rounded-md text-[#5F6B7A] hover:text-[#0B1524] hover:bg-[#ECECE8] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Actions Strip */}
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[#0B1524]/6">
          <button
            type="button"
            onClick={onZoomTo}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium bg-white border border-[#0B1524]/12 rounded-md text-[#0B1524] hover:bg-[#F1F1EE] transition-colors whitespace-nowrap"
          >
            <LocateFixed className="w-3.5 h-3.5 text-[#0F6B5C]" />
            Center Map
          </button>
          <button
            type="button"
            onClick={onCopyCoords}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium bg-white border border-[#0B1524]/12 rounded-md text-[#0B1524] hover:bg-[#F1F1EE] transition-colors whitespace-nowrap"
          >
            {copiedCoords ? (
              <Check className="w-3.5 h-3.5 text-[#0F6B5C]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#5F6B7A]" />
            )}
            {copiedCoords ? 'Copied' : 'Copy Coords'}
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {/* Sample Data Notice */}
        <div className="px-3 py-2 bg-[#FAFAF8] border border-[#0B1524]/8 rounded-md text-[11px] text-[#5F6B7A] leading-snug">
          Sample geographic record for demonstration only. Boundaries and values are not official
          government land records.
        </div>

        {/* Cadastral Identification */}
        <section className="space-y-2.5">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
            Parcel &amp; Revenue Identifiers
          </h3>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-[12.5px] bg-[#FAFAF8] border border-[#0B1524]/8 rounded-md p-3.5">
            <div>
              <p className="text-[11px] text-[#5F6B7A]">Parcel ID</p>
              <p className="font-mono-num font-semibold text-[#0B1524] mt-0.5">
                {parcel.parcelCode}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#5F6B7A]">Survey No.</p>
              <p className="font-mono-num font-medium text-[#0B1524] mt-0.5">{parcel.surveyNo}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#5F6B7A]">Khasra Number</p>
              <p className="font-mono-num font-semibold text-[#0B1524] mt-0.5">
                {parcel.khasraNo}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#5F6B7A]">Khata Number</p>
              <p className="font-mono-num font-semibold text-[#0B1524] mt-0.5">{parcel.khataNo}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#5F6B7A]">Total Area</p>
              <p className="font-mono-num font-semibold text-[#0B1524] mt-0.5">
                {formatHectares(parcel.areaHectares)}
              </p>
              <p className="font-mono-num text-[10.5px] text-[#64748B]">
                {haToSqm(parcel.areaHectares)} m² · {haToAcres(parcel.areaHectares)} ac
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#5F6B7A]">Land Classification</p>
              <p className="font-medium text-[#0B1524] mt-0.5">{parcel.classification}</p>
            </div>
          </div>
        </section>

        {/* Administrative Location */}
        <section className="space-y-2.5">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
            Location Hierarchy
          </h3>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[12.5px] border-t border-[#0B1524]/8 pt-3">
            <div>
              <p className="text-[11px] text-[#5F6B7A]">Village</p>
              <p className="font-medium text-[#0B1524] mt-0.5">{parcel.village}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#5F6B7A]">Tehsil</p>
              <p className="font-medium text-[#0B1524] mt-0.5">{parcel.tehsil}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#5F6B7A]">District</p>
              <p className="font-medium text-[#0B1524] mt-0.5">{parcel.district}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#5F6B7A]">State</p>
              <p className="font-medium text-[#0B1524] mt-0.5">{parcel.state}</p>
            </div>
            <div className="col-span-2 flex items-center justify-between pt-1 text-[11.5px] text-[#5F6B7A]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 text-[#0F6B5C]" />
                Centroid
              </span>
              <span className="font-mono-num text-[#0B1524]">
                {parcel.center[0].toFixed(5)}°N, {parcel.center[1].toFixed(5)}°E
              </span>
            </div>
          </div>
        </section>

        {/* Ownership Information */}
        <section className="space-y-2.5">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
            Ownership Information
          </h3>
          <div className="border border-[#0B1524]/8 rounded-md p-3.5 space-y-2.5 text-[12.5px]">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] text-[#5F6B7A]">Primary Landowner</p>
                <p className="font-semibold text-[#0B1524] mt-0.5">{parcel.ownerName}</p>
              </div>
              <StatusText label={parcel.verificationStatus} color={verColor} />
            </div>
            {parcel.coOwners.length > 0 && (
              <div className="pt-2 border-t border-[#0B1524]/6 flex items-start gap-2">
                <Users className="w-3.5 h-3.5 text-[#64748B] mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] text-[#5F6B7A]">Co-Owners</p>
                  <p className="text-[#334155] mt-0.5">{parcel.coOwners.join(', ')}</p>
                </div>
              </div>
            )}
            <div className="pt-2 border-t border-[#0B1524]/6 flex items-center justify-between text-[12px]">
              <span className="text-[#5F6B7A]">Contact (Masked)</span>
              <span className="font-mono-num text-[#0B1524]">{parcel.ownerPhoneMasked}</span>
            </div>
          </div>
        </section>

        {/* Acquisition Status & Progress */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              Acquisition Status
            </h3>
            <span className="font-mono-num text-[11px] font-medium text-[#5F6B7A]">
              Step {parcel.workflowStep} / 8
            </span>
          </div>
          <div className="border border-[#0B1524]/8 rounded-md p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <StatusText
                label={parcel.acquisitionStatus}
                color={STATUS_COLORS[parcel.acquisitionStatus].stroke}
              />
              <span className="font-mono-num text-[11px] text-[#64748B]">
                Updated {parcel.lastUpdated}
              </span>
            </div>
            <div className="grid grid-cols-8 gap-1" aria-label={`Workflow progress ${parcel.workflowStep} of 8`}>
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
              <p className="text-[11.5px] text-[#5F6B7A] pt-0.5">
                Project: <span className="text-[#0B1524] font-medium">{projectTitle}</span>
              </p>
            )}
          </div>
        </section>

        {/* Compensation Status */}
        <section className="space-y-2.5">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
            Compensation Status (Demo)
          </h3>
          <div className="bg-[#FAFAF8] border border-[#0B1524]/8 rounded-md p-3.5 space-y-2.5 text-[12.5px]">
            <div className="flex items-center justify-between">
              <span className="text-[#5F6B7A]">Payment Stage</span>
              <StatusText label={parcel.compensationStatus} color={compColor} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#475569]">Assessed Award</span>
              <span className="font-mono-num font-semibold text-[#0B1524]">
                {parcel.assessedAmountLakhs > 0
                  ? formatINRFromLakhs(parcel.assessedAmountLakhs)
                  : 'Pending Assessment'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#475569]">Disbursed</span>
              <span className="font-mono-num font-semibold text-[#0F6B5C]">
                {formatINRFromLakhs(parcel.disbursedAmountLakhs)}
              </span>
            </div>
            {parcel.assessedAmountLakhs > 0 && (
              <div className="pt-1 space-y-1">
                <div className="h-1.5 bg-[#E6E6E1] rounded-[2px] overflow-hidden">
                  <div
                    className="h-full bg-[#0F6B5C] transition-all duration-300"
                    style={{ width: `${disbursedPct}%` }}
                  />
                </div>
                <p className="text-right font-mono-num text-[10.5px] text-[#5F6B7A]">
                  {disbursedPct}% disbursed
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Remarks */}
        <section className="space-y-1">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
            Field Remarks
          </h3>
          <p className="text-[12.5px] leading-relaxed text-[#475569]">{parcel.remarks}</p>
        </section>

        {/* Officer Stage Update */}
        {(role === 'admin' || role === 'state_admin' || role === 'officer') && (
          <section className="pt-3 border-t border-[#0B1524]/8">
            <label
              htmlFor="gis-status-select"
              className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B] mb-1.5"
            >
              Update Acquisition Stage
            </label>
            <select
              id="gis-status-select"
              value={parcel.acquisitionStatus}
              onChange={(e) => onUpdateStatus(e.target.value as AcquisitionStatus)}
              className="w-full px-3 py-2 text-[12.5px] bg-white border border-[#0B1524]/14 rounded-md text-[#0B1524] focus:border-[#0F6B5C]"
            >
              {ALL_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </section>
        )}

        {/* Linked Documents */}
        {linkedDocs.length > 0 && (
          <section className="pt-3 border-t border-[#0B1524]/8 space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              Linked Documents ({linkedDocs.length})
            </h3>
            <ul className="space-y-2">
              {linkedDocs.map((doc) => (
                <li
                  key={doc.id}
                  className="flex items-start gap-2.5 p-2.5 rounded-md border border-[#0B1524]/8 bg-[#FAFAF8] text-[12px]"
                >
                  <FileText className="w-3.5 h-3.5 text-[#0F6B5C] mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[#0B1524] truncate">{doc.title}</p>
                    <p className="text-[11px] text-[#5F6B7A]">
                      {doc.category} · {doc.status}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Footer CTA */}
      <div className="px-5 py-3 border-t border-[#0B1524]/8 bg-[#FAFAF8] shrink-0">
        <button
          type="button"
          onClick={onRaiseGrievance}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[12.5px] font-semibold bg-[#0B1524] text-[#FAF9F6] rounded-md hover:bg-[#152338] transition-colors"
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          Raise Grievance for This Parcel
        </button>
      </div>
    </div>
  );
};
