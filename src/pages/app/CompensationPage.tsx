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
import { useTheme } from '../../context/ThemeContext';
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
  DataTable,
  DataTableColumn,
  RowActionItem,
  StatusBadge,
} from '../../components/shared/DataTable';
import { SortDirection } from '../../components/shared/DataTableParts';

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
  const { isDark } = useTheme();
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
            className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-medium bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export Ledger CSV
          </button>
        }
      />

      {/* Mock transactions disclosure */}
      <div className="flex items-start gap-2.5 px-3.5 py-2 rounded-[6px] bg-[#FEFCE8] border border-[#FDE68A]/80 text-[12px] text-[#854D0E]">
        <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B45309] dark:text-[#FBBF24]" />
        <p>
          <span className="font-semibold">Mock transactions only:</span> All amounts,{' '}
          <span className="font-mono-num">MOCK-TXN-*</span> references, and downloadable receipts are
          illustrative prototype data. No banking or payment systems are connected, and no actual
          compensation has been transferred.
        </p>
      </div>

      {/* Unified hairline KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-px bg-[#0B1524]/8 dark:bg-slate-200/10 border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] overflow-hidden">
        <div className="bg-white dark:bg-[#111A26] p-4">
          <p className="text-[11px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Total Assessed</p>
          <p className="font-mono-num text-[18px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 tracking-tight tabular-nums">
            {formatINRFromLakhs(totals.assessed)}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">{totals.recordsCount} award records</p>
        </div>

        <div className="bg-white dark:bg-[#111A26] p-4">
          <p className="text-[11px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Total Approved</p>
          <p className="font-mono-num text-[18px] font-semibold text-[#2563EB] dark:text-[#60A5FA] mt-1 tracking-tight tabular-nums">
            {formatINRFromLakhs(totals.approved)}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5 font-mono-num">
            {formatINRFromLakhs(totals.pendingApproval)} pending approval
          </p>
        </div>

        <div className="bg-white dark:bg-[#111A26] p-4">
          <p className="text-[11px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Total Disbursed</p>
          <p className="font-mono-num text-[18px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE] mt-1 tracking-tight tabular-nums">
            {formatINRFromLakhs(totals.disbursed)}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">Mock entries recorded</p>
        </div>

        <div className="bg-white dark:bg-[#111A26] p-4">
          <p className="text-[11px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Pending Disbursement</p>
          <p className="font-mono-num text-[18px] font-semibold text-[#B45309] dark:text-[#FBBF24] mt-1 tracking-tight tabular-nums">
            {formatINRFromLakhs(totals.pendingDisbursement)}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">Outstanding balance</p>
        </div>

        <div className="bg-white dark:bg-[#111A26] p-4">
          <p className="text-[11px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Beneficiaries</p>
          <p className="font-mono-num text-[18px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 tracking-tight tabular-nums">
            {totals.beneficiaries}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">
            {totals.recordsCount === totals.beneficiaries
              ? 'Unique landowners'
              : `Across ${totals.recordsCount} parcels`}
          </p>
        </div>

        <div className="bg-white dark:bg-[#111A26] p-4">
          <p className="text-[11px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Payment Completion</p>
          <p className="font-mono-num text-[18px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE] mt-1 tracking-tight tabular-nums">
            {totals.completionPct.toFixed(1)}%
          </p>
          <div className="mt-2 h-1.5 w-full bg-[#ECECE8] dark:bg-[#1E2E42] rounded-[2px] overflow-hidden">
            <div
              className="h-full bg-[#0F6B5C] transition-all duration-300"
              style={{ width: `${totals.completionPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Charts & Status Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-4 sm:p-5 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] tracking-tight">
                Assessed, Approved &amp; Disbursed by District (₹ Cr)
              </h2>
              <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE] mt-0.5">
                Aggregate comparison across scoped landowner records.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-[#5F6875] dark:text-[#8F9CAE]">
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
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? 'rgba(226,232,240,0.08)' : 'rgba(11,21,36,0.06)'}
                  vertical={false}
                />
                <XAxis
                  dataKey="district"
                  tick={{ fill: isDark ? '#8F9CAE' : '#5F6875', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: isDark ? '#8F9CAE' : '#5F6875', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={<ChartTooltip unit="₹ Cr" />}
                  cursor={{ fill: isDark ? 'rgba(226,232,240,0.05)' : 'rgba(11,21,36,0.03)' }}
                />
                <Bar
                  dataKey="assessedCr"
                  name="Assessed"
                  fill={isDark ? '#475569' : '#CBD5E1'}
                  radius={[3, 3, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="approvedCr"
                  name="Approved"
                  fill={isDark ? '#60A5FA' : '#2563EB'}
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

        <div className="lg:col-span-5 bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2 mb-3.5">
            <div>
              <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] tracking-tight">
                Payment Status Breakdown
              </h2>
              <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE] mt-0.5">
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
                className="text-[11.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:underline whitespace-nowrap"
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
                  className={`w-full text-left px-2.5 py-2 rounded-[4px] border transition-colors ${
                    isActive
                      ? 'border-[#0B1524]/25 dark:border-slate-200/26 bg-[#F4F4F1] dark:bg-[#162231]'
                      : 'border-transparent hover:bg-[#FAFAF8] dark:hover:bg-[#162231] hover:border-[#0B1524]/8'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[12.5px]">
                    <StatusText label={stage} color={meta.color} />
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono-num text-[11.5px] text-[#5F6875] dark:text-[#8F9CAE]">
                        {formatINRFromLakhs(amountLakhs)}
                      </span>
                      <span className="font-mono-num text-[12px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] w-5 text-right">
                        {count}
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full bg-[#ECECE8] dark:bg-[#1E2E42] rounded-[2px] overflow-hidden">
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

      {/* Compensation Ledger Table */}
      <DataTable
        data={filteredAndSorted}
        rowKey={(row) => row.rec.id}
        searchValue={query}
        onSearchChange={(q) => {
          setQuery(q);
          setPage(1);
        }}
        searchPlaceholder="Search beneficiary, parcel ID, Khasra, village, or reference…"
        filters={
          <>
            <select
              value={districtFilter}
              onChange={(e) => {
                setDistrictFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by district"
              className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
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
              className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
            >
              <option value="All">All Payment Statuses</option>
              {PAYMENT_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </>
        }
        hasActiveFilters={hasFilters}
        onResetFilters={resetFilters}
        defaultSortKey="parcelCode"
        defaultSortDir="asc"
        selectable
        exportFileName="bhusetu-compensation-ledger.csv"
        itemLabel="records"
        activeRowKey={selectedRow?.rec.id || null}
        onRowClick={(row) => openBeneficiaryDrawer(row.rec)}
        emptyTitle="No compensation records match"
        emptyDescription="Try clearing your search query or adjusting the district and payment status filters."
        columns={
          [
            {
              id: 'parcelCode',
              label: 'Parcel ID',
              sortable: true,
              hideable: false,
              sortValue: (row) => row.rec.parcelCode,
              exportValue: (row) => row.rec.parcelCode,
              render: (row) => (
                <span className="font-mono-num text-[12px] font-medium text-[#0B1524] dark:text-[#EDF1F5] whitespace-nowrap">
                  {row.rec.parcelCode}
                </span>
              ),
            },
            {
              id: 'ownerName',
              label: 'Beneficiary',
              sortable: true,
              sortValue: (row) => row.rec.ownerName,
              exportValue: (row) => `${row.rec.ownerName} (${row.rec.village}, ${row.rec.district})`,
              render: (row) => (
                <div className="whitespace-nowrap">
                  <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5]">{row.rec.ownerName}</p>
                  <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">
                    {row.rec.village}, {row.rec.district}
                  </p>
                </div>
              ),
            },
            {
              id: 'totalAssessedLakhs',
              label: 'Assessed',
              align: 'right',
              sortable: true,
              sortValue: (row) => row.rec.totalAssessedLakhs,
              exportValue: (row) => row.rec.totalAssessedLakhs,
              render: (row) => (
                <span className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5] font-medium whitespace-nowrap">
                  {formatINRFromLakhs(row.rec.totalAssessedLakhs)}
                </span>
              ),
            },
            {
              id: 'approvedLakhs',
              label: 'Approved',
              align: 'right',
              sortable: true,
              sortValue: (row) => row.approvedLakhs,
              exportValue: (row) => row.approvedLakhs,
              render: (row) => (
                <span className="font-mono-num text-[#2563EB] dark:text-[#60A5FA] whitespace-nowrap">
                  {formatINRFromLakhs(row.approvedLakhs)}
                </span>
              ),
            },
            {
              id: 'disbursedLakhs',
              label: 'Disbursed',
              align: 'right',
              sortable: true,
              sortValue: (row) => row.rec.disbursedLakhs,
              exportValue: (row) => row.rec.disbursedLakhs,
              render: (row) => (
                <span className="font-mono-num font-semibold text-[#0F6B5C] dark:text-[#4CC4AE] whitespace-nowrap">
                  {formatINRFromLakhs(row.rec.disbursedLakhs)}
                </span>
              ),
            },
            {
              id: 'outstandingLakhs',
              label: 'Outstanding',
              align: 'right',
              sortable: true,
              sortValue: (row) => row.outstandingLakhs,
              exportValue: (row) => row.outstandingLakhs,
              render: (row) => (
                <span className="font-mono-num text-[#B45309] dark:text-[#FBBF24] whitespace-nowrap">
                  {formatINRFromLakhs(row.outstandingLakhs)}
                </span>
              ),
            },
            {
              id: 'paymentStage',
              label: 'Payment Status',
              sortable: true,
              sortValue: (row) => row.paymentStage,
              exportValue: (row) => row.paymentStage,
              render: (row) => (
                <StatusBadge
                  label={row.paymentStage}
                  color={PAYMENT_STAGE_META[row.paymentStage].color}
                />
              ),
            },
            {
              id: 'paymentDate',
              label: 'Ref & Date',
              sortable: true,
              sortValue: (row) => row.paymentDateDisplay,
              exportValue: (row) => `${row.rec.paymentRef} (${row.paymentDateDisplay})`,
              render: (row) => (
                <div className="whitespace-nowrap">
                  <p className="font-mono-num text-[11.5px] text-[#334155] dark:text-[#C5D0DD]">
                    {row.rec.paymentRef}
                  </p>
                  <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E] font-mono-num">
                    {row.paymentDateDisplay}
                  </p>
                </div>
              ),
            },
          ] as DataTableColumn<(typeof filteredAndSorted)[number]>[]
        }
        rowActions={(row): RowActionItem[] => [
          {
            label: 'View beneficiary profile',
            onSelect: () => openBeneficiaryDrawer(row.rec),
          },
          {
            label: 'Record disbursement',
            tone: 'accent',
            hidden: !canManage || row.outstandingLakhs <= 0.01,
            onSelect: () => openDisburseModal(row.rec),
          },
          {
            label: 'Download receipt',
            dividerBefore: true,
            onSelect: () => handleDownloadReceipt(row.rec),
          },
        ]}
      />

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
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-[4px] border border-[#0B1524]/9 dark:border-slate-200/10 bg-[#FAFAF8] dark:bg-[#141F2E]">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#64748B] dark:text-[#8C99AB] font-medium">
                    Current Payment Status
                  </p>
                  <div className="mt-1">
                    <StatusText label={paymentStage} color={meta.color} />
                  </div>
                  <p className="text-[11.5px] text-[#5F6875] dark:text-[#8F9CAE] mt-1">{meta.description}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadReceipt(rec)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#152338] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Demo Receipt
                  </button>
                  {parcel && (
                    <Link
                      to={`/app/map?parcel=${encodeURIComponent(parcel.id)}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F1F1EE] dark:hover:bg-[#1E2E42] transition-colors"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      GIS Map
                    </Link>
                  )}
                </div>
              </div>

              {/* Land Parcel Information */}
              <section className="space-y-2.5">
                <h4 className="font-display text-[13.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                  Land Parcel Information
                </h4>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 p-4 rounded-[4px] border border-[#0B1524]/9 dark:border-slate-200/10 bg-white dark:bg-[#111A26] text-[12.5px]">
                  <div>
                    <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB]">Parcel ID</p>
                    <p className="font-mono-num font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">{rec.parcelCode}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB]">Khasra / Khata No.</p>
                    <p className="font-mono-num font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                      {parcel ? `${parcel.khasraNo} / ${parcel.khataNo}` : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB]">Survey No.</p>
                    <p className="font-mono-num font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                      {parcel?.surveyNo || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB]">Total Area</p>
                    <p className="font-mono-num font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                      {parcel
                        ? `${formatHectares(parcel.areaHectares)} (${haToSqm(parcel.areaHectares)} m²)`
                        : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB]">Village / Tehsil</p>
                    <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                      {rec.village}
                      {parcel?.tehsil ? `, ${parcel.tehsil}` : ''}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB]">District / State</p>
                    <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                      {rec.district}, {parcel?.state || 'Uttar Pradesh'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB]">Land Classification</p>
                    <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                      {parcel?.classification || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB]">Title Verification</p>
                    <div className="mt-0.5">
                      {parcel ? (
                        <StatusText label={parcel.verificationStatus} color={verifColor} />
                      ) : (
                        '—'
                      )}
                    </div>
                  </div>
                  <div className="col-span-2 pt-2 border-t border-[#0B1524]/6 dark:border-slate-200/8 flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB]">Co-owners</p>
                      <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                        {parcel && parcel.coOwners.length > 0 ? parcel.coOwners.join(', ') : 'None listed'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB]">Masked Contact</p>
                      <p className="font-mono-num text-[#334155] dark:text-[#C5D0DD] mt-0.5">
                        {parcel?.ownerPhoneMasked || '—'}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Land Valuation & Compensation Breakdown */}
              <section className="space-y-2.5">
                <h4 className="font-display text-[13.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                  Land Valuation &amp; Award Summary
                </h4>
                <div className="rounded-[4px] border border-[#0B1524]/9 dark:border-slate-200/10 bg-white dark:bg-[#111A26] overflow-hidden">
                  <div className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8 text-[12.5px]">
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-[#5F6875] dark:text-[#8F9CAE]">Circle Rate Reference (Demo)</span>
                      <span className="font-mono-num font-medium text-[#0B1524] dark:text-[#EDF1F5]">
                        {formatINRFromLakhs(
                          rec.circleRatePerHaLakhs ?? parcel?.circleRatePerHaLakhs ?? 0
                        )}{' '}
                        / ha
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-[#5F6875] dark:text-[#8F9CAE]">Base Land Valuation</span>
                      <span className="font-mono-num font-medium text-[#0B1524] dark:text-[#EDF1F5]">
                        {formatINRFromLakhs(rec.baseValueLakhs)}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-[#5F6875] dark:text-[#8F9CAE]">Solatium / Statutory Multiplier (Demo)</span>
                      <span className="font-mono-num font-medium text-[#0B1524] dark:text-[#EDF1F5]">
                        {formatINRFromLakhs(rec.solatiumLakhs)}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-[#5F6875] dark:text-[#8F9CAE]">Structure &amp; Asset Bonus</span>
                      <span className="font-mono-num font-medium text-[#0B1524] dark:text-[#EDF1F5]">
                        {formatINRFromLakhs(rec.structureBonusLakhs)}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5 bg-[#FAFAF8] dark:bg-[#141F2E] font-semibold">
                      <span className="text-[#0B1524] dark:text-[#EDF1F5]">Total Assessed Compensation</span>
                      <span className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5]">
                        {formatINRFromLakhs(rec.totalAssessedLakhs)}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-[#5F6875] dark:text-[#8F9CAE]">Approved Amount</span>
                      <span className="font-mono-num font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                        {formatINRFromLakhs(approvedLakhs)}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-[#5F6875] dark:text-[#8F9CAE]">Pending Approval</span>
                      <span className="font-mono-num font-medium text-[#64748B] dark:text-[#8C99AB]">
                        {formatINRFromLakhs(pendingApprovalLakhs)}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-[#5F6875] dark:text-[#8F9CAE]">Disbursed to Date (Mock)</span>
                      <span className="font-mono-num font-semibold text-[#0F6B5C] dark:text-[#4CC4AE]">
                        {formatINRFromLakhs(rec.disbursedLakhs)}
                      </span>
                    </div>
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-[#5F6875] dark:text-[#8F9CAE]">Outstanding Compensation</span>
                      <span className="font-mono-num font-semibold text-[#B45309] dark:text-[#FBBF24]">
                        {formatINRFromLakhs(outstandingLakhs)}
                      </span>
                    </div>
                  </div>
                  <div className="px-4 py-3 bg-[#FAFAF8] dark:bg-[#141F2E] border-t border-[#0B1524]/8 dark:border-slate-200/9 space-y-1.5">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="text-[#5F6875] dark:text-[#8F9CAE]">
                        Payment Completion · Last date:{' '}
                        <span className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5]">{paymentDateDisplay}</span>
                      </span>
                      <span className="font-mono-num font-semibold text-[#0F6B5C] dark:text-[#4CC4AE]">
                        {completion.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#ECECE8] dark:bg-[#1E2E42] rounded-[2px] overflow-hidden">
                      <div
                        className="h-full bg-[#0F6B5C] transition-all duration-300"
                        style={{ width: `${completion}%` }}
                      />
                    </div>
                    {rec.valuationBasis && (
                      <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] pt-1">{rec.valuationBasis}</p>
                    )}
                  </div>
                </div>
              </section>

              {/* Authorized Officer Controls */}
              {canManage && (
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display text-[13.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                      Update Payment Status (Demo)
                    </h4>
                    {outstandingLakhs > 0.01 && (
                      <button
                        type="button"
                        onClick={() => openDisburseModal(rec)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-semibold bg-[#0F6B5C] text-white rounded-[4px] hover:bg-[#0B5448] transition-colors"
                      >
                        <IndianRupee className="w-3 h-3" />
                        Record Mock Disbursement
                      </button>
                    )}
                  </div>
                  <form
                    onSubmit={handleStageUpdate}
                    className="p-3.5 rounded-[4px] border border-[#0B1524]/9 dark:border-slate-200/10 bg-[#FAFAF8] dark:bg-[#141F2E] space-y-2.5"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-[#5F6875] dark:text-[#8F9CAE] mb-1">
                          Payment Status
                        </label>
                        <select
                          value={stageSelect}
                          onChange={(e) => setStageSelect(e.target.value as PaymentStageStatus)}
                          className="w-full px-2.5 py-1.5 text-[12.5px] bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5]"
                        >
                          {PAYMENT_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#5F6875] dark:text-[#8F9CAE] mb-1">
                          Remarks (optional)
                        </label>
                        <input
                          type="text"
                          value={stageNote}
                          onChange={(e) => setStageNote(e.target.value)}
                          placeholder="Reason or reference note..."
                          className="w-full px-2.5 py-1.5 text-[12.5px] bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5]"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 text-[12px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#152338] transition-colors"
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
                  <h4 className="font-display text-[13.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                    Payment History Timeline
                  </h4>
                  <span className="font-mono-num text-[11px] text-[#64748B] dark:text-[#8C99AB]">
                    {transactions.length} {transactions.length === 1 ? 'entry' : 'entries'}
                  </span>
                </div>

                {transactions.length === 0 ? (
                  <div className="p-4 rounded-[4px] border border-[#0B1524]/9 dark:border-slate-200/10 bg-[#FAFAF8] dark:bg-[#141F2E] text-[12.5px] text-[#5F6875] dark:text-[#8F9CAE] flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#94A3B8]" />
                    No transactions recorded yet for this parcel.
                  </div>
                ) : (
                  <ol className="relative border-l border-[#0B1524]/12 dark:border-slate-200/14 ml-2 space-y-4 pl-5">
                    {transactions.map((tx) => {
                      const txMeta = PAYMENT_STAGE_META[tx.status];
                      return (
                        <li key={tx.id} className="relative">
                          <span
                            className="absolute -left-[25px] top-1.5 w-2.5 h-2.5 rounded-[2px] border-2 border-white"
                            style={{ backgroundColor: txMeta.color }}
                            aria-hidden="true"
                          />
                          <div className="p-3 rounded-[4px] border border-[#0B1524]/9 dark:border-slate-200/10 bg-white dark:bg-[#111A26] space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <StatusText label={tx.status} color={txMeta.color} />
                              <span className="font-mono-num text-[11px] text-[#64748B] dark:text-[#8C99AB]">
                                {tx.date}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <span className="font-mono-num text-[13px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                                {tx.amountLakhs > 0 ? formatINRFromLakhs(tx.amountLakhs) : 'Status entry'}
                              </span>
                              <span className="font-mono-num text-[11px] text-[#475569] dark:text-[#9DA9B9]">
                                Ref: {tx.referenceNo}
                              </span>
                            </div>
                            <p className="text-[12px] text-[#475569] dark:text-[#9DA9B9] leading-snug">{tx.note}</p>
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#0B1524]/6 dark:border-slate-200/8">
                              <span className="text-[11px] text-[#64748B] dark:text-[#8C99AB]">
                                Recorded by {tx.recordedBy}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDownloadReceipt(rec, tx)}
                                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:underline"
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

              <div className="flex items-start gap-2 p-3 rounded-[4px] bg-[#FFFBEB] dark:bg-[#2A2213] border border-[#FDE68A] text-[11.5px] text-[#92400E] dark:text-[#FCD34D]">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B45309] dark:text-[#FBBF24]" />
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
            <div className="p-3 bg-[#FFFBEB] dark:bg-[#2A2213] border border-[#FDE68A] rounded-[4px] text-[12px] text-[#92400E] dark:text-[#FCD34D]">
              Simulated entry only. No real bank transfer or payment gateway request will be made.
            </div>
            <div className="p-3.5 bg-[#FAFAF8] dark:bg-[#141F2E] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] text-[13px] flex justify-between">
              <span className="text-[#475569] dark:text-[#9DA9B9]">Outstanding balance</span>
              <span className="font-mono-num font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                {formatINRFromLakhs(getOutstandingLakhs(disburseTarget))}
              </span>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
                Mock Release Amount (₹ Lakhs)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max={getOutstandingLakhs(disburseTarget)}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full px-3 py-2 text-[13px] font-mono-num border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
                required
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
                Mock Transaction Reference
              </label>
              <input
                type="text"
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
                className="w-full px-3 py-2 text-[13px] font-mono-num border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
                required
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
                Note (optional)
              </label>
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="e.g., Tranche 2 mock settlement"
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              />
            </div>
            <div className="pt-2 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDisburseTarget(null)}
                className="px-4 py-2 text-[13px] font-medium text-[#475569] dark:text-[#9DA9B9] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] rounded-[4px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-[13px] font-semibold bg-[#0F6B5C] text-white rounded-[4px] hover:bg-[#0B5448]"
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
