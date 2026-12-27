export type FinancialYear = 'FY 2024-25' | 'FY 2025-26' | 'FY 2026-27';

export type NationalAcqStatus =
  | 'Identified'
  | 'Under Verification'
  | 'Notified'
  | 'Valuation & Award'
  | 'Disbursed'
  | 'Completed'
  | 'Delayed';

export interface StateGeoMeta {
  state: string;
  code: string;
  lat: number;
  lng: number;
  region: 'North' | 'West' | 'South' | 'East' | 'Central';
}

export interface NationalAcquisitionRecord {
  id: string;
  financialYear: FinancialYear;
  state: string;
  district: string;
  projectCode: string;
  projectName: string;
  sector: 'Highway Corridor' | 'Industrial Park' | 'Rail Expansion' | 'Multi-Modal Hub' | 'Energy Grid';
  status: NationalAcqStatus;
  totalParcels: number;
  verifiedParcels: number;
  pendingVerification: number;
  areaUnderAcquisitionHa: number;
  areaAcquiredHa: number;
  compensationAssessedCr: number;
  compensationDisbursedCr: number;
  compensationPendingCr: number;
  projectsCompleted: number;
  projectsDelayed: number;
  projectsActive: number;
  grievancesTotal: number;
  grievancesResolved: number;
  grievancesOpen: number;
  avgResolutionDays: number;
}

export const FINANCIAL_YEARS: FinancialYear[] = ['FY 2024-25', 'FY 2025-26', 'FY 2026-27'];

export const NATIONAL_STATUSES: NationalAcqStatus[] = [
  'Identified',
  'Under Verification',
  'Notified',
  'Valuation & Award',
  'Disbursed',
  'Completed',
  'Delayed',
];

export const NATIONAL_STATUS_META: Record<
  NationalAcqStatus,
  { color: string; bgSoft: string }
> = {
  Identified: { color: '#64748B', bgSoft: '#F1F5F9' },
  'Under Verification': { color: '#2563EB', bgSoft: '#EFF6FF' },
  Notified: { color: '#0284C7', bgSoft: '#F0F9FF' },
  'Valuation & Award': { color: '#B45309', bgSoft: '#FFFBEB' },
  Disbursed: { color: '#0D9488', bgSoft: '#F0FDFA' },
  Completed: { color: '#0F6B5C', bgSoft: '#ECF5F3' },
  Delayed: { color: '#B91C1C', bgSoft: '#FEF2F2' },
};

export const INDIA_STATE_META: StateGeoMeta[] = [
  { state: 'Uttar Pradesh', code: 'UP', lat: 26.85, lng: 80.95, region: 'North' },
  { state: 'Maharashtra', code: 'MH', lat: 19.75, lng: 75.71, region: 'West' },
  { state: 'Gujarat', code: 'GJ', lat: 22.26, lng: 71.19, region: 'West' },
  { state: 'Tamil Nadu', code: 'TN', lat: 11.13, lng: 78.66, region: 'South' },
  { state: 'Karnataka', code: 'KA', lat: 15.32, lng: 75.71, region: 'South' },
  { state: 'Rajasthan', code: 'RJ', lat: 27.02, lng: 74.22, region: 'North' },
  { state: 'Madhya Pradesh', code: 'MP', lat: 22.97, lng: 78.66, region: 'Central' },
  { state: 'Odisha', code: 'OD', lat: 20.95, lng: 85.10, region: 'East' },
];

export const STATE_META_MAP = new Map(INDIA_STATE_META.map((s) => [s.state, s]));

interface SeedCorridor {
  state: string;
  district: string;
  projectCode: string;
  projectName: string;
  sector: NationalAcquisitionRecord['sector'];
  baseParcels: number;
  baseAreaHa: number;
  rateCrPerHa: number;
  baseGrievances: number;
  baseStatusByFY: Record<FinancialYear, NationalAcqStatus>;
  acqProgressByFY: Record<FinancialYear, number>;
  verifRatioByFY: Record<FinancialYear, number>;
  disbRatioByFY: Record<FinancialYear, number>;
  grvResolveByFY: Record<FinancialYear, number>;
  avgDaysByFY: Record<FinancialYear, number>;
}

const SEED_CORRIDORS: SeedCorridor[] = [
  // Uttar Pradesh
  {
    state: 'Uttar Pradesh',
    district: 'Lucknow',
    projectCode: 'NAT-UP-01',
    projectName: 'Lucknow Outer Ring Corridor',
    sector: 'Highway Corridor',
    baseParcels: 420,
    baseAreaHa: 315,
    rateCrPerHa: 1.48,
    baseGrievances: 58,
    baseStatusByFY: {
      'FY 2024-25': 'Notified',
      'FY 2025-26': 'Disbursed',
      'FY 2026-27': 'Completed',
    },
    acqProgressByFY: { 'FY 2024-25': 0.42, 'FY 2025-26': 0.78, 'FY 2026-27': 0.94 },
    verifRatioByFY: { 'FY 2024-25': 0.68, 'FY 2025-26': 0.89, 'FY 2026-27': 0.97 },
    disbRatioByFY: { 'FY 2024-25': 0.36, 'FY 2025-26': 0.74, 'FY 2026-27': 0.92 },
    grvResolveByFY: { 'FY 2024-25': 0.62, 'FY 2025-26': 0.81, 'FY 2026-27': 0.91 },
    avgDaysByFY: { 'FY 2024-25': 26, 'FY 2025-26': 19, 'FY 2026-27': 14 },
  },
  {
    state: 'Uttar Pradesh',
    district: 'Gorakhpur',
    projectCode: 'NAT-UP-02',
    projectName: 'Gorakhpur Industrial Logistics Park',
    sector: 'Industrial Park',
    baseParcels: 310,
    baseAreaHa: 280,
    rateCrPerHa: 1.15,
    baseGrievances: 44,
    baseStatusByFY: {
      'FY 2024-25': 'Under Verification',
      'FY 2025-26': 'Valuation & Award',
      'FY 2026-27': 'Disbursed',
    },
    acqProgressByFY: { 'FY 2024-25': 0.28, 'FY 2025-26': 0.56, 'FY 2026-27': 0.81 },
    verifRatioByFY: { 'FY 2024-25': 0.54, 'FY 2025-26': 0.77, 'FY 2026-27': 0.91 },
    disbRatioByFY: { 'FY 2024-25': 0.22, 'FY 2025-26': 0.51, 'FY 2026-27': 0.76 },
    grvResolveByFY: { 'FY 2024-25': 0.55, 'FY 2025-26': 0.73, 'FY 2026-27': 0.85 },
    avgDaysByFY: { 'FY 2024-25': 29, 'FY 2025-26': 22, 'FY 2026-27': 17 },
  },
  {
    state: 'Uttar Pradesh',
    district: 'Kanpur',
    projectCode: 'NAT-UP-03',
    projectName: 'Kanpur Freight Rail Spur',
    sector: 'Rail Expansion',
    baseParcels: 215,
    baseAreaHa: 162,
    rateCrPerHa: 1.32,
    baseGrievances: 36,
    baseStatusByFY: {
      'FY 2024-25': 'Identified',
      'FY 2025-26': 'Delayed',
      'FY 2026-27': 'Valuation & Award',
    },
    acqProgressByFY: { 'FY 2024-25': 0.18, 'FY 2025-26': 0.34, 'FY 2026-27': 0.62 },
    verifRatioByFY: { 'FY 2024-25': 0.44, 'FY 2025-26': 0.61, 'FY 2026-27': 0.78 },
    disbRatioByFY: { 'FY 2024-25': 0.12, 'FY 2025-26': 0.28, 'FY 2026-27': 0.57 },
    grvResolveByFY: { 'FY 2024-25': 0.48, 'FY 2025-26': 0.64, 'FY 2026-27': 0.79 },
    avgDaysByFY: { 'FY 2024-25': 34, 'FY 2025-26': 28, 'FY 2026-27': 21 },
  },
  // Maharashtra
  {
    state: 'Maharashtra',
    district: 'Nagpur',
    projectCode: 'NAT-MH-01',
    projectName: 'Samruddhi Multi-Modal Hub',
    sector: 'Multi-Modal Hub',
    baseParcels: 380,
    baseAreaHa: 340,
    rateCrPerHa: 1.65,
    baseGrievances: 52,
    baseStatusByFY: {
      'FY 2024-25': 'Valuation & Award',
      'FY 2025-26': 'Completed',
      'FY 2026-27': 'Completed',
    },
    acqProgressByFY: { 'FY 2024-25': 0.58, 'FY 2025-26': 0.89, 'FY 2026-27': 0.96 },
    verifRatioByFY: { 'FY 2024-25': 0.76, 'FY 2025-26': 0.93, 'FY 2026-27': 0.98 },
    disbRatioByFY: { 'FY 2024-25': 0.52, 'FY 2025-26': 0.86, 'FY 2026-27': 0.95 },
    grvResolveByFY: { 'FY 2024-25': 0.71, 'FY 2025-26': 0.86, 'FY 2026-27': 0.93 },
    avgDaysByFY: { 'FY 2024-25': 24, 'FY 2025-26': 17, 'FY 2026-27': 13 },
  },
  {
    state: 'Maharashtra',
    district: 'Pune',
    projectCode: 'NAT-MH-02',
    projectName: 'Pune Ring Expressway (East)',
    sector: 'Highway Corridor',
    baseParcels: 465,
    baseAreaHa: 295,
    rateCrPerHa: 2.15,
    baseGrievances: 74,
    baseStatusByFY: {
      'FY 2024-25': 'Delayed',
      'FY 2025-26': 'Delayed',
      'FY 2026-27': 'Disbursed',
    },
    acqProgressByFY: { 'FY 2024-25': 0.31, 'FY 2025-26': 0.49, 'FY 2026-27': 0.74 },
    verifRatioByFY: { 'FY 2024-25': 0.58, 'FY 2025-26': 0.71, 'FY 2026-27': 0.86 },
    disbRatioByFY: { 'FY 2024-25': 0.27, 'FY 2025-26': 0.45, 'FY 2026-27': 0.71 },
    grvResolveByFY: { 'FY 2024-25': 0.51, 'FY 2025-26': 0.67, 'FY 2026-27': 0.80 },
    avgDaysByFY: { 'FY 2024-25': 36, 'FY 2025-26': 30, 'FY 2026-27': 22 },
  },
  // Gujarat
  {
    state: 'Gujarat',
    district: 'Surat',
    projectCode: 'NAT-GJ-01',
    projectName: 'Surat Coastal Freight Corridor',
    sector: 'Highway Corridor',
    baseParcels: 340,
    baseAreaHa: 268,
    rateCrPerHa: 1.88,
    baseGrievances: 32,
    baseStatusByFY: {
      'FY 2024-25': 'Disbursed',
      'FY 2025-26': 'Completed',
      'FY 2026-27': 'Completed',
    },
    acqProgressByFY: { 'FY 2024-25': 0.69, 'FY 2025-26': 0.92, 'FY 2026-27': 0.98 },
    verifRatioByFY: { 'FY 2024-25': 0.84, 'FY 2025-26': 0.95, 'FY 2026-27': 0.99 },
    disbRatioByFY: { 'FY 2024-25': 0.64, 'FY 2025-26': 0.90, 'FY 2026-27': 0.97 },
    grvResolveByFY: { 'FY 2024-25': 0.78, 'FY 2025-26': 0.91, 'FY 2026-27': 0.96 },
    avgDaysByFY: { 'FY 2024-25': 19, 'FY 2025-26': 14, 'FY 2026-27': 10 },
  },
  {
    state: 'Gujarat',
    district: 'Bharuch',
    projectCode: 'NAT-GJ-02',
    projectName: 'Bharuch Green Energy Substation Park',
    sector: 'Energy Grid',
    baseParcels: 225,
    baseAreaHa: 210,
    rateCrPerHa: 1.42,
    baseGrievances: 26,
    baseStatusByFY: {
      'FY 2024-25': 'Notified',
      'FY 2025-26': 'Disbursed',
      'FY 2026-27': 'Completed',
    },
    acqProgressByFY: { 'FY 2024-25': 0.48, 'FY 2025-26': 0.81, 'FY 2026-27': 0.93 },
    verifRatioByFY: { 'FY 2024-25': 0.72, 'FY 2025-26': 0.89, 'FY 2026-27': 0.96 },
    disbRatioByFY: { 'FY 2024-25': 0.42, 'FY 2025-26': 0.77, 'FY 2026-27': 0.91 },
    grvResolveByFY: { 'FY 2024-25': 0.70, 'FY 2025-26': 0.85, 'FY 2026-27': 0.93 },
    avgDaysByFY: { 'FY 2024-25': 21, 'FY 2025-26': 16, 'FY 2026-27': 12 },
  },
  // Tamil Nadu
  {
    state: 'Tamil Nadu',
    district: 'Chennai',
    projectCode: 'NAT-TN-01',
    projectName: 'Chennai Peripheral Expressway',
    sector: 'Highway Corridor',
    baseParcels: 390,
    baseAreaHa: 245,
    rateCrPerHa: 2.05,
    baseGrievances: 49,
    baseStatusByFY: {
      'FY 2024-25': 'Valuation & Award',
      'FY 2025-26': 'Disbursed',
      'FY 2026-27': 'Completed',
    },
    acqProgressByFY: { 'FY 2024-25': 0.51, 'FY 2025-26': 0.82, 'FY 2026-27': 0.95 },
    verifRatioByFY: { 'FY 2024-25': 0.74, 'FY 2025-26': 0.91, 'FY 2026-27': 0.97 },
    disbRatioByFY: { 'FY 2024-25': 0.47, 'FY 2025-26': 0.79, 'FY 2026-27': 0.93 },
    grvResolveByFY: { 'FY 2024-25': 0.68, 'FY 2025-26': 0.84, 'FY 2026-27': 0.92 },
    avgDaysByFY: { 'FY 2024-25': 22, 'FY 2025-26': 16, 'FY 2026-27': 12 },
  },
  {
    state: 'Tamil Nadu',
    district: 'Coimbatore',
    projectCode: 'NAT-TN-02',
    projectName: 'Coimbatore Defence Industrial Node',
    sector: 'Industrial Park',
    baseParcels: 260,
    baseAreaHa: 198,
    rateCrPerHa: 1.56,
    baseGrievances: 31,
    baseStatusByFY: {
      'FY 2024-25': 'Under Verification',
      'FY 2025-26': 'Notified',
      'FY 2026-27': 'Disbursed',
    },
    acqProgressByFY: { 'FY 2024-25': 0.34, 'FY 2025-26': 0.63, 'FY 2026-27': 0.86 },
    verifRatioByFY: { 'FY 2024-25': 0.61, 'FY 2025-26': 0.82, 'FY 2026-27': 0.93 },
    disbRatioByFY: { 'FY 2024-25': 0.29, 'FY 2025-26': 0.58, 'FY 2026-27': 0.82 },
    grvResolveByFY: { 'FY 2024-25': 0.64, 'FY 2025-26': 0.80, 'FY 2026-27': 0.89 },
    avgDaysByFY: { 'FY 2024-25': 25, 'FY 2025-26': 19, 'FY 2026-27': 14 },
  },
  // Karnataka
  {
    state: 'Karnataka',
    district: 'Bengaluru Rural',
    projectCode: 'NAT-KA-01',
    projectName: 'Satellite Town Ring Road Phase III',
    sector: 'Highway Corridor',
    baseParcels: 350,
    baseAreaHa: 252,
    rateCrPerHa: 2.28,
    baseGrievances: 62,
    baseStatusByFY: {
      'FY 2024-25': 'Delayed',
      'FY 2025-26': 'Valuation & Award',
      'FY 2026-27': 'Disbursed',
    },
    acqProgressByFY: { 'FY 2024-25': 0.36, 'FY 2025-26': 0.61, 'FY 2026-27': 0.83 },
    verifRatioByFY: { 'FY 2024-25': 0.63, 'FY 2025-26': 0.80, 'FY 2026-27': 0.90 },
    disbRatioByFY: { 'FY 2024-25': 0.31, 'FY 2025-26': 0.57, 'FY 2026-27': 0.79 },
    grvResolveByFY: { 'FY 2024-25': 0.54, 'FY 2025-26': 0.72, 'FY 2026-27': 0.84 },
    avgDaysByFY: { 'FY 2024-25': 32, 'FY 2025-26': 24, 'FY 2026-27': 18 },
  },
  {
    state: 'Karnataka',
    district: 'Hubballi',
    projectCode: 'NAT-KA-02',
    projectName: 'Hubballi Rail Yard Expansion',
    sector: 'Rail Expansion',
    baseParcels: 195,
    baseAreaHa: 148,
    rateCrPerHa: 1.24,
    baseGrievances: 22,
    baseStatusByFY: {
      'FY 2024-25': 'Notified',
      'FY 2025-26': 'Disbursed',
      'FY 2026-27': 'Completed',
    },
    acqProgressByFY: { 'FY 2024-25': 0.45, 'FY 2025-26': 0.79, 'FY 2026-27': 0.92 },
    verifRatioByFY: { 'FY 2024-25': 0.70, 'FY 2025-26': 0.88, 'FY 2026-27': 0.95 },
    disbRatioByFY: { 'FY 2024-25': 0.41, 'FY 2025-26': 0.76, 'FY 2026-27': 0.90 },
    grvResolveByFY: { 'FY 2024-25': 0.67, 'FY 2025-26': 0.83, 'FY 2026-27': 0.91 },
    avgDaysByFY: { 'FY 2024-25': 23, 'FY 2025-26': 17, 'FY 2026-27': 13 },
  },
  // Rajasthan
  {
    state: 'Rajasthan',
    district: 'Jaipur',
    projectCode: 'NAT-RJ-01',
    projectName: 'Jaipur Industrial Freight Belt',
    sector: 'Industrial Park',
    baseParcels: 295,
    baseAreaHa: 320,
    rateCrPerHa: 1.08,
    baseGrievances: 38,
    baseStatusByFY: {
      'FY 2024-25': 'Notified',
      'FY 2025-26': 'Valuation & Award',
      'FY 2026-27': 'Disbursed',
    },
    acqProgressByFY: { 'FY 2024-25': 0.39, 'FY 2025-26': 0.67, 'FY 2026-27': 0.85 },
    verifRatioByFY: { 'FY 2024-25': 0.62, 'FY 2025-26': 0.81, 'FY 2026-27': 0.92 },
    disbRatioByFY: { 'FY 2024-25': 0.35, 'FY 2025-26': 0.62, 'FY 2026-27': 0.81 },
    grvResolveByFY: { 'FY 2024-25': 0.59, 'FY 2025-26': 0.77, 'FY 2026-27': 0.88 },
    avgDaysByFY: { 'FY 2024-25': 27, 'FY 2025-26': 20, 'FY 2026-27': 15 },
  },
  {
    state: 'Rajasthan',
    district: 'Jodhpur',
    projectCode: 'NAT-RJ-02',
    projectName: 'Jodhpur Solar Transmission Corridor',
    sector: 'Energy Grid',
    baseParcels: 185,
    baseAreaHa: 275,
    rateCrPerHa: 0.78,
    baseGrievances: 19,
    baseStatusByFY: {
      'FY 2024-25': 'Identified',
      'FY 2025-26': 'Under Verification',
      'FY 2026-27': 'Notified',
    },
    acqProgressByFY: { 'FY 2024-25': 0.22, 'FY 2025-26': 0.49, 'FY 2026-27': 0.72 },
    verifRatioByFY: { 'FY 2024-25': 0.49, 'FY 2025-26': 0.71, 'FY 2026-27': 0.86 },
    disbRatioByFY: { 'FY 2024-25': 0.16, 'FY 2025-26': 0.44, 'FY 2026-27': 0.68 },
    grvResolveByFY: { 'FY 2024-25': 0.63, 'FY 2025-26': 0.78, 'FY 2026-27': 0.89 },
    avgDaysByFY: { 'FY 2024-25': 24, 'FY 2025-26': 18, 'FY 2026-27': 14 },
  },
  // Madhya Pradesh
  {
    state: 'Madhya Pradesh',
    district: 'Indore',
    projectCode: 'NAT-MP-01',
    projectName: 'Indore Multi-Modal Logistics Hub',
    sector: 'Multi-Modal Hub',
    baseParcels: 270,
    baseAreaHa: 235,
    rateCrPerHa: 1.26,
    baseGrievances: 33,
    baseStatusByFY: {
      'FY 2024-25': 'Under Verification',
      'FY 2025-26': 'Disbursed',
      'FY 2026-27': 'Completed',
    },
    acqProgressByFY: { 'FY 2024-25': 0.37, 'FY 2025-26': 0.74, 'FY 2026-27': 0.91 },
    verifRatioByFY: { 'FY 2024-25': 0.64, 'FY 2025-26': 0.86, 'FY 2026-27': 0.95 },
    disbRatioByFY: { 'FY 2024-25': 0.32, 'FY 2025-26': 0.71, 'FY 2026-27': 0.89 },
    grvResolveByFY: { 'FY 2024-25': 0.60, 'FY 2025-26': 0.79, 'FY 2026-27': 0.89 },
    avgDaysByFY: { 'FY 2024-25': 26, 'FY 2025-26': 19, 'FY 2026-27': 14 },
  },
  {
    state: 'Madhya Pradesh',
    district: 'Bhopal',
    projectCode: 'NAT-MP-02',
    projectName: 'Bhopal Bypass Expansion Link',
    sector: 'Highway Corridor',
    baseParcels: 205,
    baseAreaHa: 170,
    rateCrPerHa: 1.18,
    baseGrievances: 29,
    baseStatusByFY: {
      'FY 2024-25': 'Identified',
      'FY 2025-26': 'Delayed',
      'FY 2026-27': 'Delayed',
    },
    acqProgressByFY: { 'FY 2024-25': 0.21, 'FY 2025-26': 0.38, 'FY 2026-27': 0.54 },
    verifRatioByFY: { 'FY 2024-25': 0.48, 'FY 2025-26': 0.64, 'FY 2026-27': 0.76 },
    disbRatioByFY: { 'FY 2024-25': 0.14, 'FY 2025-26': 0.33, 'FY 2026-27': 0.49 },
    grvResolveByFY: { 'FY 2024-25': 0.46, 'FY 2025-26': 0.61, 'FY 2026-27': 0.72 },
    avgDaysByFY: { 'FY 2024-25': 35, 'FY 2025-26': 29, 'FY 2026-27': 24 },
  },
  // Odisha
  {
    state: 'Odisha',
    district: 'Cuttack',
    projectCode: 'NAT-OD-01',
    projectName: 'Cuttack Port Rail Connectivity',
    sector: 'Rail Expansion',
    baseParcels: 245,
    baseAreaHa: 190,
    rateCrPerHa: 1.12,
    baseGrievances: 28,
    baseStatusByFY: {
      'FY 2024-25': 'Notified',
      'FY 2025-26': 'Valuation & Award',
      'FY 2026-27': 'Disbursed',
    },
    acqProgressByFY: { 'FY 2024-25': 0.41, 'FY 2025-26': 0.69, 'FY 2026-27': 0.88 },
    verifRatioByFY: { 'FY 2024-25': 0.66, 'FY 2025-26': 0.83, 'FY 2026-27': 0.93 },
    disbRatioByFY: { 'FY 2024-25': 0.36, 'FY 2025-26': 0.65, 'FY 2026-27': 0.84 },
    grvResolveByFY: { 'FY 2024-25': 0.63, 'FY 2025-26': 0.79, 'FY 2026-27': 0.90 },
    avgDaysByFY: { 'FY 2024-25': 25, 'FY 2025-26': 18, 'FY 2026-27': 14 },
  },
  {
    state: 'Odisha',
    district: 'Jharsuguda',
    projectCode: 'NAT-OD-02',
    projectName: 'Jharsuguda Minerals Industrial Estate',
    sector: 'Industrial Park',
    baseParcels: 190,
    baseAreaHa: 225,
    rateCrPerHa: 0.96,
    baseGrievances: 25,
    baseStatusByFY: {
      'FY 2024-25': 'Under Verification',
      'FY 2025-26': 'Notified',
      'FY 2026-27': 'Delayed',
    },
    acqProgressByFY: { 'FY 2024-25': 0.27, 'FY 2025-26': 0.48, 'FY 2026-27': 0.61 },
    verifRatioByFY: { 'FY 2024-25': 0.52, 'FY 2025-26': 0.69, 'FY 2026-27': 0.79 },
    disbRatioByFY: { 'FY 2024-25': 0.21, 'FY 2025-26': 0.42, 'FY 2026-27': 0.56 },
    grvResolveByFY: { 'FY 2024-25': 0.53, 'FY 2025-26': 0.68, 'FY 2026-27': 0.77 },
    avgDaysByFY: { 'FY 2024-25': 31, 'FY 2025-26': 26, 'FY 2026-27': 22 },
  },
];

const FY_MULTIPLIER: Record<FinancialYear, number> = {
  'FY 2024-25': 0.78,
  'FY 2025-26': 0.92,
  'FY 2026-27': 1.0,
};

export const NATIONAL_ACQUISITION_RECORDS: NationalAcquisitionRecord[] = SEED_CORRIDORS.flatMap(
  (c) =>
    FINANCIAL_YEARS.map((fy) => {
      const m = FY_MULTIPLIER[fy];
      const totalParcels = Math.round(c.baseParcels * m);
      const verifiedParcels = Math.round(totalParcels * c.verifRatioByFY[fy]);
      const pendingVerification = Math.max(0, totalParcels - verifiedParcels);
      const areaUnderAcquisitionHa = Number((c.baseAreaHa * m).toFixed(1));
      const areaAcquiredHa = Number((areaUnderAcquisitionHa * c.acqProgressByFY[fy]).toFixed(1));
      const compensationAssessedCr = Number((areaUnderAcquisitionHa * c.rateCrPerHa).toFixed(1));
      const compensationDisbursedCr = Number(
        (compensationAssessedCr * c.disbRatioByFY[fy]).toFixed(1)
      );
      const compensationPendingCr = Number(
        Math.max(0, compensationAssessedCr - compensationDisbursedCr).toFixed(1)
      );
      const status = c.baseStatusByFY[fy];
      const grievancesTotal = Math.round(c.baseGrievances * m);
      const grievancesResolved = Math.round(grievancesTotal * c.grvResolveByFY[fy]);
      const grievancesOpen = Math.max(0, grievancesTotal - grievancesResolved);

      return {
        id: `${c.projectCode}-${fy.replace(/\s+/g, '')}`,
        financialYear: fy,
        state: c.state,
        district: c.district,
        projectCode: c.projectCode,
        projectName: c.projectName,
        sector: c.sector,
        status,
        totalParcels,
        verifiedParcels,
        pendingVerification,
        areaUnderAcquisitionHa,
        areaAcquiredHa,
        compensationAssessedCr,
        compensationDisbursedCr,
        compensationPendingCr,
        projectsCompleted: status === 'Completed' ? 1 : 0,
        projectsDelayed: status === 'Delayed' ? 1 : 0,
        projectsActive: status !== 'Completed' ? 1 : 0,
        grievancesTotal,
        grievancesResolved,
        grievancesOpen,
        avgResolutionDays: c.avgDaysByFY[fy],
      };
    })
);

export const MONTH_LABELS_FY = [
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
  'Jan',
  'Feb',
  'Mar',
];

// Normalized seasonal weights summing strictly to 1.00 across 12 months
export const MONTHLY_ACQ_WEIGHTS = [
  0.05, 0.06, 0.07, 0.07, 0.08, 0.09, 0.09, 0.10, 0.10, 0.10, 0.09, 0.10,
];

export const MONTHLY_GRV_WEIGHTS = [
  0.07, 0.08, 0.09, 0.10, 0.09, 0.08, 0.08, 0.09, 0.08, 0.08, 0.08, 0.08,
];
