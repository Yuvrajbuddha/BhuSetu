import React, { useMemo, useState } from 'react';
import { Check, AlertTriangle, HelpCircle, RotateCcw, Search } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { VerificationStatus } from '../../types/bhusetu';
import { VERIFICATION_COLOR } from '../../utils/format';
import { EmptyState, PageHeader, StatusText } from '../../components/shared/Primitives';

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
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: 'BhuSetu', to: '/app' },
          { label: 'Land Operations' },
          { label: 'Ownership Verification' },
        ]}
        title="Ownership Verification"
        description="Reconcile Khasra/Khata entries, mutation status, and consent records before advancing notices."
      />

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {FILTERS.map((f) => {
          const count = f === 'All' ? verifications.length : verifications.filter((v) => v.status === f).length;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-[12px] font-medium rounded-md border whitespace-nowrap transition-colors ${
                filter === f
                  ? 'bg-[#0B1524] text-[#FAF9F6] border-[#0B1524]'
                  : 'bg-white text-[#475569] border-[#0B1524]/10 hover:text-[#0B1524] hover:border-[#0B1524]/20'
              }`}
            >
              {f} <span className={`font-mono-num ml-1 ${filter === f ? 'text-[#94A3B8]' : 'text-[#9AA5B4]'}`}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* Search Bar */}
      <div className="bg-white border border-[#0B1524]/10 rounded-lg p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search owner, parcel ID, Khasra, village, or assigned officer..."
            className="w-full pl-8 pr-3 py-1.5 text-[13px] bg-[#FAFAF8] border border-[#0B1524]/10 rounded-md focus:outline-none focus:border-[#0F6B5C]"
          />
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12.5px] font-medium text-[#5A6577] hover:text-[#0B1524] rounded-md hover:bg-[#F1F1EE] whitespace-nowrap"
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
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold bg-[#0B1524] text-white rounded-md hover:bg-[#152338]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-[#0B1524]/10 rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:border-[#0B1524]/20 transition-colors"
            >
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="font-mono-num text-[12px] font-medium text-[#0F6B5C]">
                    {item.parcelCode}
                  </span>
                  <span className="text-[#CBD5E1]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[12px] text-[#5F6B7A]">
                    Khasra {item.khasraNo} · {item.village}, {item.district}
                  </span>
                  <span className="text-[#CBD5E1]" aria-hidden="true">
                    ·
                  </span>
                  <StatusText label={item.status} color={VERIFICATION_COLOR[item.status].dot} />
                </div>

                <h2 className="font-display text-[17px] font-bold text-[#0B1524] tracking-tight">
                  {item.ownerName}
                </h2>
                <p className="text-[13px] text-[#475569] max-w-2xl leading-relaxed">{item.note}</p>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12px] text-[#5F6B7A] pt-1">
                  <span>
                    Mutation:{' '}
                    <strong className="text-[#0B1524] font-medium">{item.mutationStatus}</strong>
                  </span>
                  <span>
                    KYC: <strong className="text-[#0B1524] font-medium">{item.ekycStatus}</strong>
                  </span>
                  <span>
                    Consent:{' '}
                    <strong className="text-[#0B1524] font-medium">
                      {item.consentSigned ? 'Signed (Demo)' : 'Awaiting'}
                    </strong>
                  </span>
                  <span>Officer: {item.assignedOfficer}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    updateVerification(item.id, 'Verified', 'Ownership verified by district officer.')
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold bg-[#0F6B5C] text-white rounded-md hover:bg-[#0B5448] transition-colors whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  Verify & Approve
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium border border-[#0B1524]/14 bg-white text-[#0B1524] rounded-md hover:bg-[#F5F5F2] transition-colors whitespace-nowrap"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  Clarify
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateVerification(item.id, 'Disputed', 'Escalated for boundary/title review.')
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium border border-[#B91C1C]/25 text-[#991B1B] bg-[#FEF2F2] rounded-md hover:bg-[#B91C1C] hover:text-white transition-colors whitespace-nowrap"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Flag Dispute
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
