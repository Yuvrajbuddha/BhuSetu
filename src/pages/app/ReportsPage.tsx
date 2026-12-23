import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { PROGRESS_TIMELINE_DATA } from '../../data/demoData';
import { downloadCSV, formatINRFromLakhs } from '../../utils/format';

export const ReportsPage: React.FC = () => {
  const { parcels, grievances, compensations } = useBhuSetu();

  const districtStats = useMemo(() => {
    const map = new Map<string, { district: string; parcels: number; areaHa: number; disbursedCr: number }>();
    parcels.forEach((p) => {
      const curr = map.get(p.district) || { district: p.district, parcels: 0, areaHa: 0, disbursedCr: 0 };
      curr.parcels += 1;
      curr.areaHa += p.areaHectares;
      curr.disbursedCr += p.disbursedAmountLakhs / 100;
      map.set(p.district, curr);
    });
    return Array.from(map.values()).map((d) => ({
      ...d,
      areaHa: Number(d.areaHa.toFixed(2)),
      disbursedCr: Number(d.disbursedCr.toFixed(2)),
    }));
  }, [parcels]);

  const exportSummary = () => {
    downloadCSV(
      'bhusetu-executive-summary-demo.csv',
      ['District', 'Mapped Parcels', 'Total Area (ha)', 'Disbursed (INR Cr, Demo)'],
      districtStats.map((d) => [d.district, d.parcels, d.areaHa, d.disbursedCr])
    );
  };

  const totalArea = parcels.reduce((s, p) => s + p.areaHectares, 0);
  const totalDisbursed = compensations.reduce((s, c) => s + c.disbursedLakhs, 0);
  const resolvedCount = grievances.filter((g) => g.status === 'Resolved').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[#0B1524]">
            Reports & Analytics
          </h1>
          <p className="text-[13.5px] text-[#5A6577] mt-0.5">
            Live aggregations computed from the active Uttar Pradesh demo dataset.
          </p>
        </div>
        <button
          type="button"
          onClick={exportSummary}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold bg-[#0B1524] text-white rounded-lg hover:bg-[#142238] whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          Export District Brief CSV
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#0B1524]/8 rounded-xl p-5">
          <p className="text-[12.5px] text-[#5A6577]">Total Mapped Land Area</p>
          <p className="font-mono-num text-[24px] font-bold text-[#0B1524] mt-1">{totalArea.toFixed(2)} ha</p>
        </div>
        <div className="bg-white border border-[#0B1524]/8 rounded-xl p-5">
          <p className="text-[12.5px] text-[#5A6577]">Cumulative Disbursement (Demo)</p>
          <p className="font-mono-num text-[24px] font-bold text-[#0F6B5C] mt-1">
            {formatINRFromLakhs(totalDisbursed)}
          </p>
        </div>
        <div className="bg-white border border-[#0B1524]/8 rounded-xl p-5">
          <p className="text-[12.5px] text-[#5A6577]">Grievance Resolution Ratio</p>
          <p className="font-mono-num text-[24px] font-bold text-[#0B1524] mt-1">
            {resolvedCount} / {grievances.length} resolved
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#0B1524]/8 rounded-xl p-5 sm:p-6">
          <h2 className="font-display text-[16px] font-bold text-[#0B1524]">
            Cumulative Disbursement Trend (₹ Cr, Demo)
          </h2>
          <div className="h-[260px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={PROGRESS_TIMELINE_DATA} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(11,21,36,0.06)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#5A6577', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#5A6577', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1524',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#FAF9F6',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="disbursedCr"
                  name="Disbursed (₹ Cr)"
                  stroke="#0F6B5C"
                  strokeWidth={2.4}
                  dot={{ r: 3, fill: '#0F6B5C' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#0B1524]/8 rounded-xl p-5 sm:p-6">
          <h2 className="font-display text-[16px] font-bold text-[#0B1524]">
            District Parcel Volume & Area (ha)
          </h2>
          <div className="h-[260px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={districtStats} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(11,21,36,0.06)" vertical={false} />
                <XAxis dataKey="district" tick={{ fill: '#5A6577', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#5A6577', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1524',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#FAF9F6',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="parcels" name="Parcels" fill="#0B1524" radius={[5, 5, 0, 0]} maxBarSize={48} />
                <Bar dataKey="areaHa" name="Area (ha)" fill="#0F6B5C" radius={[5, 5, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
