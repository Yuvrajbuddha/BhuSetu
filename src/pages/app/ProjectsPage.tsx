import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Plus } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { AcquisitionProject } from '../../types/bhusetu';
import { formatINRFromCr } from '../../utils/format';
import { Modal, StatusText } from '../../components/shared/Primitives';

export const ProjectsPage: React.FC = () => {
  const { projects, role, addProject } = useBhuSetu();
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    agency: 'UP Corridor Development Authority (Demo)',
    district: 'Lucknow',
    sector: 'Highway Corridor' as AcquisitionProject['sector'],
    totalParcelsTarget: '45',
    areaRequiredHa: '32',
    budgetAllocatedCr: '95',
    targetCompletion: 'Dec 2028',
    summary: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.summary.trim()) return;
    addProject({
      title: form.title.trim(),
      agency: form.agency.trim(),
      district: form.district,
      sector: form.sector,
      totalParcelsTarget: Number(form.totalParcelsTarget) || 30,
      areaRequiredHa: Number(form.areaRequiredHa) || 25,
      budgetAllocatedCr: Number(form.budgetAllocatedCr) || 80,
      targetCompletion: form.targetCompletion.trim() || 'Dec 2028',
      summary: form.summary.trim(),
    });
    setModalOpen(false);
    setForm({ ...form, title: '', summary: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[#0B1524]">
            Acquisition Projects
          </h1>
          <p className="text-[13.5px] text-[#5A6577] mt-0.5">
            Track corridor land requirements, acquired hectares, and illustrative budget utilization across districts.
          </p>
        </div>
        {(role === 'admin' || role === 'agency' || role === 'officer') && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold bg-[#0B1524] text-[#FAF9F6] rounded-lg hover:bg-[#142238] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Submit Land Requirement
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {projects.map((proj) => {
          const pct = Math.min(100, Math.round((proj.areaAcquiredHa / proj.areaRequiredHa) * 100));
          const budgetPct = Math.min(100, Math.round((proj.budgetDisbursedCr / proj.budgetAllocatedCr) * 100));
          const statusColor =
            proj.status === 'Active' ? '#0F6B5C' : proj.status === 'Assessment' ? '#B45309' : '#1E40AF';

          return (
            <div
              key={proj.id}
              className="bg-white border border-[#0B1524]/8 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-mono-num text-[12px] text-[#5A6577]">
                      {proj.code} · {proj.sector}
                    </p>
                    <h2 className="font-display text-[19px] font-bold text-[#0B1524] mt-1">{proj.title}</h2>
                  </div>
                  <StatusText label={proj.status} color={statusColor} />
                </div>
                <p className="text-[13.5px] leading-[1.6] text-[#475569] mt-3">{proj.summary}</p>
                <p className="text-[12.5px] text-[#5A6577] mt-2">
                  {proj.agency} · {proj.districts.join(', ')}, {proj.state}
                </p>
              </div>

              <div className="space-y-4 pt-4 border-t border-[#0B1524]/8">
                <div>
                  <div className="flex justify-between text-[12.5px] mb-1.5">
                    <span className="text-[#475569]">Area Acquired</span>
                    <span className="font-mono-num font-medium text-[#0B1524]">
                      {proj.areaAcquiredHa.toFixed(1)} / {proj.areaRequiredHa.toFixed(1)} ha ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#EAE8E1] rounded-full overflow-hidden">
                    <div className="h-full bg-[#0F6B5C] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[12.5px] mb-1.5">
                    <span className="text-[#475569]">Budget Disbursed (Demo)</span>
                    <span className="font-mono-num font-medium text-[#0B1524]">
                      {formatINRFromCr(proj.budgetDisbursedCr)} / {formatINRFromCr(proj.budgetAllocatedCr)} ({budgetPct}%)
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#EAE8E1] rounded-full overflow-hidden">
                    <div className="h-full bg-[#0B1524] rounded-full" style={{ width: `${budgetPct}%` }} />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 text-[12.5px]">
                  <span className="text-[#5A6577]">
                    Target: <strong className="text-[#0B1524] font-medium">{proj.targetCompletion}</strong> ·{' '}
                    {proj.totalParcelsTarget} parcels
                  </span>
                  <Link
                    to="/app/map"
                    className="inline-flex items-center gap-1 font-semibold text-[#0F6B5C] hover:text-[#0B5448]"
                  >
                    Corridor map
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Submit New Land Requirement"
        subtitle="Creates a demo corridor proposal visible to district officers and administrators."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#334155] mb-1">Project Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
              placeholder="e.g. Bakshi Ka Talab Logistics Spur"
              className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">District</label>
              <select
                value={form.district}
                onChange={(e) => setForm((s) => ({ ...s, district: e.target.value }))}
                className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              >
                <option value="Lucknow">Lucknow</option>
                <option value="Gorakhpur">Gorakhpur</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Sector</label>
              <select
                value={form.sector}
                onChange={(e) =>
                  setForm((s) => ({ ...s, sector: e.target.value as AcquisitionProject['sector'] }))
                }
                className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              >
                <option value="Highway Corridor">Highway Corridor</option>
                <option value="Industrial Park">Industrial Park</option>
                <option value="Rail Expansion">Rail Expansion</option>
                <option value="Multi-Modal Hub">Multi-Modal Hub</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Parcels</label>
              <input
                type="number"
                value={form.totalParcelsTarget}
                onChange={(e) => setForm((s) => ({ ...s, totalParcelsTarget: e.target.value }))}
                className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Area (ha)</label>
              <input
                type="number"
                value={form.areaRequiredHa}
                onChange={(e) => setForm((s) => ({ ...s, areaRequiredHa: e.target.value }))}
                className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Budget (₹ Cr)</label>
              <input
                type="number"
                value={form.budgetAllocatedCr}
                onChange={(e) => setForm((s) => ({ ...s, budgetAllocatedCr: e.target.value }))}
                className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#334155] mb-1">Scope Summary</label>
            <textarea
              rows={3}
              value={form.summary}
              onChange={(e) => setForm((s) => ({ ...s, summary: e.target.value }))}
              placeholder="Outline corridor objectives and affected tehsils."
              className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6] resize-none"
              required
            />
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-[13px] font-medium text-[#475569]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold bg-[#0B1524] text-white rounded-lg hover:bg-[#142238]"
            >
              Submit Proposal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
