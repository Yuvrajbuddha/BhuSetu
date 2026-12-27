import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  AlertCircle,
  Clock,
  Download,
  FileText,
  IndianRupee,
  MapPin,
  RotateCcw,
  Search,
  ShieldAlert,
  User,
} from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { CompensationRecord, PaymentStageStatus } from '../../types/bhusetu';
import {
  VERIFICATION_COLOR,
  downloadCSV,
  formatHectares,
  formatINRFromLakhs,
  haToSqm,
} from '../../utils/format';
import {
  PAYMENT_STAGES,
  PAYMENT_STAGE_META,
  downloadDemoReceipt,
  getApprovedAmountLakhs,
  getNormalizedPaymentStage,
  getNormalizedTransactions,
  getOutstandingLakhs,
  getPaymentDateDisplay,
  getPendingApprovalLakhs,
} from '../../utils/compensation';
import {
  ChartTooltip,
  Drawer,
  EmptyState,
  Modal,
  PageHeader,
  StatusText,
} from '../../components/shared/Primitives';
import {
  PaginationBar,
  SortDirection,
  SortableTh,
} from '../../components/shared/DataTableParts';

type CompSortKey =
  | 'parcelCode'
  | 'ownerName'
  | 'totalAssessedLakhs'
  | 'approvedLakhs'
  | 'disbursedLakhs'
  | 'outstandingLakhs'
  | 'paymentStage'
  | 'paymentDate';

export const CompensationPage: React.FC = () => {
  const {
    compensations,
    parcels,
    role,
    recordDisbursement,
    updateCompensationStage,
    pushToast,
  } = useBhuSetu();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [disburseTarget, setDisburseTarget] = useState<CompensationRecord | null>(null);
  const [amountInput, setAmountInput] = useState('');
  const [refInput, setRefInput] = useState('');
  const [noteInput, setNoteInput] = useState('');

  const [stageSelect, setStageSelect] = useState<PaymentStageStatus>('Under Review');
  const [stageNote, setStageNote] = useState('');

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | PaymentStageStatus>('All');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [sortKey, setSortKey] = useState<CompSortKey>('parcelCode');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const canManage = role === 'admin' || role === 'state_admin' || role === 'officer';

  const parcelMap = useMemo(() => new Map(parcels.map((p) => [p.id, p])), [parcels]);

  const scoped = useMemo(
    () =>
      role === 'citizen'
        ? compensations.filter(
            (c) => c.ownerName === 'Ramesh Chandra Verma' || c.village === 'Atrauli'
          )
        : compensations,
    [compensations, role]
  );

  const enriched = useMemo(
    () =>
      scoped.map((rec) => {
        const paymentStage = getNormalizedPaymentStage(rec);
        const approvedLakhs = getApprovedAmountLakhs(rec);
        const pendingApprovalLakhs = getPendingApprovalLakhs(rec);
        const outstandingLakhs = getOutstandingLakhs(rec);
        const paymentDateDisplay = getPaymentDateDisplay(rec);
        const transactions = getNormalizedTransactions(rec);
        const parcel = parcelMap.get(rec.parcelId);
        return {
          rec,
          parcel,
          paymentStage,
          approvedLakhs,
          pendingApprovalLakhs,
          outstandingLakhs,
          paymentDateDisplay,
          transactions,
        };
      }),
    [scoped, parcelMap]
  );

  const selectedRow = useMemo(
    () => (selectedId ? enriched.find((e) => e.rec.id === selectedId) || null : null),
    [selectedId, enriched]
  );

  const openBeneficiaryDrawer = (rec: CompensationRecord) => {
    setSelectedId(rec.id);
    setStageSelect(getNormalizedPaymentStage(rec));
    setStageNote('');
  };

  const totals = useMemo(() => {
    const assessed = enriched.reduce((s, e) => s + e.rec.totalAssessedLakhs, 0);
    const approved = enriched.reduce((s, e) => s + e.approvedLakhs, 0);
    const pendingApproval = enriched.reduce((s, e) => s + e.pendingApprovalLakhs, 0);
    const disbursed = enriched.reduce((s, e) => s + e.rec.disbursedLakhs, 0);
    const pendingDisbursement = enriched.reduce((s, e) => s + e.outstandingLakhs, 0);
    const beneficiarySet = new Set(enriched.map((e) => e.rec.ownerName.trim().toLowerCase()));
    const completionPct = assessed > 0 ? Math.min(100, (disbursed / assessed) * 100) : 0;
    return {
      assessed,
      approved,
      pendingApproval,
      disbursed,
      pendingDisbursement,
      beneficiaries: beneficiarySet.size,
      recordsCount: enriched.length,
      completionPct,
    };
  }, [enriched]);

  const districts = useMemo(() => {
    const s = new Set(enriched.map((e) => e.rec.district));
    return Array.from(s).sort();
  }, [enriched]);

  const districtBars = useMemo(() => {
    const map = new Map<
      string,
      { district: string; assessedCr: number; approvedCr: number; disbursedCr: number }
    >();
    enriched.forEach((e) => {
      const curr = map.get(e.rec.district) || {
        district: e.rec.district,
        assessedCr: 0,
        approvedCr: 0,
        disbursedCr: 0,
      };
      curr.assessedCr += e.rec.totalAssessedLakhs / 100;
      curr.approvedCr += e.approvedLakhs / 100;
      curr.disbursedCr += e.rec.disbursedLakhs / 100;
      map.set(e.rec.district, curr);
    });
    return Array.from(map.values()).map((d) => ({
      ...d,
      assessedCr: Number(d.assessedCr.toFixed(2)),
      approvedCr: Number(d.approvedCr.toFixed(2)),
      disbursedCr: Number(d.disbursedCr.toFixed(2)),
    }));
  }, [enriched]);

  const statusDistribution = useMemo(() => {
    return PAYMENT_STAGES.map((stage) => {
      const items = enriched.filter((e) => e.paymentStage === stage);
      const amountLakhs = items.reduce((s, e) => s + e.rec.totalAssessedLakhs, 0);
      const pct = totals.recordsCount > 0 ? (items.length / totals.recordsCount) * 100 : 0;
      return {
        stage,
        count: items.length,
        amountLakhs,
        pct,
        meta: PAYMENT_STAGE_META[stage],
      };
    });
  }, [enriched, totals.recordsCount]);

  const hasFilters = query.trim() !== '' || statusFilter !== 'All' || districtFilter !== 'All';

  const resetFilters = () => {
    setQuery('');
    setStatusFilter('All');
    setDistrictFilter('All');
    setPage(1);
  };

  const handleSort = (key: string) => {
    const typed = key as CompSortKey;
    if (sortKey === typed) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(typed);
      setSortDir('asc');
    }
    setPage(1);
  };

  const filteredAndSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = enriched.filter((e) => {
      if (statusFilter !== 'All' && e.paymentStage !== statusFilter) return false;
      if (districtFilter !== 'All' && e.rec.district !== districtFilter) return false;
      if (!q) return true;
      return (
        e.rec.parcelCode.toLowerCase().includes(q) ||
        e.rec.ownerName.toLowerCase().includes(q) ||
        e.rec.village.toLowerCase().includes(q) ||
        e.rec.district.toLowerCase().includes(q) ||
        e.rec.paymentRef.toLowerCase().includes(q) ||
        (e.parcel?.khasraNo || '').toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      let av: string | number = '';
      let bv: string | number = '';
      switch (sortKey) {
        case 'parcelCode':
          av = a.rec.parcelCode;
          bv = b.rec.parcelCode;
          break;
        case 'ownerName':
          av = a.rec.ownerName;
          bv = b.rec.ownerName;
          break;
        case 'totalAssessedLakhs':
          av = a.rec.totalAssessedLakhs;
          bv = b.rec.totalAssessedLakhs;
          break;
        case 'approvedLakhs':
          av = a.approvedLakhs;
          bv = b.approvedLakhs;
          break;
        case 'disbursedLakhs':
          av = a.rec.disbursedLakhs;
          bv = b.rec.disbursedLakhs;
          break;
        case 'outstandingLakhs':
          av = a.outstandingLakhs;
          bv = b.outstandingLakhs;
          break;
        case 'paymentStage':
          av = PAYMENT_STAGES.indexOf(a.paymentStage);
          bv = PAYMENT_STAGES.indexOf(b.paymentStage);
          break;
        case 'paymentDate':
          av = a.paymentDateDisplay === '—' ? '' : a.paymentDateDisplay;
          bv = b.paymentDateDisplay === '—' ? '' : b.paymentDateDisplay;
          break;
      }
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv), 'en', { numeric: true });
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [enriched, query, statusFilter, districtFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(
    () => filteredAndSorted.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredAndSorted, safePage, pageSize]
  );

  const openDisburseModal = (rec: CompensationRecord) => {
    const remaining = getOutstandingLakhs(rec);
    setDisburseTarget(rec);
    setAmountInput(remaining.toFixed(1));
    setRefInput(`MOCK-TXN-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 899999)}`);
    setNoteInput('');
  };

  const handleDisburse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!disburseTarget) return;
    const amt = Number(amountInput);
    if (!amt || amt <= 0) return;
    recordDisbursement(
      disburseTarget.id,
      amt,
      refInput.trim() || `MOCK-TXN-${Date.now().toString().slice(-6)}`,
      noteInput.trim()
    );
    setDisburseTarget(null);
  };

  const handleStageUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRow) return;
    updateCompensationStage(selectedRow.rec.id, stageSelect, stageNote);
    setStageNote('');
  };

  const handleDownloadReceipt = (
    rec: CompensationRecord,
    tx?: ReturnType<typeof getNormalizedTransactions>[number]
  ) => {
    downloadDemoReceipt(rec, parcelMap.get(rec.parcelId), tx);
    pushToast(
      'Demo receipt downloaded',
      `Saved illustrative HTML receipt for ${rec.parcelCode}. No real payment occurred.`,
      'info'
    );
  };

  const handleExport = () => {
    downloadCSV(
      'bhusetu-compensation-ledger-demo.csv',
      [
        'Parcel ID',
        'Beneficiary',
        'Village',
        'District',
        'Base Value (L)',
        'Solatium (L)',
        'Structure Bonus (L)',
        'Total Assessed (L)',
        'Approved (L)',
        'Pending Approval (L)',
        'Disbursed (L)',
        'Outstanding (L)',
        'Payment Status',
        'Mock Txn Reference',
        'Payment Date',
      ],
      filteredAndSorted.map((e) => [
        e.rec.parcelCode,
        e.rec.ownerName,
        e.rec.village,
        e.rec.district,
        e.rec.baseValueLakhs,
        e.rec.solatiumLakhs,
        e.rec.structureBonusLakhs,
        e.rec.totalAssessedLakhs,
        e.approvedLakhs,
        e.pendingApprovalLakhs,
        e.rec.disbursedLakhs,
        e.outstandingLakhs,
        e.paymentStage,
        e.rec.paymentRef,
        e.paymentDateDisplay,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: 'BhuSetu', to: '/app' },
          { label: 'Land Operations' },
          { label: 'Compensation' },
        ]}
        title="Compensation Management"
        description="Track landowner-wise valuations, approvals, outstanding balances, payment timelines, and downloadable demo receipts."
        actions={
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium bg-white border border-[#0B1524]/12 rounded-md text-[#0B1524] hover:bg-[#F5F5F2] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export Ledger CSV
          </button>
        }
      />

      {/* Mock transactions disclosure */}
      <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-md bg-[#FFFBEB] border border-[#FDE68A] text-[12.5px] text-[#92400E]">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
        <p>
          <span className="font-semibold">Mock transactions only:</span> All amounts,{' '}
          <span className="font-mono-num">MOCK-TXN-*</span> references, and downloadable receipts are
          illustrative prototype data. No banking or payment systems are connected, and no actual
          compensation has been transferred.
        </p>
      </div>

      {/* 6-Card Compensation Dashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-4">
          <p className="text-[11.5px] font-medium text-[#5F6B7A]">Total Assessed</p>
          <p className="font-mono-num text-[20px] font-semibold text-[#0B1524] mt-1 tracking-tight">
            {formatINRFromLakhs(totals.assessed)}
          </p>
          <p className="text-[11px] text-[#64748B] mt-1">{totals.recordsCount} award records</p>
        </div>

        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-4">
          <p className="text-[11.5px] font-medium text-[#5F6B7A]">Total Approved</p>
          <p className="font-mono-num text-[20px] font-semibold text-[#2563EB] mt-1 tracking-tight">
            {formatINRFromLakhs(totals.approved)}
          </p>
          <p className="text-[11px] text-[#64748B] mt-1 font-mono-num">
            {formatINRFromLakhs(totals.pendingApproval)} pending approval
          </p>
        </div>

        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-4">
          <p className="text-[11.5px] font-medium text-[#5F6B7A]">Total Disbursed</p>
          <p className="font-mono-num text-[20px] font-semibold text-[#0F6B5C] mt-1 tracking-tight">
            {formatINRFromLakhs(totals.disbursed)}
          </p>
          <p className="text-[11px] text-[#64748B] mt-1">Mock entries recorded</p>
        </div>

        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-4">
          <p className="text-[11.5px] font-medium text-[#5F6B7A]">Pending Disbursement</p>
          <p className="font-mono-num text-[20px] font-semibold text-[#B45309] mt-1 tracking-tight">
            {formatINRFromLakhs(totals.pendingDisbursement)}
          </p>
          <p className="text-[11px] text-[#64748B] mt-1">Outstanding balance</p>
        </div>

        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-4">
          <p className="text-[11.5px] font-medium text-[#5F6B7A]">Beneficiaries</p>
          <p className="font-mono-num text-[20px] font-semibold text-[#0B1524] mt-1 tracking-tight">
            {totals.beneficiaries}
          </p>
          <p className="text-[11px] text-[#64748B] mt-1">
            {totals.recordsCount === totals.beneficiaries
              ? 'Unique landowners'
              : `Across ${totals.recordsCount} parcels`}
          </p>
        </div>

        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-4">
          <p className="text-[11.5px] font-medium text-[#5F6B7A]">Payment Completion</p>
          <p className="font-mono-num text-[20px] font-semibold text-[#0F6B5C] mt-1 tracking-tight">
            {totals.completionPct.toFixed(1)}%
          </p>
          <div className="mt-2 h-1.5 w-full bg-[#ECECE8] rounded-[2px] overflow-hidden">
            <div
              className="h-full bg-[#0F6B5C] transition-all duration-300"
              style={{ width: `${totals.completionPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Charts & Status Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white border border-[#0B1524]/10 rounded-lg p-5 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[15.5px] font-bold text-[#0B1524] tracking-tight">
                Assessed, Approved &amp; Disbursed by District (₹ Cr)
              </h2>
              <p className="text-[12px] text-[#5F6B7A] mt-0.5">
                Aggregate comparison across scoped landowner records.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-[#5F6B7A]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#CBD5E1]" />
                Assessed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#2563EB]" />
                Approved
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#0F6B5C]" />
                Disbursed
              </span>
            </div>
          </div>
          <div className="h-[220px] w-full mt-4 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={districtBars} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(11,21,36,0.06)" vertical={false} />
                <XAxis
                  dataKey="district"
                  tick={{ fill: '#5F6B7A', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#5F6B7A', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={<ChartTooltip unit="₹ Cr" />}
                  cursor={{ fill: 'rgba(11,21,36,0.03)' }}
                />
                <Bar
                  dataKey="assessedCr"
                  name="Assessed"
                  fill="#CBD5E1"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="approvedCr"
                  name="Approved"
                  fill="#2563EB"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="disbursedCr"
                  name="Disbursed"
                  fill="#0F6B5C"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#0B1524]/10 rounded-lg p-5">
          <div className="flex items-start justify-between gap-2 mb-3.5">
            <div>
              <h2 className="font-display text-[15.5px] font-bold text-[#0B1524] tracking-tight">
                Payment Status Breakdown
              </h2>
              <p className="text-[12px] text-[#5F6B7A] mt-0.5">
                Click any status to filter the compensation table below.
              </p>
            </div>
            {statusFilter !== 'All' && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('All');
                  setPage(1);
                }}
                className="text-[11.5px] font-medium text-[#0F6B5C] hover:underline whitespace-nowrap"
              >
                Show all
              </button>
            )}
          </div>
          <div className="space-y-2.5">
            {statusDistribution.map(({ stage, count, amountLakhs, pct, meta }) => {
              const isActive = statusFilter === stage;
              return (
                <button
                  key={stage}
                  type="button"
                  onClick={() => {
                    setStatusFilter(isActive ? 'All' : stage);
                    setPage(1);
                  }}
                  className={`w-full text-left px-2.5 py-2 rounded-md border transition-colors ${
                    isActive
                      ? 'border-[#0B1524]/25 bg-[#F5F5F2]'
                      : 'border-transparent hover:bg-[#FAFAF8] hover:border-[#0B1524]/8'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[12.5px]">
                    <StatusText label={stage} color={meta.color} />
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono-num text-[11.5px] text-[#5F6B7A]">
                        {formatINRFromLakhs(amountLakhs)}
                      </span>
                      <span className="font-mono-num text-[12px] font-semibold text-[#0B1524] w-5 text-right">
                        {count}
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full bg-[#ECECE8] rounded-[2px] overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: meta.color }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-[#0B1524]/10 rounded-lg p-3 flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search beneficiary, parcel ID, Khasra, village, or mock reference..."
            className="w-full pl-8 pr-3 py-1.5 text-[13px] bg-[#FAFAF8] border border-[#0B1524]/10 rounded-md focus:outline-none focus:border-[#0F6B5C]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={districtFilter}
            onChange={(e) => {
              setDistrictFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by district"
            className="px-2.5 py-1.5 text-[12.5px] bg-[#FAFAF8] border border-[#0B1524]/10 rounded-md text-[#0B1524] focus:border-[#0F6B5C]"
          >
            <option value="All">All Districts</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'All' | PaymentStageStatus);
              setPage(1);
            }}
            aria-label="Filter by payment status"
            className="px-2.5 py-1.5 text-[12.5px] bg-[#FAFAF8] border border-[#0B1524]/10 rounded-md text-[#0B1524] focus:border-[#0F6B5C]"
          >
            <option value="All">All Payment Statuses</option>
            {PAYMENT_STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12.5px] font-medium text-[#5A6577] hover:text-[#0B1524] rounded-md hover:bg-[#F1F1EE] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Compensation Ledger Table */}
      {filteredAndSorted.length === 0 ? (
        <EmptyState
          title="No compensation records match"
          description="Try clearing your search query or adjusting the district and payment status filters."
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
        <div className="bg-white border border-[#0B1524]/10 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#0B1524]/8 bg-[#FAFAF8]">
                  <SortableTh
                    label="Parcel ID"
                    sortKey="parcelCode"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                  />
                  <SortableTh
                    label="Beneficiary"
                    sortKey="ownerName"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                  />
                  <SortableTh
                    label="Assessed"
                    sortKey="totalAssessedLakhs"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                    align="right"
                  />
                  <SortableTh
                    label="Approved"
                    sortKey="approvedLakhs"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                    align="right"
                  />
                  <SortableTh
                    label="Disbursed"
                    sortKey="disbursedLakhs"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                    align="right"
                  />
                  <SortableTh
                    label="Outstanding"
                    sortKey="outstandingLakhs"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                    align="right"
                  />
                  <SortableTh
                    label="Payment Status"
                    sortKey="paymentStage"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                  />
                  <SortableTh
                    label="Ref & Date"
                    sortKey="paymentDate"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                  />
                  <th className="py-2.5 px-4 whitespace-nowrap text-right text-[11.5px] font-semibold tracking-[0.01em] text-[#5F6B7A]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0B1524]/6 text-[13px]">
                {paginatedRows.map((row) => {
                  const {
                    rec,
                    approvedLakhs,
                    outstandingLakhs,
                    paymentStage,
                    paymentDateDisplay,
                  } = row;
                  const meta = PAYMENT_STAGE_META[paymentStage];
                  return (
                    <tr
                      key={rec.id}
                      onClick={() => openBeneficiaryDrawer(rec)}
                      className="hover:bg-[#F7F7F4] transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono-num text-[12px] font-medium text-[#0B1524] whitespace-nowrap">
                        {rec.parcelCode}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-medium text-[#0B1524]">{rec.ownerName}</p>
                        <p className="text-[11.5px] text-[#5F6B7A]">
                          {rec.village}, {rec.district}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono-num text-right text-[#0B1524] font-medium whitespace-nowrap">
                        {formatINRFromLakhs(rec.totalAssessedLakhs)}
                      </td>
                      <td className="py-3 px-4 font-mono-num text-right text-[#2563EB] whitespace-nowrap">
                        {formatINRFromLakhs(approvedLakhs)}
                      </td>
                      <td className="py-3 px-4 font-mono-num text-right font-semibold text-[#0F6B5C] whitespace-nowrap">
                        {formatINRFromLakhs(rec.disbursedLakhs)}
                      </td>
                      <td className="py-3 px-4 font-mono-num text-right text-[#B45309] whitespace-nowrap">
                        {formatINRFromLakhs(outstandingLakhs)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusText label={paymentStage} color={meta.color} />
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-mono-num text-[11.5px] text-[#334155]">
                          {rec.paymentRef}
                        </p>
                        <p className="text-[11px] text-[#64748B] font-mono-num">
                          {paymentDateDisplay}
                        </p>
                      </td>
                      <td
                        className="py-3 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openBeneficiaryDrawer(rec)}
                            title="View beneficiary profile"
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-medium text-[#0B1524] bg-white border border-[#0B1524]/12 rounded-md hover:bg-[#F5F5F2] transition-colors"
                          >
                            <User className="w-3 h-3" />
                            Profile
                          </button>
                          {canManage && outstandingLakhs > 0.01 && (
                            <button
                              type="button"
                              onClick={() => openDisburseModal(rec)}
                              title="Record mock disbursement"
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-semibold bg-[#0B1524] text-white rounded-md hover:bg-[#152338] transition-colors"
                            >
                              <IndianRupee className="w-3 h-3" />
                              Disburse
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDownloadReceipt(rec)}
                            title="Download demo receipt"
                            aria-label={`Download demo receipt for ${rec.ownerName}`}
                            className="inline-flex items-center justify-center p-1.5 text-[#475569] bg-white border border-[#0B1524]/12 rounded-md hover:text-[#0B1524] hover:bg-[#F5F5F2] transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <PaginationBar
            totalItems={filteredAndSorted.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            itemLabel="records"
          />
        </div>
      )}

      {/* Beneficiary Profile Drawer */}
      <Drawer
        open={selectedRow !== null}
        onClose={() => setSelectedId(null)}
        title={selectedRow ? selectedRow.rec.ownerName : 'Beneficiary Profile'}
        subtitle={
          selectedRow
            ? `${selectedRow.rec.parcelCode} · ${selectedRow.rec.village}, ${selectedRow.rec.district}`
            : ''
        }
      >
        {selectedRow && (() => {
          const {
            rec,
            parcel,
            paymentStage,
            approvedLakhs,
            pendingApprovalLakhs,
            outstandingLakhs,
            paymentDateDisplay,
            transactions,
          } = selectedRow;
          const meta = PAYMENT_STAGE_META[paymentStage];
          const completion =
            rec.totalAssessedLakhs > 0
              ? Math.min(100, (rec.disbursedLakhs / rec.totalAssessedLakhs) * 100)
              : 0;
          const verifColor = parcel ? VERIFICATION_COLOR[parcel.verificationStatus].dot : '#64748B';

          return (
            <div className="space-y-5">
              {/* Top Action & Status Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-md border border-[#0B1524]/10 bg-[#FAFAF8]">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#64748B] font-medium">
                    Current Payment Status
                  </p>
                  <div className="mt-1">
                    <StatusText label={paymentStage} color={meta.color} />
                  </div>
                  <p className="text-[11.5px] text-[#5F6B7A] mt-1">{meta.description}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadReceipt(rec)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold bg-[#0B1524] text-white rounded-md hover:bg-[#152338] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Demo Receipt
                  </button>
                  {parcel && (
                    <Link
                      to={`/app/map?parcel=${encodeURIComponent(parcel.id)}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium bg-white border border-[#0B1524]/12 rounded-md text-[#0B1524] hover:bg-[#F1F1EE] transition-colors"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      GIS Map
                    </Link>
                  )}
                </div>
              </div>

              {/* Land Parcel Information */}
              <section className="space-y-2.5">
                <h4 className="font-display text-[13.5px] font-bold text-[#0B1524]">
                  Land Parcel Information
                </h4>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 p-4 rounded-md border border-[#0B1524]/10 bg-white text-[12.5px]">
                  <div>
                    <p className="text-[11px] text-[#64748B]">Parcel ID</p>
                    <p className="font-mono-num font-medium text-[#0B1524] mt-0.5">{rec.parcelCode}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B]">Khasra / Khata No.</p>
                    <p className="font-mono-num font-medium text-[#0B1524] mt-0.5">
                      {parcel ? `${parcel.khasraNo} / ${parcel.khataNo}` : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B]">Survey No.</p>
                    <p className="font-mono-num font-medium text-[#0B1524] mt-0.5">
                      {parcel?.surveyNo || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B]">Total Area</p>
                    <p className="font-mono-num font-medium text-[#0B1524] mt-0.5">
                      {parcel
                        ? `${formatHectares(parcel.areaHectares)} (${haToSqm(parcel.areaHectares)} m²)`
                        : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B]">Village / Tehsil</p>
                    <p className="font-medium text-[#0B1524] mt-0.5">
                      {rec.village}
                      {parcel?.tehsil ? `, ${parcel.tehsil}` : ''}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B]">District / State</p>
                    <p className="font-medium text-[#0B1524] mt-0.5">
                      {rec.district}, {parcel?.state || 'Uttar Pradesh'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B]">Land Classification</p>
                    <p className="font-medium text-[#0B1524] mt-0.5">
                      {parcel?.classification || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B]">Title Verification</p>
                    <div className="mt-0.5">
                      {parcel ? (
                        <StatusText label={parcel.verificationStatus} color={verifColor} />
                      ) : (
                        '—'
                      )}
                    </div>
                  </div>
                  <div className="col-span-2 pt-2 border-t border-[#0B1524]/6 flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-[#64748B]">Co-owners</p>
                      <p className="font-medium text-[#0B1524] mt-0.5">
                        {parcel && parcel.coOwners.length > 0 ? parcel.coOwners.join(', ') : 'None listed'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-[#64748B]">Masked Contact</p>
                      <p className="font-mono-num text-[#334155] mt-0.5">
                        {parcel?.ownerPhoneMasked || '—'}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Land Valuation & Compensation Breakdown */}
              <section className="space-y-2.5">
                <h4 className="font-display text-[13.5px] font-bold text-[#0B1524]">
                  Land Valuation &amp; Award Summary
                </h4>
                <div className="rounded-md border border-[#0B1524]/10 bg-white overflow-hidden">
                  <div className="divide-y divide-[#0B1524]/6 text-[12.5px]">
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-[#5F6B7A]">Circle Rate Reference (Demo)</span>
                      <span className="font-mono-num font-medium text-[#0B1524]">
                        {formatINRFromLakhs(
                          rec.circleRatePerHaLakhs ?? parcel?.circleRatePerHaLakhs ?? 0
                        )}{' '}
                        / ha
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-[#5F6B7A]">Base Land Valuation</span>
                      <span className="font-mono-num font-medium text-[#0B1524]">
                        {formatINRFromLakhs(rec.baseValueLakhs)}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-[#5F6B7A]">Solatium / Statutory Multiplier (Demo)</span>
                      <span className="font-mono-num font-medium text-[#0B1524]">
                        {formatINRFromLakhs(rec.solatiumLakhs)}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-[#5F6B7A]">Structure &amp; Asset Bonus</span>
                      <span className="font-mono-num font-medium text-[#0B1524]">
                        {formatINRFromLakhs(rec.structureBonusLakhs)}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5 bg-[#FAFAF8] font-semibold">
                      <span className="text-[#0B1524]">Total Assessed Compensation</span>
                      <span className="font-mono-num text-[#0B1524]">
                        {formatINRFromLakhs(rec.totalAssessedLakhs)}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-[#5F6B7A]">Approved Amount</span>
                      <span className="font-mono-num font-semibold text-[#2563EB]">
                        {formatINRFromLakhs(approvedLakhs)}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-[#5F6B7A]">Pending Approval</span>
                      <span className="font-mono-num font-medium text-[#64748B]">
                        {formatINRFromLakhs(pendingApprovalLakhs)}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-[#5F6B7A]">Disbursed to Date (Mock)</span>
                      <span className="font-mono-num font-semibold text-[#0F6B5C]">
                        {formatINRFromLakhs(rec.disbursedLakhs)}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-[#5F6B7A]">Outstanding Compensation</span>
                      <span className="font-mono-num font-semibold text-[#B45309]">
                        {formatINRFromLakhs(outstandingLakhs)}
                      </span>
                    </div>
                  </div>
                  <div className="px-4 py-3 bg-[#FAFAF8] border-t border-[#0B1524]/8 space-y-1.5">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="text-[#5F6B7A]">
                        Payment Completion · Last date:{' '}
                        <span className="font-mono-num text-[#0B1524]">{paymentDateDisplay}</span>
                      </span>
                      <span className="font-mono-num font-semibold text-[#0F6B5C]">
                        {completion.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#ECECE8] rounded-[2px] overflow-hidden">
                      <div
                        className="h-full bg-[#0F6B5C] transition-all duration-300"
                        style={{ width: `${completion}%` }}
                      />
                    </div>
                    {rec.valuationBasis && (
                      <p className="text-[11px] text-[#64748B] pt-1">{rec.valuationBasis}</p>
                    )}
                  </div>
                </div>
              </section>

              {/* Authorized Officer Controls */}
              {canManage && (
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display text-[13.5px] font-bold text-[#0B1524]">
                      Update Payment Status (Demo)
                    </h4>
                    {outstandingLakhs > 0.01 && (
                      <button
                        type="button"
                        onClick={() => openDisburseModal(rec)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-semibold bg-[#0F6B5C] text-white rounded-md hover:bg-[#0B5448] transition-colors"
                      >
                        <IndianRupee className="w-3 h-3" />
                        Record Mock Disbursement
                      </button>
                    )}
                  </div>
                  <form
                    onSubmit={handleStageUpdate}
                    className="p-3.5 rounded-md border border-[#0B1524]/10 bg-[#FAFAF8] space-y-2.5"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-[#5F6B7A] mb-1">
                          Payment Status
                        </label>
                        <select
                          value={stageSelect}
                          onChange={(e) => setStageSelect(e.target.value as PaymentStageStatus)}
                          className="w-full px-2.5 py-1.5 text-[12.5px] bg-white border border-[#0B1524]/12 rounded-md text-[#0B1524]"
                        >
                          {PAYMENT_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#5F6B7A] mb-1">
                          Remarks (optional)
                        </label>
                        <input
                          type="text"
                          value={stageNote}
                          onChange={(e) => setStageNote(e.target.value)}
                          placeholder="Reason or reference note..."
                          className="w-full px-2.5 py-1.5 text-[12.5px] bg-white border border-[#0B1524]/12 rounded-md text-[#0B1524]"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 text-[12px] font-semibold bg-[#0B1524] text-white rounded-md hover:bg-[#152338] transition-colors"
                      >
                        Save Status Update
                      </button>
                    </div>
                  </form>
                </section>
              )}

              {/* Payment History Timeline */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-[13.5px] font-bold text-[#0B1524]">
                    Payment History Timeline
                  </h4>
                  <span className="font-mono-num text-[11px] text-[#64748B]">
                    {transactions.length} {transactions.length === 1 ? 'entry' : 'entries'}
                  </span>
                </div>

                {transactions.length === 0 ? (
                  <div className="p-4 rounded-md border border-[#0B1524]/10 bg-[#FAFAF8] text-[12.5px] text-[#5F6B7A] flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#94A3B8]" />
                    No transactions recorded yet for this parcel.
                  </div>
                ) : (
                  <ol className="relative border-l border-[#0B1524]/12 ml-2 space-y-4 pl-5">
                    {transactions.map((tx) => {
                      const txMeta = PAYMENT_STAGE_META[tx.status];
                      return (
                        <li key={tx.id} className="relative">
                          <span
                            className="absolute -left-[25px] top-1.5 w-2.5 h-2.5 rounded-[2px] border-2 border-white"
                            style={{ backgroundColor: txMeta.color }}
                            aria-hidden="true"
                          />
                          <div className="p-3 rounded-md border border-[#0B1524]/10 bg-white space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <StatusText label={tx.status} color={txMeta.color} />
                              <span className="font-mono-num text-[11px] text-[#64748B]">
                                {tx.date}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <span className="font-mono-num text-[13px] font-semibold text-[#0B1524]">
                                {tx.amountLakhs > 0 ? formatINRFromLakhs(tx.amountLakhs) : 'Status entry'}
                              </span>
                              <span className="font-mono-num text-[11px] text-[#475569]">
                                Ref: {tx.referenceNo}
                              </span>
                            </div>
                            <p className="text-[12px] text-[#475569] leading-snug">{tx.note}</p>
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#0B1524]/6">
                              <span className="text-[11px] text-[#64748B]">
                                Recorded by {tx.recordedBy}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDownloadReceipt(rec, tx)}
                                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#0F6B5C] hover:underline"
                              >
                                <FileText className="w-3 h-3" />
                                Download Receipt
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>

              <div className="flex items-start gap-2 p-3 rounded-md bg-[#FFFBEB] border border-[#FDE68A] text-[11.5px] text-[#92400E]">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B45309]" />
                <span>
                  Demo receipt and timeline entries are stored locally in your browser and do not
                  represent real banking or government treasury disbursements.
                </span>
              </div>
            </div>
          );
        })()}
      </Drawer>

      {/* Mock Disbursement Modal */}
      <Modal
        open={disburseTarget !== null}
        onClose={() => setDisburseTarget(null)}
        title="Record Mock Disbursement"
        subtitle={
          disburseTarget ? `${disburseTarget.parcelCode} · ${disburseTarget.ownerName}` : ''
        }
      >
        {disburseTarget && (
          <form onSubmit={handleDisburse} className="space-y-4">
            <div className="p-3 bg-[#FFFBEB] border border-[#FDE68A] rounded-md text-[12px] text-[#92400E]">
              Simulated entry only. No real bank transfer or payment gateway request will be made.
            </div>
            <div className="p-3.5 bg-[#FAFAF8] border border-[#0B1524]/8 rounded-md text-[13px] flex justify-between">
              <span className="text-[#475569]">Outstanding balance</span>
              <span className="font-mono-num font-bold text-[#0B1524]">
                {formatINRFromLakhs(getOutstandingLakhs(disburseTarget))}
              </span>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">
                Mock Release Amount (₹ Lakhs)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max={getOutstandingLakhs(disburseTarget)}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full px-3 py-2 text-[13px] font-mono-num border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
                required
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">
                Mock Transaction Reference
              </label>
              <input
                type="text"
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
                className="w-full px-3 py-2 text-[13px] font-mono-num border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
                required
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">
                Note (optional)
              </label>
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="e.g., Tranche 2 mock settlement"
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
              />
            </div>
            <div className="pt-2 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDisburseTarget(null)}
                className="px-4 py-2 text-[13px] font-medium text-[#475569] hover:text-[#0B1524] rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-[13px] font-semibold bg-[#0F6B5C] text-white rounded-md hover:bg-[#0B5448]"
              >
                Record Mock Entry
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
