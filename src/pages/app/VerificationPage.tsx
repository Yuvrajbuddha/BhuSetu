import React, { useMemo, useState } from 'react';
import { Check, AlertTriangle, HelpCircle, RotateCcw, Search } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { VerificationItem, VerificationStatus } from '../../types/bhusetu';
import { VERIFICATION_COLOR } from '../../utils/format';
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  StatusText,
} from '../../components/shared/Primitives';

const FILTERS: ('All' | VerificationStatus)[] = [
  'All',
  'Pending',
  'Clarification Needed',
  'Disputed',
  'Verified',
];

export const VerificationPage: React.FC = () => {
  const { verifications, updateVerification } = useBhuSetu();
  const [filter, setFilter] = useState<'All' | VerificationStatus>('All');
  const [query, setQuery] = useState('');
  const [disputeTarget, setDisputeTarget] = useState<VerificationItem | null>(null);

  const hasFilters = filter !== 'All' || query.trim() !== '';

  const resetFilters = () => {
    setFilter('All');
    setQuery('');
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return verifications.filter((v) => {
      if (filter !== 'All' && v.status !== filter) return false;
      if (!q) return true;
      return (
        v.parcelCode.toLowerCase().includes(q) ||
        v.ownerName.toLowerCase().includes(q) ||
        v.village.toLowerCase().includes(q) ||
        v.khasraNo.toLowerCase().includes(q) ||
        v.assignedOfficer.toLowerCase().includes(q)
      );
    });
  }, [verifications, filter, query]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Ownership Verification"
        description="Reconcile Khasra/Khata entries, mutation status, and consent records before advancing notices."
      />

      {/* Underline Filter Tabs */}
      <div className="flex items-center gap-4 border-b border-[#0B1524]/8 dark:border-slate-200/9 overflow-x-auto">
        {FILTERS.map((f) => {
          const count =
            f === 'All'
              ? verifications.length
              : verifications.filter((v) => v.status === f).length;
          const active = filter === f;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`pb-2.5 text-[12.5px] font-medium border-b-2 whitespace-nowrap transition-colors ${
                active
                  ? 'border-[#0F6B5C] dark:border-[#2EA68F] text-[#0B1524] dark:text-[#EDF1F5]'
                  : 'border-transparent text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
              }`}
            >
              {f}{' '}
              <span className="font-mono-num text-[11px] ml-1 text-[#94A3B8]">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Compact Search Bar */}
      <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-[#7A8594] dark:text-[#7D8A9E] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search owner, parcel ID, Khasra, village, or officer…"
            className="w-full h-8 pl-8 pr-3 text-[12.5px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] focus:bg-white focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
          />
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 h-8 px-2.5 text-[12px] font-medium text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] rounded-[4px] hover:bg-[#F3F3F0] dark:hover:bg-[#1B293B] whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" />
            Clear
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No verification cases found"
          description="No ownership verification records match the current tab or search query."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 text-[12.5px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#162336]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] divide-y divide-[#0B1524]/7 overflow-hidden">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FBFBFA] dark:hover:bg-[#162231] transition-colors"
            >
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px]">
                  <span className="font-mono-num font-medium text-[#0F6B5C] dark:text-[#4CC4AE]">
                    {item.parcelCode}
                  </span>
                  <span className="text-[#CBD5E1]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#64748B] dark:text-[#8C99AB]">
                    Khasra {item.khasraNo} · {item.village}, {item.district}
                  </span>
                  <span className="text-[#CBD5E1]" aria-hidden="true">
                    ·
                  </span>
                  <StatusText label={item.status} color={VERIFICATION_COLOR[item.status].dot} />
                </div>

                <h2 className="font-display text-[15.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] tracking-tight">
                  {item.ownerName}
                </h2>
                <p className="text-[12.5px] text-[#526071] dark:text-[#97A3B4] max-w-2xl leading-relaxed">
                  {item.note}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[#64748B] dark:text-[#8C99AB] pt-0.5">
                  <span>
                    Mutation:{' '}
                    <strong className="text-[#0B1524] dark:text-[#EDF1F5] font-medium">{item.mutationStatus}</strong>
                  </span>
                  <span>
                    KYC: <strong className="text-[#0B1524] dark:text-[#EDF1F5] font-medium">{item.ekycStatus}</strong>
                  </span>
                  <span>
                    Consent:{' '}
                    <strong className="text-[#0B1524] dark:text-[#EDF1F5] font-medium">
                      {item.consentSigned ? 'Signed' : 'Awaiting'}
                    </strong>
                  </span>
                  <span>Officer: {item.assignedOfficer}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    updateVerification(item.id, 'Verified', 'Ownership verified by district officer.')
                  }
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-semibold bg-[#0F6B5C] text-white rounded-[4px] hover:bg-[#0B5448] transition-colors whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateVerification(
                      item.id,
                      'Clarification Needed',
                      'Requested updated Khatauni copy.'
                    )
                  }
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-medium border border-[#0B1524]/12 dark:border-slate-200/14 bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5] rounded-[4px] hover:bg-[#F3F3F0] dark:hover:bg-[#1B293B] transition-colors whitespace-nowrap"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  Clarify
                </button>
                <button
                  type="button"
                  onClick={() => setDisputeTarget(item)}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-medium border border-[#B91C1C]/20 text-[#991B1B] dark:text-[#FCA5A5] bg-white dark:bg-[#111A26] rounded-[4px] hover:bg-[#FEF2F2] dark:hover:bg-[#2A161A] transition-colors whitespace-nowrap"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Dispute
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={disputeTarget !== null}
        onClose={() => setDisputeTarget(null)}
        onConfirm={() => {
          if (disputeTarget) {
            updateVerification(
              disputeTarget.id,
              'Disputed',
              'Escalated for boundary/title review.'
            );
          }
        }}
        title="Flag ownership dispute?"
        description={
          disputeTarget
            ? `Parcel ${disputeTarget.parcelCode} (${disputeTarget.ownerName}) will be marked Disputed and escalated for boundary/title review.`
            : ''
        }
        confirmLabel="Flag Dispute"
        tone="danger"
      />
    </div>
  );
};
