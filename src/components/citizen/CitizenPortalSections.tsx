import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileText,
  IndianRupee,
  MapPin,
  Paperclip,
  Search,
  Send,
  Upload,
  X,
} from 'lucide-react';
import {
  AcquisitionProject,
  ActivityEvent,
  CompensationRecord,
  DocumentCategory,
  DocumentItem,
  GrievanceAttachment,
  GrievanceItem,
  GrievanceStatus,
  LandParcel,
  NotificationItem,
} from '../../types/bhusetu';
import {
  GRIEVANCE_COLOR,
  STATUS_COLORS,
  VERIFICATION_COLOR,
  formatHectares,
  formatINRFromLakhs,
  haToSqm,
} from '../../utils/format';
import {
  PAYMENT_STAGE_META,
  downloadDemoReceipt,
  getApprovedAmountLakhs,
  getNormalizedPaymentStage,
  getNormalizedTransactions,
  getOutstandingLakhs,
  getPaymentDateDisplay,
} from '../../utils/compensation';
import {
  ACQ_STATUS_LABEL,
  APPLICATION_STEPS,
  CITIZEN_COPY,
  CitizenLang,
  CitizenTab,
  DOC_CATEGORY_LABEL,
  DOC_STATUS_LABEL,
  GRIEVANCE_CATEGORY_LABEL,
  GRIEVANCE_STATUS_LABEL,
  PAYMENT_STAGE_LABEL,
  VERIF_STATUS_LABEL,
} from '../../i18n/citizenCopy';
import { EmptyState, Modal, StatusText } from '../shared/Primitives';

const formatFileSize = (bytes: number): string => {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

const GRIEVANCE_ORDER: GrievanceStatus[] = [
  'Open',
  'In Review',
  'Hearing Scheduled',
  'Resolved',
];

const DOC_CATEGORIES: DocumentCategory[] = [
  'Khatauni Extract',
  'Bank Mandate',
  'Consent Form',
  'Survey Map',
  'Section 11 Notice',
  'Section 19 Notice',
  'Award Order',
];

const GRIEVANCE_CATEGORIES: GrievanceItem['category'][] = [
  'Valuation Dispute',
  'Boundary Mismatch',
  'Ownership Claim',
  'Payment Delay',
  'Documentation',
];

/* -------------------------------------------------------------------------- */
/* 1. MY LAND RECORDS (with Khasra & Khata Search)                            */
/* -------------------------------------------------------------------------- */
export const LandRecordsSection: React.FC<{
  lang: CitizenLang;
  myParcels: LandParcel[];
  allParcels: LandParcel[];
}> = ({ lang, myParcels, allParcels }) => {
  const t = CITIZEN_COPY[lang];
  const [scope, setScope] = useState<'mine' | 'all'>('mine');
  const [query, setQuery] = useState('');
  const [selectedParcel, setSelectedParcel] = useState<LandParcel | null>(null);

  const source = scope === 'mine' ? myParcels : allParcels;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (p) =>
        p.khasraNo.toLowerCase().includes(q) ||
        p.khataNo.toLowerCase().includes(q) ||
        p.parcelCode.toLowerCase().includes(q) ||
        p.village.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q)
    );
  }, [source, query]);

  const sampleQueries = scope === 'mine' ? ['104/2', 'KH-00412', '117/2'] : ['104/2', '406/1', 'KH-02014'];

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#0B1524]/10 rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[20px] font-bold text-[#0B1524]">
              {t.tabs.records}
            </h2>
            <p className="text-[14px] text-[#5A6577] mt-0.5">{t.quickSearchLandDesc}</p>
          </div>
          <div className="inline-flex rounded-md border border-[#0B1524]/12 p-0.5 bg-[#F5F5F2] self-start">
            <button
              type="button"
              onClick={() => setScope('mine')}
              className={`px-3 py-2 text-[13px] font-semibold rounded-[4px] transition-colors ${
                scope === 'mine' ? 'bg-white text-[#0B1524] shadow-xs' : 'text-[#5A6577]'
              }`}
            >
              {t.myParcelsOnly}
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-3 py-2 text-[13px] font-semibold rounded-[4px] transition-colors ${
                scope === 'all' ? 'bg-white text-[#0B1524] shadow-xs' : 'text-[#5A6577]'
              }`}
            >
              {t.allDemoParcels}
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4.5 h-4.5 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="w-full min-h-[48px] pl-11 pr-10 text-[15px] bg-[#FAFAF8] border border-[#0B1524]/15 rounded-md text-[#0B1524] placeholder:text-[#7A8594] focus:bg-white focus:border-[#0F6B5C]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t.clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0B1524]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#5A6577]">
          <span>{t.quickExamples}</span>
          {sampleQueries.map((sq) => (
            <button
              key={sq}
              type="button"
              onClick={() => setQuery(sq)}
              className="font-mono-num px-2.5 py-1 rounded-md bg-[#F5F5F2] border border-[#0B1524]/10 text-[#0B1524] hover:border-[#0F6B5C] transition-colors"
            >
              {sq}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={t.noLandFound}
          description={t.noLandFoundDesc}
          action={
            <button
              type="button"
              onClick={() => {
                setScope('all');
                setQuery('');
              }}
              className="px-4 py-2.5 text-[14px] font-semibold bg-[#0B1524] text-white rounded-md"
            >
              {t.allDemoParcels}
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((p) => {
            const acqColor = STATUS_COLORS[p.acquisitionStatus].text;
            const verColor = VERIFICATION_COLOR[p.verificationStatus].dot;
            return (
              <article
                key={p.id}
                className="bg-white border border-[#0B1524]/10 rounded-lg p-5 flex flex-col justify-between gap-4 hover:border-[#0F6B5C]/40 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono-num text-[12.5px] font-medium text-[#5F6B7A]">
                        {t.parcelId}: {p.parcelCode}
                      </p>
                      <h3 className="font-display text-[18px] font-bold text-[#0B1524] mt-0.5">
                        {p.ownerName}
                      </h3>
                      <p className="text-[13.5px] text-[#526071]">
                        {p.village}, {p.tehsil}, {p.district}
                      </p>
                    </div>
                    <StatusText
                      label={ACQ_STATUS_LABEL[p.acquisitionStatus][lang]}
                      color={acqColor}
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#0B1524]/8 text-[13px]">
                    <div>
                      <p className="text-[11.5px] text-[#64748B]">{t.khasraNo}</p>
                      <p className="font-mono-num font-semibold text-[#0B1524] mt-0.5">
                        {p.khasraNo}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11.5px] text-[#64748B]">{t.khataNo}</p>
                      <p className="font-mono-num font-semibold text-[#0B1524] mt-0.5">
                        {p.khataNo}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11.5px] text-[#64748B]">{t.area}</p>
                      <p className="font-mono-num font-semibold text-[#0B1524] mt-0.5">
                        {formatHectares(p.areaHectares)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11.5px] text-[#64748B]">{t.verification}</p>
                      <div className="mt-0.5">
                        <StatusText
                          label={VERIF_STATUS_LABEL[p.verificationStatus][lang]}
                          color={verColor}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedParcel(p)}
                    className="flex-1 min-h-[42px] px-4 py-2 text-[13.5px] font-semibold bg-[#0B1524] text-white rounded-md hover:bg-[#152338] transition-colors"
                  >
                    {t.viewDetails}
                  </button>
                  <Link
                    to={`/app/map?parcel=${encodeURIComponent(p.id)}`}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-[13.5px] font-medium bg-white border border-[#0B1524]/15 text-[#0B1524] rounded-md hover:bg-[#F5F5F2] transition-colors"
                  >
                    <MapPin className="w-4 h-4 text-[#0F6B5C]" />
                    {t.viewOnMap}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Parcel Full Detail Modal */}
      <Modal
        open={selectedParcel !== null}
        onClose={() => setSelectedParcel(null)}
        title={selectedParcel ? `${t.khasraNo} ${selectedParcel.khasraNo}` : ''}
        subtitle={
          selectedParcel
            ? `${selectedParcel.parcelCode} · ${selectedParcel.village}, ${selectedParcel.district}`
            : ''
        }
        maxWidth="max-w-xl"
      >
        {selectedParcel && (
          <div className="space-y-4 text-[14px]">
            <div className="grid grid-cols-2 gap-4 p-4 rounded-md bg-[#FAFAF8] border border-[#0B1524]/8">
              <div>
                <p className="text-[12px] text-[#64748B]">{t.owner}</p>
                <p className="font-semibold text-[#0B1524]">{selectedParcel.ownerName}</p>
              </div>
              <div>
                <p className="text-[12px] text-[#64748B]">{t.coOwners}</p>
                <p className="font-medium text-[#0B1524]">
                  {selectedParcel.coOwners.length > 0 ? selectedParcel.coOwners.join(', ') : '—'}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[#64748B]">{t.khasraNo} / {t.khataNo}</p>
                <p className="font-mono-num font-semibold text-[#0B1524]">
                  {selectedParcel.khasraNo} / {selectedParcel.khataNo}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[#64748B]">{t.area}</p>
                <p className="font-mono-num font-semibold text-[#0B1524]">
                  {formatHectares(selectedParcel.areaHectares)} ({haToSqm(selectedParcel.areaHectares)} m²)
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[#64748B]">{t.village} / {t.tehsil}</p>
                <p className="font-medium text-[#0B1524]">
                  {selectedParcel.village}, {selectedParcel.tehsil}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[#64748B]">{t.landType}</p>
                <p className="font-medium text-[#0B1524]">{selectedParcel.classification}</p>
              </div>
              <div>
                <p className="text-[12px] text-[#64748B]">{t.stage}</p>
                <div className="mt-0.5">
                  <StatusText
                    label={ACQ_STATUS_LABEL[selectedParcel.acquisitionStatus][lang]}
                    color={STATUS_COLORS[selectedParcel.acquisitionStatus].text}
                  />
                </div>
              </div>
              <div>
                <p className="text-[12px] text-[#64748B]">{t.lastUpdated}</p>
                <p className="font-mono-num font-medium text-[#0B1524]">
                  {selectedParcel.lastUpdated}
                </p>
              </div>
            </div>
            <div className="p-3.5 rounded-md border border-[#0B1524]/10 bg-white">
              <p className="text-[12px] font-semibold text-[#5F6B7A]">{t.remarks}</p>
              <p className="text-[#0B1524] mt-1">{selectedParcel.remarks}</p>
            </div>
            <div className="flex justify-end gap-2.5 pt-1">
              <Link
                to={`/app/map?parcel=${encodeURIComponent(selectedParcel.id)}`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-[13.5px] font-semibold bg-[#0F6B5C] text-white rounded-md hover:bg-[#0B5448]"
              >
                <MapPin className="w-4 h-4" />
                {t.viewOnMap}
              </Link>
              <button
                type="button"
                onClick={() => setSelectedParcel(null)}
                className="px-4 py-2.5 text-[13.5px] font-medium bg-[#F5F5F2] text-[#0B1524] rounded-md hover:bg-[#E7E6E1]"
              >
                {t.close}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. MY ACQUISITION APPLICATIONS (Step-by-Step Tracker)                      */
/* -------------------------------------------------------------------------- */
export const ApplicationsSection: React.FC<{
  lang: CitizenLang;
  myParcels: LandParcel[];
  projects: AcquisitionProject[];
}> = ({ lang, myParcels, projects }) => {
  const t = CITIZEN_COPY[lang];
  const [selectedId, setSelectedId] = useState<string>(myParcels[0]?.id || '');
  const activeParcel = myParcels.find((p) => p.id === selectedId) || myParcels[0];
  const projectMap = useMemo(() => new Map(projects.map((pr) => [pr.id, pr])), [projects]);

  if (!activeParcel) {
    return <EmptyState title={t.noLandFound} description={t.noLandFoundDesc} />;
  }

  const project = projectMap.get(activeParcel.projectId);
  const currentStep = Math.max(1, Math.min(8, activeParcel.workflowStep || 1));
  const currentGuide = APPLICATION_STEPS[currentStep - 1];
  const nextGuide = currentStep < 8 ? APPLICATION_STEPS[currentStep] : null;
  const pct = Math.round((currentStep / 8) * 100);

  return (
    <div className="space-y-5">
      {/* Parcel Picker */}
      <div className="bg-white border border-[#0B1524]/10 rounded-lg p-5">
        <h2 className="font-display text-[20px] font-bold text-[#0B1524]">
          {t.tabs.applications}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mt-4">
          {myParcels.map((p) => {
            const selected = p.id === activeParcel.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={`text-left p-3.5 rounded-md border transition-colors min-h-[48px] ${
                  selected
                    ? 'border-[#0F6B5C] bg-[#EFF5F3]'
                    : 'border-[#0B1524]/10 bg-[#FAFAF8] hover:border-[#0B1524]/25'
                }`}
              >
                <p className="font-mono-num text-[12px] font-semibold text-[#0B1524]">
                  {t.khasraNo} {p.khasraNo}
                </p>
                <p className="text-[12.5px] text-[#526071] truncate mt-0.5">{p.ownerName}</p>
                <p className="text-[11.5px] font-medium text-[#0F6B5C] mt-1">
                  {ACQ_STATUS_LABEL[p.acquisitionStatus][lang]}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Highlighted Step Summary Card */}
      <div className="bg-white border border-[#0B1524]/10 rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#0B1524]/8">
          <div>
            <p className="font-mono-num text-[12.5px] text-[#5F6B7A]">
              {activeParcel.parcelCode} · {activeParcel.village}, {activeParcel.district}
            </p>
            <h3 className="font-display text-[22px] font-bold text-[#0B1524] mt-1">
              {project ? project.title : activeParcel.ownerName}
            </h3>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-[12px] text-[#64748B]">{t.stage}</p>
            <p className="font-mono-num text-[22px] font-bold text-[#0F6B5C]">
              {currentStep} / 8 ({pct}%)
            </p>
          </div>
        </div>

        {/* Thick readable progress bar */}
        <div className="h-3 w-full bg-[#ECECE8] rounded-sm overflow-hidden">
          <div
            className="h-full bg-[#0F6B5C] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Plain-language guidance */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="p-4 rounded-md bg-[#EFF5F3] border border-[#0F6B5C]/20">
            <p className="text-[12px] font-semibold text-[#0B5448]">{t.whatHappensNow}</p>
            <p className="font-display text-[16px] font-bold text-[#0B1524] mt-1">
              {currentStep}. {currentGuide.title[lang]}
            </p>
            <p className="text-[14px] text-[#334155] mt-1 leading-relaxed">
              {currentGuide.meaning[lang]}
            </p>
          </div>
          <div className="p-4 rounded-md bg-[#FAFAF8] border border-[#0B1524]/10">
            <p className="text-[12px] font-semibold text-[#5F6B7A]">{t.nextStepLabel}</p>
            <p className="font-display text-[16px] font-bold text-[#0B1524] mt-1">
              {nextGuide ? `${nextGuide.step}. ${nextGuide.title[lang]}` : t.completed}
            </p>
            <p className="text-[14px] text-[#475569] mt-1 leading-relaxed">
              {nextGuide ? nextGuide.meaning[lang] : activeParcel.remarks}
            </p>
          </div>
        </div>

        {/* Vertical Step-by-Step Timeline */}
        <ol className="space-y-3 pt-2">
          {APPLICATION_STEPS.map((s) => {
            const done = s.step < currentStep || (currentStep === 8 && s.step === 8);
            const active = s.step === currentStep && !done;
            return (
              <li
                key={s.step}
                className={`flex items-start gap-4 p-4 rounded-md border ${
                  active
                    ? 'border-[#0F6B5C] bg-[#F2F7F5]'
                    : done
                    ? 'border-[#0B1524]/8 bg-white'
                    : 'border-[#0B1524]/6 bg-[#FAFAF8] opacity-75'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-md flex items-center justify-center font-mono-num text-[14px] font-bold shrink-0 ${
                    done
                      ? 'bg-[#0F6B5C] text-white'
                      : active
                      ? 'bg-[#0B1524] text-white'
                      : 'bg-[#E7E6E1] text-[#526071]'
                  }`}
                >
                  {done ? <Check className="w-4.5 h-4.5" /> : s.step}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-display text-[15.5px] font-bold text-[#0B1524]">
                      {s.title[lang]}
                    </h4>
                    <span
                      className={`text-[12px] font-semibold ${
                        done
                          ? 'text-[#0F6B5C]'
                          : active
                          ? 'text-[#0B1524]'
                          : 'text-[#64748B]'
                      }`}
                    >
                      {done ? t.completed : active ? t.inProgress : t.upcoming}
                    </span>
                  </div>
                  <p className="text-[13.5px] text-[#475569] mt-1 leading-relaxed">
                    {s.meaning[lang]}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. ACQUISITION NOTIFICATIONS                                               */
/* -------------------------------------------------------------------------- */
export const NotificationsSection: React.FC<{
  lang: CitizenLang;
  notifications: NotificationItem[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}> = ({ lang, notifications, onMarkRead, onMarkAllRead }) => {
  const t = CITIZEN_COPY[lang];
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const unreadCount = notifications.filter((n) => !n.read).length;

  const list = filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#0B1524]/10 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[20px] font-bold text-[#0B1524]">
            {t.tabs.notifications}
          </h2>
          <p className="text-[13.5px] text-[#5A6577] mt-0.5">
            {unreadCount} {t.unread}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#0B1524]/12 p-0.5 bg-[#F5F5F2]">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-[13px] font-semibold rounded-[4px] ${
                filter === 'all' ? 'bg-white text-[#0B1524]' : 'text-[#5A6577]'
              }`}
            >
              {t.all}
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 text-[13px] font-semibold rounded-[4px] ${
                filter === 'unread' ? 'bg-white text-[#0B1524]' : 'text-[#5A6577]'
              }`}
            >
              {t.unread} ({unreadCount})
            </button>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold bg-[#0F6B5C] text-white rounded-md hover:bg-[#0B5448]"
            >
              <CheckCheck className="w-4 h-4" />
              {t.markAllRead}
            </button>
          )}
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={Bell} title={t.noNotices} description={t.noNoticesDesc} />
      ) : (
        <div className="space-y-3">
          {list.map((n) => (
            <article
              key={n.id}
              className={`p-5 rounded-lg border transition-colors ${
                n.read
                  ? 'bg-white border-[#0B1524]/10'
                  : 'bg-[#F2F7F5] border-[#0F6B5C]/30'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="font-semibold text-[#0F6B5C]">{n.category}</span>
                    <span className="text-[#94A3B8]">·</span>
                    <span className="font-mono-num text-[#64748B]">{n.date}</span>
                    {n.relatedParcelCode && (
                      <>
                        <span className="text-[#94A3B8]">·</span>
                        <span className="font-mono-num text-[#334155]">{n.relatedParcelCode}</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-display text-[16.5px] font-bold text-[#0B1524]">
                    {n.title}
                  </h3>
                  <p className="text-[14px] text-[#334155] leading-relaxed">{n.message}</p>
                </div>
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(n.id)}
                    className="self-start min-h-[38px] px-3.5 py-1.5 text-[12.5px] font-semibold bg-white border border-[#0F6B5C]/30 text-[#0F6B5C] rounded-md hover:bg-[#0F6B5C] hover:text-white transition-colors shrink-0"
                  >
                    {t.markRead}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. COMPENSATION STATUS                                                     */
/* -------------------------------------------------------------------------- */
export const CompensationSection: React.FC<{
  lang: CitizenLang;
  records: CompensationRecord[];
  parcels: LandParcel[];
  onReceiptDownloaded: (code: string) => void;
}> = ({ lang, records, parcels, onReceiptDownloaded }) => {
  const t = CITIZEN_COPY[lang];
  const parcelMap = useMemo(() => new Map(parcels.map((p) => [p.id, p])), [parcels]);

  const totals = useMemo(() => {
    const assessed = records.reduce((s, r) => s + r.totalAssessedLakhs, 0);
    const approved = records.reduce((s, r) => s + getApprovedAmountLakhs(r), 0);
    const paid = records.reduce((s, r) => s + r.disbursedLakhs, 0);
    const remaining = records.reduce((s, r) => s + getOutstandingLakhs(r), 0);
    return { assessed, approved, paid, remaining };
  }, [records]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-4">
          <p className="text-[12.5px] text-[#5F6B7A]">{t.totalAssessed}</p>
          <p className="font-mono-num text-[22px] font-bold text-[#0B1524] mt-1">
            {formatINRFromLakhs(totals.assessed)}
          </p>
        </div>
        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-4">
          <p className="text-[12.5px] text-[#5F6B7A]">{t.totalApproved}</p>
          <p className="font-mono-num text-[22px] font-bold text-[#2563EB] mt-1">
            {formatINRFromLakhs(totals.approved)}
          </p>
        </div>
        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-4">
          <p className="text-[12.5px] text-[#5F6B7A]">{t.totalReceived}</p>
          <p className="font-mono-num text-[22px] font-bold text-[#0F6B5C] mt-1">
            {formatINRFromLakhs(totals.paid)}
          </p>
        </div>
        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-4">
          <p className="text-[12.5px] text-[#5F6B7A]">{t.remaining}</p>
          <p className="font-mono-num text-[22px] font-bold text-[#B45309] mt-1">
            {formatINRFromLakhs(totals.remaining)}
          </p>
        </div>
      </div>

      <p className="text-[13px] text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-md px-4 py-2.5">
        {t.mockNote}
      </p>

      <div className="space-y-4">
        {records.map((rec) => {
          const stage = getNormalizedPaymentStage(rec);
          const meta = PAYMENT_STAGE_META[stage];
          const parcel = parcelMap.get(rec.parcelId);
          const txs = getNormalizedTransactions(rec);
          const pct =
            rec.totalAssessedLakhs > 0
              ? Math.min(100, (rec.disbursedLakhs / rec.totalAssessedLakhs) * 100)
              : 0;
          return (
            <article
              key={rec.id}
              className="bg-white border border-[#0B1524]/10 rounded-lg p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[#0B1524]/8">
                <div>
                  <p className="font-mono-num text-[12.5px] text-[#5F6B7A]">
                    {rec.parcelCode} · {rec.village}, {rec.district}
                  </p>
                  <h3 className="font-display text-[19px] font-bold text-[#0B1524] mt-0.5">
                    {rec.ownerName}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <StatusText label={PAYMENT_STAGE_LABEL[stage][lang]} color={meta.color} />
                  <button
                    type="button"
                    onClick={() => {
                      downloadDemoReceipt(rec, parcel);
                      onReceiptDownloaded(rec.parcelCode);
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-[13px] font-semibold bg-[#0B1524] text-white rounded-md hover:bg-[#152338]"
                  >
                    <Download className="w-4 h-4" />
                    {t.downloadReceipt}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[13.5px]">
                <div>
                  <p className="text-[12px] text-[#64748B]">{t.baseValue}</p>
                  <p className="font-mono-num font-semibold text-[#0B1524]">
                    {formatINRFromLakhs(rec.baseValueLakhs)}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#64748B]">{t.solatium}</p>
                  <p className="font-mono-num font-semibold text-[#0B1524]">
                    {formatINRFromLakhs(rec.solatiumLakhs)}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#64748B]">{t.structureBonus}</p>
                  <p className="font-mono-num font-semibold text-[#0B1524]">
                    {formatINRFromLakhs(rec.structureBonusLakhs)}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#64748B]">{t.totalAssessed}</p>
                  <p className="font-mono-num font-bold text-[#0F6B5C]">
                    {formatINRFromLakhs(rec.totalAssessedLakhs)}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap justify-between gap-2 text-[12.5px] text-[#5F6B7A]">
                  <span>
                    {t.txnRef}: <span className="font-mono-num text-[#0B1524]">{rec.paymentRef}</span>
                  </span>
                  <span>
                    {t.paymentDate}:{' '}
                    <span className="font-mono-num text-[#0B1524]">
                      {getPaymentDateDisplay(rec)}
                    </span>
                  </span>
                </div>
                <div className="h-2.5 w-full bg-[#ECECE8] rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-[#0F6B5C]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              {txs.length > 0 && (
                <div className="pt-2 border-t border-[#0B1524]/8 space-y-2">
                  <p className="text-[12.5px] font-semibold text-[#5F6B7A]">
                    {t.timelineHeading}
                  </p>
                  <div className="space-y-2">
                    {txs.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-md bg-[#FAFAF8] border border-[#0B1524]/8 text-[13px]"
                      >
                        <div className="space-y-0.5">
                          <StatusText
                            label={PAYMENT_STAGE_LABEL[tx.status][lang]}
                            color={PAYMENT_STAGE_META[tx.status].color}
                          />
                          <p className="text-[12.5px] text-[#475569]">{tx.note}</p>
                        </div>
                        <div className="text-right font-mono-num text-[12px]">
                          <p className="font-semibold text-[#0B1524]">
                            {tx.amountLakhs > 0 ? formatINRFromLakhs(tx.amountLakhs) : '—'}
                          </p>
                          <p className="text-[#64748B]">{tx.date}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. UPLOADED DOCUMENTS                                                      */
/* -------------------------------------------------------------------------- */
export const DocumentsSection: React.FC<{
  lang: CitizenLang;
  myParcels: LandParcel[];
  documents: DocumentItem[];
  onUpload: (doc: {
    title: string;
    fileName: string;
    category: DocumentCategory;
    parcelCode: string;
    district: string;
    fileSize: string;
    notes: string;
  }) => void;
}> = ({ lang, myParcels, documents, onUpload }) => {
  const t = CITIZEN_COPY[lang];
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('Khatauni Extract');
  const [parcelCode, setParcelCode] = useState(myParcels[0]?.parcelCode || '');
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState('420 KB');
  const [notes, setNotes] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFileName(f.name);
    setFileSize(formatFileSize(f.size));
    if (!title.trim()) {
      setTitle(f.name.replace(/\.[^.]+$/, ''));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const matched = myParcels.find((p) => p.parcelCode === parcelCode);
    onUpload({
      title: title.trim(),
      fileName: fileName || `${category.toLowerCase().replace(/\s+/g, '_')}_demo.pdf`,
      category,
      parcelCode: parcelCode || 'UP-LKO-MHL-104',
      district: matched?.district || 'Lucknow',
      fileSize,
      notes: notes.trim(),
    });
    setTitle('');
    setFileName('');
    setNotes('');
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#0B1524]/10 rounded-lg p-5 sm:p-6 space-y-4"
      >
        <div>
          <h2 className="font-display text-[20px] font-bold text-[#0B1524]">
            {t.uploadDocTitle}
          </h2>
          <p className="text-[14px] text-[#5A6577] mt-1">{t.uploadDocDesc}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[13.5px] font-semibold text-[#0B1524] mb-1.5">
              {t.selectParcelLabel}
            </label>
            <select
              value={parcelCode}
              onChange={(e) => setParcelCode(e.target.value)}
              className="w-full min-h-[46px] px-3 text-[14.5px] bg-[#FAFAF8] border border-[#0B1524]/15 rounded-md"
            >
              {myParcels.map((p) => (
                <option key={p.id} value={p.parcelCode}>
                  {t.khasraNo} {p.khasraNo} — {p.ownerName} ({p.parcelCode})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[13.5px] font-semibold text-[#0B1524] mb-1.5">
              {t.docTypeLabel}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as DocumentCategory)}
              className="w-full min-h-[46px] px-3 text-[14.5px] bg-[#FAFAF8] border border-[#0B1524]/15 rounded-md"
            >
              {DOC_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {DOC_CATEGORY_LABEL[c][lang]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[13.5px] font-semibold text-[#0B1524] mb-1.5">
            {t.docTitleLabel}
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.docTitlePlaceholder}
            className="w-full min-h-[46px] px-3.5 text-[14.5px] bg-[#FAFAF8] border border-[#0B1524]/15 rounded-md"
          />
        </div>

        <div>
          <label className="block text-[13.5px] font-semibold text-[#0B1524] mb-1.5">
            {t.chooseFileLabel}
          </label>
          <label className="flex flex-wrap items-center gap-3 p-4 rounded-md border border-dashed border-[#0B1524]/25 bg-[#FAFAF8] hover:border-[#0F6B5C] cursor-pointer transition-colors">
            <Upload className="w-5 h-5 text-[#0F6B5C]" />
            <span className="text-[14px] font-medium text-[#0B1524]">
              {fileName ? `${fileName} (${fileSize})` : t.noFileChosen}
            </span>
            <input type="file" onChange={handleFileChange} className="sr-only" />
          </label>
        </div>

        <div>
          <label className="block text-[13.5px] font-semibold text-[#0B1524] mb-1.5">
            {t.docNotesLabel}
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.docNotesPlaceholder}
            className="w-full min-h-[46px] px-3.5 text-[14.5px] bg-[#FAFAF8] border border-[#0B1524]/15 rounded-md"
          />
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 min-h-[46px] px-6 py-2.5 text-[14.5px] font-semibold bg-[#0F6B5C] text-white rounded-md hover:bg-[#0B5448] transition-colors"
        >
          <Upload className="w-4 h-4" />
          {t.uploadButton}
        </button>
      </form>

      <div className="space-y-3">
        <h3 className="font-display text-[17px] font-bold text-[#0B1524]">
          {t.uploadedListTitle} ({documents.length})
        </h3>
        {documents.map((doc) => {
          const statusColor =
            doc.status === 'Verified'
              ? '#0F6B5C'
              : doc.status === 'Rejected'
              ? '#B91C1C'
              : '#B45309';
          return (
            <div
              key={doc.id}
              className="bg-white border border-[#0B1524]/10 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-md bg-[#F5F5F2] flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-[#0F6B5C]" />
                </div>
                <div>
                  <h4 className="text-[15px] font-semibold text-[#0B1524]">{doc.title}</h4>
                  <p className="text-[12.5px] text-[#5F6B7A] mt-0.5">
                    {DOC_CATEGORY_LABEL[doc.category][lang]} ·{' '}
                    <span className="font-mono-num">{doc.parcelCode}</span> · {doc.fileSize} ·{' '}
                    <span className="font-mono-num">{doc.uploadedDate}</span>
                  </p>
                </div>
              </div>
              <StatusText label={DOC_STATUS_LABEL[doc.status][lang]} color={statusColor} />
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. SUBMIT GRIEVANCE (with Descriptions & Attachments)                      */
/* -------------------------------------------------------------------------- */
export const SubmitGrievanceSection: React.FC<{
  lang: CitizenLang;
  myParcels: LandParcel[];
  defaultClaimant: string;
  onSubmitGrievance: (input: {
    parcelCode: string;
    claimantName: string;
    district: string;
    category: GrievanceItem['category'];
    subject: string;
    description: string;
    priority: GrievanceItem['priority'];
    attachments?: GrievanceAttachment[];
  }) => string;
  onTrackTicket: (ticketNo: string) => void;
}> = ({ lang, myParcels, defaultClaimant, onSubmitGrievance, onTrackTicket }) => {
  const t = CITIZEN_COPY[lang];
  const [parcelCode, setParcelCode] = useState(myParcels[0]?.parcelCode || '');
  const [category, setCategory] = useState<GrievanceItem['category']>('Valuation Dispute');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<GrievanceItem['priority']>('Standard');
  const [attachments, setAttachments] = useState<GrievanceAttachment[]>([]);
  const [createdTicket, setCreatedTicket] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const today = new Date().toISOString().slice(0, 10);
    const added: GrievanceAttachment[] = files.map((f) => ({
      name: f.name,
      size: formatFileSize(f.size),
      type: f.type || 'document',
      addedDate: today,
    }));
    setAttachments((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    const matched = myParcels.find((p) => p.parcelCode === parcelCode);
    const ticket = onSubmitGrievance({
      parcelCode: parcelCode || 'UP-LKO-MHL-104',
      claimantName: matched?.ownerName || defaultClaimant,
      district: matched?.district || 'Lucknow',
      category,
      subject: subject.trim(),
      description: description.trim(),
      priority,
      attachments,
    });
    setCreatedTicket(ticket);
    setSubject('');
    setDescription('');
    setAttachments([]);
  };

  if (createdTicket) {
    return (
      <div className="bg-white border border-[#0F6B5C]/30 rounded-lg p-6 sm:p-8 text-center max-w-xl mx-auto space-y-5">
        <div className="w-14 h-14 rounded-md bg-[#ECF5F3] text-[#0F6B5C] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div>
          <h2 className="font-display text-[22px] font-bold text-[#0B1524]">
            {t.submittedTitle}
          </h2>
          <p className="text-[14.5px] text-[#526071] mt-1.5">{t.submittedDesc}</p>
        </div>
        <div className="p-4 rounded-md bg-[#FAFAF8] border border-[#0B1524]/12 inline-flex flex-col items-center gap-2 min-w-[260px]">
          <p className="text-[12px] text-[#64748B]">{t.refNumberLabel}</p>
          <p className="font-mono-num text-[24px] font-bold text-[#0B1524]">{createdTicket}</p>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(createdTicket);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2000);
            }}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0F6B5C] hover:underline"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? t.copied : t.copyRef}
          </button>
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onTrackTicket(createdTicket)}
            className="min-h-[46px] px-5 py-2.5 text-[14.5px] font-semibold bg-[#0B1524] text-white rounded-md hover:bg-[#152338]"
          >
            {t.trackThisGrievance}
          </button>
          <button
            type="button"
            onClick={() => setCreatedTicket(null)}
            className="min-h-[46px] px-5 py-2.5 text-[14.5px] font-semibold bg-[#F5F5F2] text-[#0B1524] rounded-md hover:bg-[#E7E6E1]"
          >
            {t.submitAnother}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-[#0B1524]/10 rounded-lg p-5 sm:p-6 max-w-3xl space-y-5"
    >
      <div>
        <h2 className="font-display text-[20px] font-bold text-[#0B1524]">
          {t.grievanceFormTitle}
        </h2>
        <p className="text-[14px] text-[#5A6577] mt-1">{t.grievanceFormDesc}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-[14px] font-semibold text-[#0B1524] mb-1.5">
            {t.selectParcelLabel}
          </label>
          <select
            value={parcelCode}
            onChange={(e) => setParcelCode(e.target.value)}
            className="w-full min-h-[48px] px-3 text-[14.5px] bg-[#FAFAF8] border border-[#0B1524]/15 rounded-md"
          >
            {myParcels.map((p) => (
              <option key={p.id} value={p.parcelCode}>
                {t.khasraNo} {p.khasraNo} — {p.ownerName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[14px] font-semibold text-[#0B1524] mb-1.5">
            {t.categoryLabel}
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as GrievanceItem['category'])}
            className="w-full min-h-[48px] px-3 text-[14.5px] bg-[#FAFAF8] border border-[#0B1524]/15 rounded-md"
          >
            {GRIEVANCE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {GRIEVANCE_CATEGORY_LABEL[c][lang]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-[14px] font-semibold text-[#0B1524] mb-1.5">
          {t.subjectLabel}
        </label>
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder={t.subjectPlaceholder}
          className="w-full min-h-[48px] px-3.5 text-[15px] bg-[#FAFAF8] border border-[#0B1524]/15 rounded-md"
        />
      </div>

      <div>
        <label className="block text-[14px] font-semibold text-[#0B1524] mb-1.5">
          {t.descriptionLabel}
        </label>
        <textarea
          required
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t.descriptionPlaceholder}
          className="w-full px-3.5 py-3 text-[15px] bg-[#FAFAF8] border border-[#0B1524]/15 rounded-md"
        />
      </div>

      <div>
        <p className="text-[14px] font-semibold text-[#0B1524] mb-2">{t.priorityLabel}</p>
        <div className="grid grid-cols-3 gap-2.5">
          {(
            [
              { v: 'Standard', label: t.priorityStandard },
              { v: 'Medium', label: t.priorityMedium },
              { v: 'High', label: t.priorityHigh },
            ] as const
          ).map((opt) => (
            <button
              key={opt.v}
              type="button"
              onClick={() => setPriority(opt.v)}
              className={`min-h-[44px] px-3 py-2 text-[13.5px] font-semibold rounded-md border transition-colors ${
                priority === opt.v
                  ? 'border-[#0F6B5C] bg-[#EFF5F3] text-[#0B5448]'
                  : 'border-[#0B1524]/12 bg-[#FAFAF8] text-[#475569]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        <label className="block text-[14px] font-semibold text-[#0B1524]">
          {t.attachmentsLabel}
        </label>
        <label className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-[13.5px] font-semibold bg-white border border-dashed border-[#0B1524]/25 rounded-md hover:border-[#0F6B5C] cursor-pointer text-[#0B1524]">
          <Paperclip className="w-4 h-4 text-[#0F6B5C]" />
          {t.addFilesBtn}
          <input type="file" multiple onChange={handleFiles} className="sr-only" />
        </label>
        {attachments.length > 0 && (
          <ul className="space-y-1.5">
            {attachments.map((att, idx) => (
              <li
                key={`${att.name}-${idx}`}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-[#FAFAF8] border border-[#0B1524]/10 text-[13px]"
              >
                <span className="truncate font-medium text-[#0B1524]">
                  {att.name} <span className="text-[#64748B] font-normal">({att.size})</span>
                </span>
                <button
                  type="button"
                  onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-[#64748B] hover:text-[#B91C1C]"
                  aria-label="Remove file"
                >
                  <X className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button
        type="submit"
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[50px] px-7 py-3 text-[15px] font-semibold bg-[#0B1524] text-white rounded-md hover:bg-[#152338] transition-colors"
      >
        <Send className="w-4 h-4" />
        {t.submitGrievanceBtn}
      </button>
    </form>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. GRIEVANCE TRACKING                                                      */
/* -------------------------------------------------------------------------- */
export const GrievanceTrackingSection: React.FC<{
  lang: CitizenLang;
  grievances: GrievanceItem[];
  initialQuery?: string;
}> = ({ lang, grievances, initialQuery = '' }) => {
  const t = CITIZEN_COPY[lang];
  const [query, setQuery] = useState(initialQuery);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return grievances;
    return grievances.filter(
      (g) =>
        g.ticketNo.toLowerCase().includes(q) ||
        g.parcelCode.toLowerCase().includes(q) ||
        g.subject.toLowerCase().includes(q) ||
        g.claimantName.toLowerCase().includes(q)
    );
  }, [grievances, query]);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#0B1524]/10 rounded-lg p-5 space-y-3">
        <h2 className="font-display text-[20px] font-bold text-[#0B1524]">
          {t.tabs.tracking}
        </h2>
        <div className="relative">
          <Search className="w-4.5 h-4.5 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.trackPlaceholder}
            className="w-full min-h-[48px] pl-11 pr-10 text-[15px] bg-[#FAFAF8] border border-[#0B1524]/15 rounded-md"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={t.noGrievancesFound} description={t.noGrievancesFoundDesc} />
      ) : (
        <div className="space-y-4">
          {filtered.map((g) => {
            const stepIdx = GRIEVANCE_ORDER.indexOf(g.status);
            return (
              <article
                key={g.id}
                className="bg-white border border-[#0B1524]/10 rounded-lg p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-3 border-b border-[#0B1524]/8">
                  <div>
                    <p className="font-mono-num text-[13px] font-bold text-[#0F6B5C]">
                      {g.ticketNo} · {g.parcelCode}
                    </p>
                    <h3 className="font-display text-[17.5px] font-bold text-[#0B1524] mt-0.5">
                      {g.subject}
                    </h3>
                    <p className="text-[13px] text-[#5F6B7A] mt-0.5">
                      {GRIEVANCE_CATEGORY_LABEL[g.category][lang]} · {t.assignedOfficer}:{' '}
                      {g.assignedTo}
                    </p>
                  </div>
                  <StatusText
                    label={GRIEVANCE_STATUS_LABEL[g.status][lang]}
                    color={GRIEVANCE_COLOR[g.status].dot}
                  />
                </div>

                {/* 4-step status tracker */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {GRIEVANCE_ORDER.map((st, idx) => {
                    const done = idx < stepIdx || (st === 'Resolved' && g.status === 'Resolved');
                    const curr = idx === stepIdx && !done;
                    return (
                      <div
                        key={st}
                        className={`p-2.5 rounded-md border text-[12.5px] font-semibold flex items-center gap-2 ${
                          done
                            ? 'bg-[#ECF5F3] border-[#0F6B5C]/30 text-[#0B5448]'
                            : curr
                            ? 'bg-[#0B1524] border-[#0B1524] text-white'
                            : 'bg-[#FAFAF8] border-[#0B1524]/8 text-[#64748B]'
                        }`}
                      >
                        <span className="font-mono-num">{idx + 1}.</span>
                        <span className="truncate">{GRIEVANCE_STATUS_LABEL[st][lang]}</span>
                      </div>
                    );
                  })}
                </div>

                <p className="text-[14px] text-[#334155] leading-relaxed">{g.description}</p>

                {g.attachments && g.attachments.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[12.5px] font-semibold text-[#5F6B7A]">
                      {t.attachmentsHeading}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {g.attachments.map((att, i) => (
                        <span
                          key={`${att.name}-${i}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FAFAF8] border border-[#0B1524]/10 text-[12.5px] text-[#0B1524]"
                        >
                          <Paperclip className="w-3.5 h-3.5 text-[#0F6B5C]" />
                          {att.name} ({att.size})
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {g.resolutionNote && (
                  <div className="p-3.5 rounded-md bg-[#ECF5F3] border border-[#0F6B5C]/25 text-[13.5px] text-[#0B5448]">
                    <strong>{t.resolutionNote}:</strong> {g.resolutionNote}
                  </div>
                )}

                <div className="pt-2 border-t border-[#0B1524]/8 space-y-2">
                  <p className="text-[12.5px] font-semibold text-[#5F6B7A]">
                    {t.timelineHeading}
                  </p>
                  <ol className="space-y-2">
                    {g.timeline.map((ev, idx) => (
                      <li key={idx} className="flex items-start gap-3 text-[13.5px]">
                        <span className="font-mono-num text-[12px] text-[#64748B] shrink-0 pt-0.5 w-24">
                          {ev.date}
                        </span>
                        <div>
                          <span className="font-semibold text-[#0B1524]">{ev.actor}: </span>
                          <span className="text-[#475569]">{ev.text}</span>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 8. APPLICATION HISTORY                                                     */
/* -------------------------------------------------------------------------- */
type HistoryKind = 'all' | 'land' | 'payment' | 'docs' | 'grievance';

export const HistorySection: React.FC<{
  lang: CitizenLang;
  activities: ActivityEvent[];
  documents: DocumentItem[];
  compensations: CompensationRecord[];
  grievances: GrievanceItem[];
}> = ({ lang, activities, documents, compensations, grievances }) => {
  const t = CITIZEN_COPY[lang];
  const [kind, setKind] = useState<HistoryKind>('all');

  const events = useMemo(() => {
    const items: { id: string; date: string; kind: Exclude<HistoryKind, 'all'>; title: string; detail: string; ref?: string }[] = [];

    documents.forEach((d) =>
      items.push({
        id: `doc-${d.id}`,
        date: d.uploadedDate,
        kind: 'docs',
        title: d.title,
        detail: `${DOC_CATEGORY_LABEL[d.category][lang]} · ${DOC_STATUS_LABEL[d.status][lang]}`,
        ref: d.parcelCode,
      })
    );

    compensations.forEach((c) => {
      getNormalizedTransactions(c).forEach((tx) => {
        items.push({
          id: `tx-${tx.id}`,
          date: tx.date,
          kind: 'payment',
          title: `${PAYMENT_STAGE_LABEL[tx.status][lang]} — ${formatINRFromLakhs(tx.amountLakhs)}`,
          detail: tx.note,
          ref: c.parcelCode,
        });
      });
    });

    grievances.forEach((g) => {
      items.push({
        id: `grv-${g.id}`,
        date: g.submittedDate,
        kind: 'grievance',
        title: g.subject,
        detail: `${GRIEVANCE_STATUS_LABEL[g.status][lang]} · ${g.assignedTo}`,
        ref: g.ticketNo,
      });
    });

    activities.forEach((a) => {
      items.push({
        id: `act-${a.id}`,
        date: a.timestamp.slice(0, 10),
        kind: 'land',
        title: a.action,
        detail: a.detail,
        ref: a.parcelCode,
      });
    });

    return items
      .filter((it) => kind === 'all' || it.kind === kind)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [activities, documents, compensations, grievances, kind, lang]);

  const iconFor = (k: Exclude<HistoryKind, 'all'>) => {
    if (k === 'payment') return IndianRupee;
    if (k === 'docs') return FileText;
    if (k === 'grievance') return Bell;
    return Clock;
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#0B1524]/10 rounded-lg p-5 space-y-4">
        <div>
          <h2 className="font-display text-[20px] font-bold text-[#0B1524]">{t.historyTitle}</h2>
          <p className="text-[14px] text-[#5A6577] mt-0.5">{t.historyDesc}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { k: 'all', l: t.filterAll },
              { k: 'land', l: t.filterLand },
              { k: 'payment', l: t.filterPayment },
              { k: 'docs', l: t.filterDocs },
              { k: 'grievance', l: t.filterGrievance },
            ] as { k: HistoryKind; l: string }[]
          ).map((f) => (
            <button
              key={f.k}
              type="button"
              onClick={() => setKind(f.k)}
              className={`min-h-[40px] px-3.5 py-1.5 text-[13px] font-semibold rounded-md border transition-colors ${
                kind === f.k
                  ? 'bg-[#0B1524] text-white border-[#0B1524]'
                  : 'bg-[#FAFAF8] text-[#475569] border-[#0B1524]/12 hover:text-[#0B1524]'
              }`}
            >
              {f.l}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#0B1524]/10 rounded-lg divide-y divide-[#0B1524]/8">
        {events.length === 0 ? (
          <div className="p-10 text-center text-[14px] text-[#5F6B7A]">{t.noNotices}</div>
        ) : (
          events.map((ev) => {
            const Icon = iconFor(ev.kind);
            return (
              <div key={ev.id} className="p-4 sm:p-5 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-md bg-[#F5F5F2] text-[#0F6B5C] flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-[15px] text-[#0B1524]">{ev.title}</p>
                    <span className="font-mono-num text-[12px] text-[#64748B]">{ev.date}</span>
                  </div>
                  <p className="text-[13.5px] text-[#475569] mt-0.5">{ev.detail}</p>
                  {ev.ref && (
                    <p className="font-mono-num text-[12px] text-[#0F6B5C] mt-1">{ev.ref}</p>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export type { CitizenTab };
