import {
  CompensationRecord,
  CompensationTransaction,
  LandParcel,
  PaymentStageStatus,
} from '../types/bhusetu';
import { formatHectares, formatINRFromLakhs } from './format';

export const PAYMENT_STAGES: PaymentStageStatus[] = [
  'Assessment Pending',
  'Under Review',
  'Approved',
  'Payment Processing',
  'Disbursed',
  'On Hold',
];

export const PAYMENT_STAGE_META: Record<
  PaymentStageStatus,
  { color: string; bgSoft: string; borderSoft: string; description: string }
> = {
  'Assessment Pending': {
    color: '#64748B',
    bgSoft: '#F8FAFC',
    borderSoft: 'rgba(100, 116, 139, 0.28)',
    description: 'Initial land valuation and entitlement sheet awaiting calculation.',
  },
  'Under Review': {
    color: '#7C3AED',
    bgSoft: '#F5F3FF',
    borderSoft: 'rgba(124, 58, 237, 0.28)',
    description: 'Award dossier under verification by valuation committee / LAO.',
  },
  Approved: {
    color: '#2563EB',
    bgSoft: '#EFF6FF',
    borderSoft: 'rgba(37, 99, 235, 0.28)',
    description: 'Compensation award administratively approved and queued for payout.',
  },
  'Payment Processing': {
    color: '#B45309',
    bgSoft: '#FFFBEB',
    borderSoft: 'rgba(180, 83, 9, 0.28)',
    description: 'Mock tranche initiated or partial settlement in progress.',
  },
  Disbursed: {
    color: '#0F6B5C',
    bgSoft: '#ECF5F3',
    borderSoft: 'rgba(15, 107, 92, 0.3)',
    description: 'Full illustrative compensation amount recorded as disbursed.',
  },
  'On Hold': {
    color: '#B91C1C',
    bgSoft: '#FEF2F2',
    borderSoft: 'rgba(185, 28, 28, 0.28)',
    description: 'Held due to objection, dispute, or pending beneficiary documentation.',
  },
};

export const getNormalizedPaymentStage = (rec: CompensationRecord): PaymentStageStatus => {
  if (rec.paymentStage) return rec.paymentStage;
  switch (rec.status) {
    case 'Not Assessed':
      return 'Assessment Pending';
    case 'Under Assessment':
      return 'Under Review';
    case 'Approved':
      return 'Approved';
    case 'Partially Disbursed':
      return 'Payment Processing';
    case 'Disbursed':
      return 'Disbursed';
    default:
      return 'Under Review';
  }
};

export const getApprovedAmountLakhs = (rec: CompensationRecord): number => {
  if (typeof rec.approvedLakhs === 'number') return rec.approvedLakhs;
  const stage = getNormalizedPaymentStage(rec);
  if (stage === 'Approved' || stage === 'Payment Processing' || stage === 'Disbursed') {
    return rec.totalAssessedLakhs;
  }
  return 0;
};

export const getPendingApprovalLakhs = (rec: CompensationRecord): number => {
  const approved = getApprovedAmountLakhs(rec);
  return Math.max(0, Number((rec.totalAssessedLakhs - approved).toFixed(1)));
};

export const getOutstandingLakhs = (rec: CompensationRecord): number => {
  return Math.max(0, Number((rec.totalAssessedLakhs - rec.disbursedLakhs).toFixed(1)));
};

export const getPaymentDateDisplay = (rec: CompensationRecord): string => {
  if (rec.paymentDate) return rec.paymentDate;
  if (rec.disbursedLakhs > 0) return rec.awardDate !== 'Pending Award' ? rec.awardDate : '—';
  return '—';
};

export const getNormalizedTransactions = (rec: CompensationRecord): CompensationTransaction[] => {
  if (rec.transactions && rec.transactions.length > 0) return rec.transactions;
  const items: CompensationTransaction[] = [];
  const stage = getNormalizedPaymentStage(rec);
  if (rec.disbursedLakhs > 0) {
    items.push({
      id: `TX-${rec.id}-DISB`,
      date: rec.paymentDate || (rec.awardDate !== 'Pending Award' ? rec.awardDate : '2026-12-10'),
      amountLakhs: rec.disbursedLakhs,
      referenceNo: rec.paymentRef || 'DEMO-REF-NA',
      status: stage === 'Disbursed' ? 'Disbursed' : 'Payment Processing',
      note: 'Illustrative demo settlement recorded in ledger.',
      recordedBy: 'District Treasury (Demo)',
    });
  }
  if (getApprovedAmountLakhs(rec) > 0 && rec.awardDate !== 'Pending Award') {
    items.push({
      id: `TX-${rec.id}-APPR`,
      date: rec.awardDate,
      amountLakhs: getApprovedAmountLakhs(rec),
      referenceNo: `AWD-${rec.id}`,
      status: 'Approved',
      note: 'Award approved under demo administrative workflow.',
      recordedBy: 'Special LAO (Demo)',
    });
  }
  return items;
};

export const mapPaymentStageToLegacyStatus = (
  stage: PaymentStageStatus,
  disbursedLakhs: number,
  totalAssessedLakhs: number
): CompensationRecord['status'] => {
  if (stage === 'Disbursed' || (totalAssessedLakhs > 0 && disbursedLakhs >= totalAssessedLakhs - 0.01)) {
    return 'Disbursed';
  }
  if (stage === 'Payment Processing' && disbursedLakhs > 0) {
    return 'Partially Disbursed';
  }
  if (stage === 'Approved' || stage === 'Payment Processing') {
    return 'Approved';
  }
  if (stage === 'Assessment Pending') {
    return 'Not Assessed';
  }
  return 'Under Assessment';
};

export const downloadDemoReceipt = (
  rec: CompensationRecord,
  parcel?: LandParcel,
  tx?: CompensationTransaction
) => {
  const stage = getNormalizedPaymentStage(rec);
  const approved = getApprovedAmountLakhs(rec);
  const pendingApproval = getPendingApprovalLakhs(rec);
  const outstanding = getOutstandingLakhs(rec);
  const receiptId = tx ? tx.id : `RCPT-${rec.id}-${Date.now().toString().slice(-4)}`;
  const refNo = tx ? tx.referenceNo : rec.paymentRef;
  const dateStr = tx ? tx.date : getPaymentDateDisplay(rec);
  const txAmount = tx ? formatINRFromLakhs(tx.amountLakhs) : formatINRFromLakhs(rec.disbursedLakhs);

  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>BhuSetu Demo Receipt — ${escapeHtml(rec.parcelCode)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #F5F5F2; color: #0B1524; padding: 36px 20px; }
    .sheet { max-width: 720px; margin: 0 auto; background: #fff; border: 1px solid #D8DCE3; border-radius: 8px; overflow: hidden; }
    .banner { background: #FFFBEB; border-bottom: 1px solid #FDE68A; color: #92400E; padding: 10px 24px; font-size: 12px; font-weight: 600; text-align: center; }
    .header { padding: 24px 28px; border-bottom: 1px solid #E5E7EB; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
    .brand { font-size: 20px; font-weight: 800; letter-spacing: -0.02em; }
    .sub { font-size: 12px; color: #5F6B7A; margin-top: 2px; }
    .meta { text-align: right; font-size: 12px; color: #475569; font-family: ui-monospace, monospace; }
    .body { padding: 24px 28px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 24px; font-size: 13px; margin-bottom: 24px; }
    .label { font-size: 11px; color: #64748B; text-transform: uppercase; letter-spacing: 0.04em; }
    .val { font-weight: 600; margin-top: 2px; }
    .mono { font-family: ui-monospace, monospace; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th, td { padding: 10px 12px; border-bottom: 1px solid #E5E7EB; text-align: left; }
    th { background: #FAFAF8; font-size: 11px; color: #5F6B7A; text-transform: uppercase; letter-spacing: 0.04em; }
    td.right, th.right { text-align: right; }
    .total td { font-weight: 700; background: #FAFAF8; border-top: 2px solid #0B1524; }
    .highlight { color: #0F6B5C; }
    .footer { padding: 18px 28px; background: #FAFAF8; border-top: 1px solid #E5E7EB; font-size: 11px; color: #64748B; line-height: 1.5; }
    @media print { body { background: #fff; padding: 0; } .sheet { border: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="banner">DEMO RECEIPT — ILLUSTRATIVE MOCK RECORD ONLY. NO REAL PAYMENT OR BANK TRANSFER HAS OCCURRED.</div>
    <div class="header">
      <div>
        <div class="brand">BhuSetu</div>
        <div class="sub">National Land Acquisition &amp; Management System (Prototype)</div>
      </div>
      <div class="meta">
        <div><strong>Receipt:</strong> ${escapeHtml(receiptId)}</div>
        <div><strong>Date:</strong> ${escapeHtml(dateStr)}</div>
        <div><strong>Status:</strong> ${escapeHtml(tx ? tx.status : stage)}</div>
      </div>
    </div>
    <div class="body">
      <div class="grid">
        <div><div class="label">Beneficiary / Landowner</div><div class="val">${escapeHtml(rec.ownerName)}</div></div>
        <div><div class="label">Parcel ID</div><div class="val mono">${escapeHtml(rec.parcelCode)}</div></div>
        <div><div class="label">Location</div><div class="val">${escapeHtml(rec.village)}, ${escapeHtml(parcel?.tehsil || 'District Tehsil')}, ${escapeHtml(rec.district)}, ${escapeHtml(parcel?.state || 'Uttar Pradesh')}</div></div>
        <div><div class="label">Khasra / Khata / Area</div><div class="val mono">${escapeHtml(parcel?.khasraNo || '—')} / ${escapeHtml(parcel?.khataNo || '—')} (${parcel ? formatHectares(parcel.areaHectares) : '—'})</div></div>
        <div><div class="label">Transaction Reference (Mock)</div><div class="val mono">${escapeHtml(refNo)}</div></div>
        <div><div class="label">Receipt Amount</div><div class="val mono highlight">${escapeHtml(txAmount)}</div></div>
      </div>

      <div class="label">Compensation Valuation Summary (Illustrative)</div>
      <table>
        <thead>
          <tr><th>Component</th><th class="right">Amount (INR)</th></tr>
        </thead>
        <tbody>
          <tr><td>Base Land Valuation</td><td class="right mono">${escapeHtml(formatINRFromLakhs(rec.baseValueLakhs))}</td></tr>
          <tr><td>Solatium / Statutory Multiplier (Demo)</td><td class="right mono">${escapeHtml(formatINRFromLakhs(rec.solatiumLakhs))}</td></tr>
          <tr><td>Structure &amp; Asset Bonus</td><td class="right mono">${escapeHtml(formatINRFromLakhs(rec.structureBonusLakhs))}</td></tr>
          <tr class="total"><td>Total Assessed Compensation</td><td class="right mono">${escapeHtml(formatINRFromLakhs(rec.totalAssessedLakhs))}</td></tr>
          <tr><td>Approved Amount</td><td class="right mono">${escapeHtml(formatINRFromLakhs(approved))}</td></tr>
          <tr><td>Pending Approval</td><td class="right mono">${escapeHtml(formatINRFromLakhs(pendingApproval))}</td></tr>
          <tr><td>Total Disbursed to Date (Mock)</td><td class="right mono highlight">${escapeHtml(formatINRFromLakhs(rec.disbursedLakhs))}</td></tr>
          <tr><td>Outstanding Balance</td><td class="right mono">${escapeHtml(formatINRFromLakhs(outstanding))}</td></tr>
        </tbody>
      </table>
    </div>
    <div class="footer">
      Generated locally on ${escapeHtml(new Date().toISOString().slice(0, 19).replace('T', ' '))} UTC inside the BhuSetu hackathon demonstration app.
      This receipt does not represent any verified legal award, government treasury document, or actual banking transfer.
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.setAttribute('download', `bhusetu-demo-receipt-${rec.parcelCode.toLowerCase()}.html`);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
