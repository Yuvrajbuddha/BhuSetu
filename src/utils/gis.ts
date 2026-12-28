import { AcquisitionStatus, LandParcel } from '../types/bhusetu';

export type GisCategoryKey =
  | 'available'
  | 'in_acquisition'
  | 'completed'
  | 'verification_pending'
  | 'disputed';

export interface GisCategoryMeta {
  key: GisCategoryKey;
  label: string;
  shortLabel: string;
  description: string;
  stroke: string;
  fill: string;
  text: string;
  bgSoft: string;
  borderSoft: string;
}

export const GIS_CATEGORIES: GisCategoryMeta[] = [
  {
    key: 'available',
    label: 'Available Land',
    shortLabel: 'Available',
    description: 'Identified parcels open for preliminary planning and survey.',
    stroke: '#2563EB',
    fill: '#3B82F6',
    text: '#1D4ED8',
    bgSoft: '#EFF6FF',
    borderSoft: 'rgba(37, 99, 235, 0.28)',
  },
  {
    key: 'in_acquisition',
    label: 'Land Under Acquisition',
    shortLabel: 'Under Acquisition',
    description: 'Notified, under assessment, or awaiting final compensation release.',
    stroke: '#B45309',
    fill: '#F59E0B',
    text: '#92400E',
    bgSoft: '#FFFBEB',
    borderSoft: 'rgba(180, 83, 9, 0.28)',
  },
  {
    key: 'completed',
    label: 'Acquisition Completed',
    shortLabel: 'Completed',
    description: 'Award disbursed and formal possession handover recorded.',
    stroke: '#0B5448',
    fill: '#0F6B5C',
    text: '#0B5448',
    bgSoft: '#ECF5F3',
    borderSoft: 'rgba(15, 107, 92, 0.3)',
  },
  {
    key: 'verification_pending',
    label: 'Ownership Verification Pending',
    shortLabel: 'Verification Pending',
    description: 'Khatauni, mutation, or owner KYC reconciliation in progress.',
    stroke: '#6D28D9',
    fill: '#8B5CF6',
    text: '#5B21B6',
    bgSoft: '#F5F3FF',
    borderSoft: 'rgba(109, 40, 217, 0.28)',
  },
  {
    key: 'disputed',
    label: 'Disputed Land',
    shortLabel: 'Disputed',
    description: 'Active objection on boundary, valuation, or ownership claim.',
    stroke: '#B91C1C',
    fill: '#EF4444',
    text: '#991B1B',
    bgSoft: '#FEF2F2',
    borderSoft: 'rgba(185, 28, 28, 0.28)',
  },
];

export const GIS_CATEGORY_MAP: Record<GisCategoryKey, GisCategoryMeta> = GIS_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<GisCategoryKey, GisCategoryMeta>
);

export const getParcelGisCategory = (status: AcquisitionStatus): GisCategoryKey => {
  switch (status) {
    case 'Identified':
      return 'available';
    case 'Under Verification':
      return 'verification_pending';
    case 'Notified':
    case 'Under Assessment':
    case 'Compensation Approved':
      return 'in_acquisition';
    case 'Disbursed':
    case 'Acquired':
      return 'completed';
    case 'Disputed':
      return 'disputed';
    default:
      return 'in_acquisition';
  }
};

export const getParcelGisMeta = (status: AcquisitionStatus): GisCategoryMeta =>
  GIS_CATEGORY_MAP[getParcelGisCategory(status)];

export type MapBasemapId = 'osm' | 'editorial' | 'satellite';

export interface BasemapOption {
  id: MapBasemapId;
  label: string;
  shortLabel: string;
  url: string;
  attribution: string;
  overlayLabelsUrl?: string;
  darkTextContrast: boolean;
}

export const BASEMAP_OPTIONS: Record<MapBasemapId, BasemapOption> = {
  osm: {
    id: 'osm',
    label: 'Standard (OpenStreetMap)',
    shortLabel: 'Standard OSM',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors &middot; Illustrative Demo Parcels',
    darkTextContrast: false,
  },
  editorial: {
    id: 'editorial',
    label: 'Light Cartographic',
    shortLabel: 'Light Map',
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO &middot; Illustrative Demo Parcels',
    darkTextContrast: false,
  },
  satellite: {
    id: 'satellite',
    label: 'Satellite Imagery',
    shortLabel: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &middot; Illustrative Demo Parcels',
    overlayLabelsUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    darkTextContrast: true,
  },
};

export interface CorridorOverlay {
  id: string;
  name: string;
  district: 'Lucknow' | 'Gorakhpur';
  color: string;
  path: [number, number][];
}

export const DEMO_CORRIDORS: CorridorOverlay[] = [
  {
    id: 'corridor-lko-ring',
    name: 'Lucknow Outer Ring Corridor (Demo Alignment)',
    district: 'Lucknow',
    color: '#0B1524',
    path: [
      [26.757, 80.875],
      [26.758, 80.915],
      [26.742, 80.960],
      [26.739, 80.990],
      [26.741, 81.018],
      [26.778, 81.068],
      [26.784, 81.092],
    ],
  },
  {
    id: 'corridor-gkp-belt',
    name: 'Gorakhpur Industrial–Rail Belt (Demo Alignment)',
    district: 'Gorakhpur',
    color: '#0B1524',
    path: [
      [26.742, 83.275],
      [26.742, 83.318],
      [26.720, 83.390],
      [26.685, 83.460],
      [26.662, 83.512],
      [26.660, 83.545],
    ],
  },
];

export const DISTRICT_BOUNDS: Record<'All' | 'Lucknow' | 'Gorakhpur', [number, number][]> = {
  All: [
    [26.645, 80.865],
    [26.798, 83.55],
  ],
  Lucknow: [
    [26.722, 80.872],
    [26.792, 81.094],
  ],
  Gorakhpur: [
    [26.648, 83.275],
    [26.762, 83.545],
  ],
};

export const haToAcres = (ha: number): string => (ha * 2.47105).toFixed(2);

export const haversineDistanceKm = (
  a: [number, number],
  b: [number, number]
): number => {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.sqrt(h));
};

export const formatDistanceKm = (km: number): string => {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  return `${km.toFixed(1)} km`;
};

export interface NearbyParcelEntry {
  parcel: LandParcel;
  distanceKm: number;
  distanceLabel: string;
}

export const findNearbyParcels = (
  target: LandParcel,
  allParcels: LandParcel[],
  limit = 4,
  maxKm = 12
): NearbyParcelEntry[] => {
  return allParcels
    .filter((p) => p.id !== target.id)
    .map((parcel) => {
      const distanceKm = haversineDistanceKm(target.center, parcel.center);
      return {
        parcel,
        distanceKm,
        distanceLabel: formatDistanceKm(distanceKm),
      };
    })
    .filter((item) => item.distanceKm <= maxKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
};

export const exportParcelGeoJSON = (parcels: LandParcel[]) => {
  const fc = {
    type: 'FeatureCollection',
    metadata: {
      source: 'BhuSetu Prototype — Illustrative Sample Geographic Data',
      disclaimer: 'Not official government land records or surveyed cadastral boundaries.',
      exportedAt: new Date().toISOString(),
    },
    features: parcels.map((p) => ({
      type: 'Feature',
      properties: {
        id: p.id,
        parcelCode: p.parcelCode,
        khasraNo: p.khasraNo,
        khataNo: p.khataNo,
        village: p.village,
        tehsil: p.tehsil,
        district: p.district,
        state: p.state,
        areaHectares: p.areaHectares,
        classification: p.classification,
        ownerName: p.ownerName,
        acquisitionStatus: p.acquisitionStatus,
        mapCategory: getParcelGisMeta(p.acquisitionStatus).label,
        compensationStatus: p.compensationStatus,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [...p.coordinates, p.coordinates[0]].map(([lat, lng]) => [lng, lat]),
        ],
      },
    })),
  };

  const blob = new Blob([JSON.stringify(fc, null, 2)], { type: 'application/geo+json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.setAttribute('download', 'bhusetu-sample-parcels.geojson');
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
