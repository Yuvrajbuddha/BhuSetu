import React, { useMemo, useState } from 'react';
import { Check, AlertTriangle, HelpCircle } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { VerificationStatus } from '../../types/bhusetu';
import { VERIFICATION_COLOR } from '../../utils/format';
import { StatusText } from '../../components/shared/Primitives';

const FILTERS: ('All' | VerificationStatus)[] = ['All', 'Pending', 'Clarification Needed', 'Disputed', 'Verified'];

export const VerificationPage: React.FC = () => {
  const { verifications, updateVerification } = useBhuSetu();
  const [filter, setFilter] = useState<'All' | VerificationStatus>('All');

  const filtered = useMemo(
    () => (filter === 'All' ? verifications : verifications.filter((v) => v.status === filter)),
    [verifications, filter]
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[#0B1524]">
          Ownership Verification
        </h1>
        <p className="text-[13.5px] text-[#5A6577] mt-0.5">
          Reconcile Khasra/Khata entries, mutation status, and consent records before advancing notices.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3.5 py-2 text-[13px] font-medium rounded-lg border whitespace-nowrap transition-colors ${
              filter === f
                ? 'bg-[#0B1524] text-[#FAF9F6] border-[#0B1524]'
                : 'bg-white text-[#475569] border-[#0B1524]/10 hover:text-[#0B1524]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-[#0B1524]/8 rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
          >
            <div className="space-y-2.5 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-mono-num text-[12.5px] font-medium text-[#0F6B5C]">{item.parcelCode}</span>
                <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                <span className="text-[12.5px] text-[#5A6577]">
                  Khasra {item.khasraNo} · {item.village}, {item.district}
                </span>
                <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                <StatusText label={item.status} color={VERIFICATION_COLOR[item.status].dot} />
              </div>

              <h2 className="font-display text-[18px] font-bold text-[#0B1524]">{item.ownerName}</h2>
              <p className="text-[13.5px] text-[#475569] max-w-2xl">{item.note}</p>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12.5px] text-[#5A6577] pt-1">
                <span>
                  Mutation: <strong className="text-[#0B1524] font-medium">{item.mutationStatus}</strong>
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
                onClick={() => updateVerification(item.id, 'Verified', 'Ownership verified by district officer.')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-semibold bg-[#0F6B5C] text-white rounded-lg hover:bg-[#0B5448] transition-colors whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                Verify & Approve
              </button>
              <button
                type="button"
                onClick={() =>
                  updateVerification(item.id, 'Clarification Needed', 'Requested updated Khatauni copy.')
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-medium border border-[#0B1524]/15 bg-white text-[#0B1524] rounded-lg hover:bg-[#F4F2EC] transition-colors whitespace-nowrap"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                Clarify
              </button>
              <button
                type="button"
                onClick={() => updateVerification(item.id, 'Disputed', 'Escalated for boundary/title review.')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-medium border border-[#B91C1C]/25 text-[#991B1B] bg-[#FEF2F2] rounded-lg hover:bg-[#B91C1C] hover:text-white transition-colors whitespace-nowrap"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Flag Dispute
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
