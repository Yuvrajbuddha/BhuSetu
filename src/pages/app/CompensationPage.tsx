import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, IndianRupee } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { CompensationRecord } from '../../types/bhusetu';
import { COMPENSATION_COLOR, downloadCSV, formatINRFromLakhs } from '../../utils/format';
import { Modal, StatusText } from '../../components/shared/Primitives';

export const CompensationPage: React.FC = () => {
  const { compensations, role, recordDisbursement } = useBhuSetu();
  const [disburseTarget, setDisburseTarget] = useState<CompensationRecord | null>(null);
  const [amountInput, setAmountInput] = useState('');
  const [refInput, setRefInput] = useState('');

  const scoped = useMemo(
    () =>
      role === 'citizen'
        ? compensations.filter((c) => c.ownerName === 'Ramesh Chandra Verma' || c.village === 'Atrauli')
        : compensations,
    [compensations, role]
  );

  const totals = useMemo(() => {
    const assessed = scoped.reduce((s, c) => s + c.totalAssessedLakhs, 0);
    const disbursed = scoped.reduce((s, c) => s + c.disbursedLakhs, 0);
    return { assessed, disbursed, pending: Math.max(0, assessed - disbursed) };
  }, [scoped]);

  const districtBars = useMemo(() => {
    const map = new Map<string, { district: string; assessedCr: number; disbursedCr: number }>();
    scoped.forEach((c) => {
      const curr = map.get(c.district) || { district: c.district, assessedCr: 0, disbursedCr: 0 };
      curr.assessedCr += c.totalAssessedLakhs / 100;
      curr.disbursedCr += c.disbursedLakhs / 100;
      map.set(c.district, curr);
    });
    return Array.from(map.values()).map((d) => ({
      ...d,
      assessedCr: Number(d.assessedCr.toFixed(2)),
      disbursedCr: Number(d.disbursedCr.toFixed(2)),
    }));
  }, [scoped]);

  const openDisburseModal = (rec: CompensationRecord) => {
    const remaining = Math.max(0, rec.totalAssessedLakhs - rec.disbursedLakhs);
    setDisburseTarget(rec);
    setAmountInput(remaining.toFixed(1));
    setRefInput(`DEMO-NEFT-${Math.floor(910000 + Math.random() * 80000)}`);
  };

  const handleDisburse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!disburseTarget) return;
    const amt = Number(amountInput);
    if (!amt || amt <= 0) return;
    recordDisbursement(disburseTarget.id, amt, refInput.trim() || 'DEMO-NEFT-REF');
    setDisburseTarget(null);
  };

  const handleExport = () => {
    downloadCSV(
      'bhusetu-compensation-demo.csv',
      ['Parcel ID', 'Owner', 'District', 'Base (L)', 'Solatium (L)', 'Structure (L)', 'Total (L)', 'Disbursed (L)', 'Status', 'Payment Ref'],
      scoped.map((c) => [
        c.parcelCode,
        c.ownerName,
        c.district,
        c.baseValueLakhs,
        c.solatiumLakhs,
        c.structureBonusLakhs,
        c.totalAssessedLakhs,
        c.disbursedLakhs,
        c.status,
        c.paymentRef,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[#0B1524]">
            Compensation Management
          </h1>
          <p className="text-[13.5px] text-[#5A6577] mt-0.5">
            Illustrative DEMO award breakdowns and disbursement tracking. Not verified legal or treasury calculations.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium bg-white border border-[#0B1524]/12 rounded-lg text-[#0B1524] hover:bg-[#FAF9F6] whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          Export Ledger CSV
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#0B1524]/8 rounded-xl p-5">
          <p className="text-[12.5px] text-[#5A6577]">Total Assessed (Demo)</p>
          <p className="font-mono-num text-[24px] font-bold text-[#0B1524] mt-1">
            {formatINRFromLakhs(totals.assessed)}
          </p>
        </div>
        <div className="bg-white border border-[#0B1524]/8 rounded-xl p-5">
          <p className="text-[12.5px] text-[#5A6577]">Total Disbursed (Demo)</p>
          <p className="font-mono-num text-[24px] font-bold text-[#0F6B5C] mt-1">
            {formatINRFromLakhs(totals.disbursed)}
          </p>
        </div>
        <div className="bg-white border border-[#0B1524]/8 rounded-xl p-5">
          <p className="text-[12.5px] text-[#5A6577]">Remaining Balance</p>
          <p className="font-mono-num text-[24px] font-bold text-[#B45309] mt-1">
            {formatINRFromLakhs(totals.pending)}
          </p>
        </div>
      </div>

      {/* District Chart */}
      <div className="bg-white border border-[#0B1524]/8 rounded-xl p-5 sm:p-6">
        <h2 className="font-display text-[16px] font-bold text-[#0B1524]">
          Assessed vs. Disbursed by District (₹ Cr, Demo)
        </h2>
        <div className="h-[220px] w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={districtBars} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(11,21,36,0.06)" vertical={false} />
              <XAxis dataKey="district" tick={{ fill: '#5A6577', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#5A6577', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0B1524',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#FAF9F6',
                  fontSize: '12.5px',
                }}
              />
              <Bar dataKey="assessedCr" name="Assessed (₹ Cr)" fill="#CBD5E1" radius={[5, 5, 0, 0]} maxBarSize={56} />
              <Bar dataKey="disbursedCr" name="Disbursed (₹ Cr)" fill="#0F6B5C" radius={[5, 5, 0, 0]} maxBarSize={56} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white border border-[#0B1524]/8 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#0B1524]/8 bg-[#FAF9F6] text-[12px] font-semibold text-[#5A6577]">
                <th className="py-3 px-4 whitespace-nowrap">Parcel ID</th>
                <th className="py-3 px-4 whitespace-nowrap">Landowner</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">Base + Solatium</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">Structure</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">Total Award</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">Disbursed</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                {(role === 'admin' || role === 'officer') && (
                  <th className="py-3 px-4 whitespace-nowrap text-right">Action</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0B1524]/6 text-[13px]">
              {scoped.map((rec) => {
                const remaining = Math.max(0, rec.totalAssessedLakhs - rec.disbursedLakhs);
                return (
                  <tr key={rec.id} className="hover:bg-[#FAF9F6] transition-colors">
                    <td className="py-3 px-4 font-mono-num text-[12px] font-medium text-[#0B1524] whitespace-nowrap">
                      {rec.parcelCode}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="font-medium text-[#0B1524]">{rec.ownerName}</p>
                      <p className="text-[11.5px] text-[#5A6577]">{rec.village}, {rec.district}</p>
                    </td>
                    <td className="py-3 px-4 font-mono-num text-right text-[#475569] whitespace-nowrap">
                      {formatINRFromLakhs(rec.baseValueLakhs + rec.solatiumLakhs)}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-right text-[#475569] whitespace-nowrap">
                      {formatINRFromLakhs(rec.structureBonusLakhs)}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-right font-semibold text-[#0B1524] whitespace-nowrap">
                      {formatINRFromLakhs(rec.totalAssessedLakhs)}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-right font-semibold text-[#0F6B5C] whitespace-nowrap">
                      {formatINRFromLakhs(rec.disbursedLakhs)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusText label={rec.status} color={COMPENSATION_COLOR[rec.status].dot} />
                    </td>
                    {(role === 'admin' || role === 'officer') && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {remaining > 0.01 ? (
                          <button
                            type="button"
                            onClick={() => openDisburseModal(rec)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[12px] font-semibold bg-[#0B1524] text-white rounded-md hover:bg-[#142238] transition-colors"
                          >
                            <IndianRupee className="w-3 h-3" />
                            Disburse
                          </button>
                        ) : (
                          <span className="text-[12px] text-[#5A6577]">Settled</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Disbursement Modal */}
      <Modal
        open={disburseTarget !== null}
        onClose={() => setDisburseTarget(null)}
        title="Record Demo Disbursement"
        subtitle={
          disburseTarget
            ? `${disburseTarget.parcelCode} · ${disburseTarget.ownerName}`
            : ''
        }
      >
        {disburseTarget && (
          <form onSubmit={handleDisburse} className="space-y-4">
            <div className="p-3.5 bg-[#FAF9F6] border border-[#0B1524]/8 rounded-lg text-[13px] flex justify-between">
              <span className="text-[#475569]">Pending balance</span>
              <span className="font-mono-num font-bold text-[#0B1524]">
                {formatINRFromLakhs(Math.max(0, disburseTarget.totalAssessedLakhs - disburseTarget.disbursedLakhs))}
              </span>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">
                Release Amount (₹ Lakhs, illustrative)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max={disburseTarget.totalAssessedLakhs - disburseTarget.disbursedLakhs}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full px-3 py-2 text-[13.5px] font-mono-num border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
                required
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">
                Demo Payment Reference
              </label>
              <input
                type="text"
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
                className="w-full px-3 py-2 text-[13.5px] font-mono-num border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
                required
              />
            </div>
            <div className="pt-2 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDisburseTarget(null)}
                className="px-4 py-2 text-[13px] font-medium text-[#475569]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-[13px] font-semibold bg-[#0F6B5C] text-white rounded-lg hover:bg-[#0B5448]"
              >
                Confirm Release
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
