import { AcquisitionStatus, CompensationStatus, GrievanceStatus, VerificationStatus } from '../types/bhusetu';

export const formatINRFromLakhs = (lakhs: number): string => {
  if (lakhs >= 100) {
    return `₹${(lakhs / 100).toFixed(2)} Cr`;
  }
  return `₹${lakhs.toFixed(1)} L`;
};

export const formatINRFromCr = (cr: number): string => `₹${cr.toFixed(1)} Cr`;

export const formatHectares = (ha: number): string => `${ha.toFixed(2)} ha`;

export const haToSqm = (ha: number): string => Math.round(ha * 10000).toLocaleString('en-IN');

export const STATUS_COLORS: Record<
  AcquisitionStatus,
  { stroke: string; fill: string; text: string; bgSoft: string }
> = {
  Identified: { stroke: '#475569', fill: '#94A3B8', text: '#334155', bgSoft: '#F1F5F9' },
  'Under Verification': { stroke: '#1E40AF', fill: '#3B82F6', text: '#1E3A8A', bgSoft: '#EFF6FF' },
  Notified: { stroke: '#1D4ED8', fill: '#60A5FA', text: '#1E40AF', bgSoft: '#EFF6FF' },
  'Under Assessment': { stroke: '#B45309', fill: '#F59E0B', text: '#92400E', bgSoft: '#FFFBEB' },
  'Compensation Approved': { stroke: '#0D9488', fill: '#2DD4BF', text: '#115E59', bgSoft: '#F0FDFA' },
  Disbursed: { stroke: '#0F6B5C', fill: '#14806E', text: '#0B5448', bgSoft: '#ECF5F3' },
  Acquired: { stroke: '#0B5448', fill: '#0F6B5C', text: '#0B5448', bgSoft: '#E6F2EF' },
  Disputed: { stroke: '#B91C1C', fill: '#EF4444', text: '#991B1B', bgSoft: '#FEF2F2' },
};

export const VERIFICATION_COLOR: Record<VerificationStatus, { dot: string; text: string }> = {
  Pending: { dot: '#B45309', text: '#92400E' },
  Verified: { dot: '#0F6B5C', text: '#0B5448' },
  'Clarification Needed': { dot: '#1E40AF', text: '#1E3A8A' },
  Disputed: { dot: '#B91C1C', text: '#991B1B' },
};

export const COMPENSATION_COLOR: Record<CompensationStatus, { dot: string; text: string }> = {
  'Not Assessed': { dot: '#64748B', text: '#475569' },
  'Under Assessment': { dot: '#B45309', text: '#92400E' },
  Approved: { dot: '#0D9488', text: '#115E59' },
  'Partially Disbursed': { dot: '#1E40AF', text: '#1E3A8A' },
  Disbursed: { dot: '#0F6B5C', text: '#0B5448' },
};

export const GRIEVANCE_COLOR: Record<GrievanceStatus, { dot: string; text: string }> = {
  Open: { dot: '#B91C1C', text: '#991B1B' },
  'In Review': { dot: '#B45309', text: '#92400E' },
  'Hearing Scheduled': { dot: '#1E40AF', text: '#1E3A8A' },
  Resolved: { dot: '#0F6B5C', text: '#0B5448' },
};

export const downloadCSV = (filename: string, headers: string[], rows: (string | number)[][]) => {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
