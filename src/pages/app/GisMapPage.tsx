import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  Layers,
  Crosshair,
  Copy,
  X,
  MapPin,
  FileText,
  AlertTriangle,
  Check,
} from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { AcquisitionStatus, LandParcel } from '../../types/bhusetu';
import { STATUS_COLORS, formatHectares, formatINRFromLakhs, haToSqm } from '../../utils/format';
import { StatusText } from '../../components/shared/Primitives';

const ALL_STATUSES: AcquisitionStatus[] = [
  'Identified',
  'Under Verification',
  'Notified',
  'Under Assessment',
  'Compensation Approved',
  'Disbursed',
  'Acquired',
  'Disputed',
];

const DISTRICT_BOUNDS: Record<'All' | 'Lucknow' | 'Gorakhpur', [number, number][]> = {
  All: [
    [26.64, 80.86],
    [26.80, 83.55],
  ],
  Lucknow: [
    [26.72, 80.87],
    [26.79, 81.09],
  ],
  Gorakhpur: [
    [26.65, 83.27],
    [26.76, 83.54],
  ],
};

export const GisMapPage: React.FC = () => {
  const {
    parcels,
    documents,
    role,
    preferredBasemap,
    setPreferredBasemap,
    updateParcelStatus,
    pushToast,
  } = useBhuSetu();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const polygonLayerRef = useRef<L.LayerGroup | null>(null);

  const [query, setQuery] = useState('');
  const [districtFilter, setDistrictFilter] = useState<'All' | 'Lucknow' | 'Gorakhpur'>('Lucknow');
  const [statusFilter, setStatusFilter] = useState<'All' | AcquisitionStatus>('All');
  const [selectedParcelId, setSelectedParcelId] = useState<string | null>(
    searchParams.get('parcel') || 'UP-LKO-001'
  );
  const [copiedCoords, setCopiedCoords] = useState(false);

  const filteredParcels = useMemo(() => {
    const q = query.trim().toLowerCase();
    return parcels.filter((p) => {
      if (districtFilter !== 'All' && p.district !== districtFilter) return false;
      if (statusFilter !== 'All' && p.acquisitionStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        p.parcelCode.toLowerCase().includes(q) ||
        p.village.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        p.state.toLowerCase().includes(q) ||
        p.tehsil.toLowerCase().includes(q) ||
        p.khasraNo.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q)
      );
    });
  }, [parcels, query, districtFilter, statusFilter]);

  const selectedParcel: LandParcel | null = useMemo(
    () => parcels.find((p) => p.id === selectedParcelId) || null,
    [parcels, selectedParcelId]
  );

  const linkedDocs = useMemo(
    () =>
      selectedParcel ? documents.filter((d) => d.parcelCode === selectedParcel.parcelCode) : [],
    [documents, selectedParcel]
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [26.742, 80.985],
      zoom: 13,
      zoomControl: true,
    });
    mapRef.current = map;
    polygonLayerRef.current = L.layerGroup().addTo(map);

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      polygonLayerRef.current = null;
    };
  }, []);

  // Switch tile basemap cleanly
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const url =
      preferredBasemap === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
    const attribution =
      preferredBasemap === 'satellite'
        ? 'Tiles &copy; Esri &middot; Demo Parcel Overlay'
        : '&copy; OpenStreetMap &copy; CARTO &middot; Demo Parcel Overlay';

    tileLayerRef.current = L.tileLayer(url, {
      attribution,
      maxZoom: 19,
    }).addTo(map);
  }, [preferredBasemap]);

  // Draw & update interactive polygons
  useEffect(() => {
    const layer = polygonLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    filteredParcels.forEach((parcel) => {
      const palette = STATUS_COLORS[parcel.acquisitionStatus];
      const isSelected = parcel.id === selectedParcelId;

      const poly = L.polygon(parcel.coordinates, {
        color: isSelected ? '#0B1524' : palette.stroke,
        weight: isSelected ? 3 : 1.75,
        fillColor: palette.fill,
        fillOpacity: isSelected ? 0.52 : 0.28,
      });

      poly.bindTooltip(
        `<div style="line-height:1.35"><strong>${parcel.parcelCode}</strong><br/>Khasra ${parcel.khasraNo} · ${parcel.village}<br/><span style="color:#7DD3C4">${parcel.acquisitionStatus}</span> · ${formatHectares(parcel.areaHectares)}</div>`,
        {
          sticky: true,
          className: 'bhusetu-parcel-tooltip',
          direction: 'top',
          offset: [0, -6],
        }
      );

      poly.on('click', () => {
        setSelectedParcelId(parcel.id);
      });

      poly.addTo(layer);

      // Subtle Khasra marker at center
      const marker = L.marker(parcel.center, {
        icon: L.divIcon({
          className: 'bhusetu-khasra-label',
          html: `<div style="font-family:'IBM Plex Mono',monospace;font-size:10.5px;font-weight:${isSelected ? 700 : 500};color:${preferredBasemap === 'satellite' ? '#FFFFFF' : '#0B1524'};text-shadow:${preferredBasemap === 'satellite' ? '0 1px 4px rgba(0,0,0,0.85)' : '0 1px 3px rgba(255,255,255,0.95)'};white-space:nowrap;transform:translate(-50%,-50%);pointer-events:none;">${parcel.khasraNo}</div>`,
          iconSize: [0, 0],
        }),
        interactive: false,
      });
      marker.addTo(layer);
    });
  }, [filteredParcels, selectedParcelId, preferredBasemap]);

  // Fit bounds when district filter changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (districtFilter === 'All') {
      map.fitBounds(DISTRICT_BOUNDS.All, { padding: [36, 36], maxZoom: 12 });
    } else if (filteredParcels.length > 0) {
      const group = L.featureGroup(filteredParcels.map((p) => L.polygon(p.coordinates)));
      map.fitBounds(group.getBounds(), { padding: [48, 48], maxZoom: 14 });
    } else {
      map.fitBounds(DISTRICT_BOUNDS[districtFilter], { padding: [36, 36] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [districtFilter]);

  // Focus selected parcel if navigated from Land Records
  useEffect(() => {
    const paramId = searchParams.get('parcel');
    if (!paramId) return;
    const found = parcels.find((p) => p.id === paramId || p.parcelCode === paramId);
    if (found && mapRef.current) {
      setDistrictFilter(found.district as 'Lucknow' | 'Gorakhpur');
      setSelectedParcelId(found.id);
      window.setTimeout(() => {
        mapRef.current?.flyToBounds(L.polygon(found.coordinates).getBounds(), {
          padding: [80, 80],
          maxZoom: 15,
          duration: 0.7,
        });
      }, 200);
    }
  }, [searchParams, parcels]);

  const focusParcel = (parcel: LandParcel) => {
    setSelectedParcelId(parcel.id);
    if (mapRef.current) {
      mapRef.current.flyToBounds(L.polygon(parcel.coordinates).getBounds(), {
        padding: [80, 80],
        maxZoom: 15,
        duration: 0.6,
      });
    }
  };

  const handleCopyCoords = () => {
    if (!selectedParcel) return;
    const text = `${selectedParcel.center[0].toFixed(5)}, ${selectedParcel.center[1].toFixed(5)}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedCoords(true);
    pushToast('Coordinates copied', text, 'info');
    window.setTimeout(() => setCopiedCoords(false), 1800);
  };

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[#0B1524]">
            GIS Land Parcel Map
          </h1>
          <p className="text-[13.5px] text-[#5A6577] mt-0.5">
            Interactive OpenStreetMap overlay displaying illustrative parcel boundaries across Uttar Pradesh corridors.
          </p>
        </div>

        {/* District Switcher & Basemap Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-white border border-[#0B1524]/10 rounded-lg">
            {(['Lucknow', 'Gorakhpur', 'All'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDistrictFilter(d)}
                className={`px-3 py-1.5 text-[12.5px] font-medium rounded-md transition-colors whitespace-nowrap ${
                  districtFilter === d
                    ? 'bg-[#0B1524] text-[#FAF9F6]'
                    : 'text-[#475569] hover:text-[#0B1524]'
                }`}
              >
                {d === 'All' ? 'All Districts' : d}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setPreferredBasemap(preferredBasemap === 'editorial' ? 'satellite' : 'editorial')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-[12.5px] font-medium bg-white border border-[#0B1524]/10 rounded-lg text-[#0B1524] hover:border-[#0B1524]/25 transition-colors whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5 text-[#0F6B5C]" />
            {preferredBasemap === 'editorial' ? 'Satellite View' : 'Street Map'}
          </button>
        </div>
      </div>

      {/* Search & Status Filter Toolbar */}
      <div className="bg-white border border-[#0B1524]/8 rounded-xl p-3 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by village, district, state, owner, Khasra, or parcel ID..."
            className="w-full pl-9 pr-3 py-2 text-[13.5px] bg-[#FAF9F6] border border-[#0B1524]/10 rounded-lg focus:outline-none focus:border-[#0F6B5C] focus:ring-2 focus:ring-[#0F6B5C]/12"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | AcquisitionStatus)}
          aria-label="Filter by acquisition status"
          className="px-3 py-2 text-[13px] bg-[#FAF9F6] border border-[#0B1524]/10 rounded-lg text-[#0B1524] focus:outline-none focus:border-[#0F6B5C]"
        >
          <option value="All">All Statuses ({parcels.length})</option>
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <span className="text-[12.5px] text-[#5A6577] whitespace-nowrap px-1">
          Showing <strong className="font-mono-num text-[#0B1524]">{filteredParcels.length}</strong> parcels
        </span>
      </div>

      {/* Main Split Map Viewport + Parcel Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Interactive Leaflet Map */}
        <div className="xl:col-span-8 bg-white border border-[#0B1524]/10 rounded-xl overflow-hidden flex flex-col">
          <div className="relative h-[480px] sm:h-[580px] w-full">
            <div ref={mapContainerRef} className="w-full h-full" />

            {/* Reset View Floating Control */}
            <button
              type="button"
              onClick={() => {
                if (!mapRef.current) return;
                mapRef.current.fitBounds(DISTRICT_BOUNDS[districtFilter], { padding: [36, 36], maxZoom: 13 });
              }}
              className="absolute top-3 right-3 z-[400] inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#0B1524]/12 rounded-lg text-[12px] font-medium text-[#0B1524] shadow-sm hover:bg-[#FAF9F6] transition-colors"
            >
              <Crosshair className="w-3.5 h-3.5 text-[#0F6B5C]" />
              Reset View
            </button>

            {/* Quick Parcel Jump Strip for Search Matches */}
            {query.trim() && filteredParcels.length > 0 && (
              <div className="absolute top-3 left-14 z-[400] max-w-xs w-full bg-white/95 backdrop-blur-sm border border-[#0B1524]/10 rounded-lg shadow-lg p-1.5 max-h-48 overflow-y-auto">
                {filteredParcels.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => focusParcel(p)}
                    className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#F4F2EC] transition-colors"
                  >
                    <p className="text-[12.5px] font-semibold text-[#0B1524] truncate">
                      {p.parcelCode} · Khasra {p.khasraNo}
                    </p>
                    <p className="text-[11px] text-[#5A6577] truncate">
                      {p.village}, {p.district} — {p.ownerName}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Crisp Status Legend */}
          <div className="px-4 py-3 border-t border-[#0B1524]/8 bg-[#FAF9F6] flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px]">
            <span className="font-semibold text-[#0B1524] mr-1">Legend:</span>
            {ALL_STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter((curr) => (curr === st ? 'All' : st))}
                className={`inline-flex items-center gap-1.5 transition-opacity ${
                  statusFilter === 'All' || statusFilter === st ? 'opacity-100' : 'opacity-40 hover:opacity-80'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-[2px] border"
                  style={{
                    backgroundColor: STATUS_COLORS[st].fill,
                    borderColor: STATUS_COLORS[st].stroke,
                  }}
                />
                <span className="text-[#334155] whitespace-nowrap">{st}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Detailed Parcel Information Panel */}
        <div className="xl:col-span-4 bg-white border border-[#0B1524]/10 rounded-xl overflow-hidden flex flex-col max-h-[630px]">
          <AnimatePresence mode="wait">
            {selectedParcel ? (
              <motion.div
                key={selectedParcel.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="flex flex-col h-full overflow-y-auto"
              >
                <div className="px-5 py-4 border-b border-[#0B1524]/8 flex items-start justify-between gap-3 bg-[#FAF9F6]">
                  <div className="min-w-0">
                    <p className="font-mono-num text-[12px] font-medium text-[#0F6B5C]">
                      {selectedParcel.parcelCode}
                    </p>
                    <h2 className="font-display text-[18px] font-bold text-[#0B1524] mt-0.5 truncate">
                      {selectedParcel.ownerName}
                    </h2>
                    <p className="text-[12.5px] text-[#5A6577] mt-0.5">
                      {selectedParcel.village}, {selectedParcel.tehsil} · {selectedParcel.district}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedParcelId(null)}
                    aria-label="Clear selected parcel"
                    className="p-1 text-[#5A6577] hover:text-[#0B1524] rounded"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-5 flex-1">
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#0B1524]/6">
                    <div>
                      <p className="text-[11.5px] text-[#5A6577]">Acquisition Status</p>
                      <StatusText
                        label={selectedParcel.acquisitionStatus}
                        color={STATUS_COLORS[selectedParcel.acquisitionStatus].stroke}
                        className="mt-1"
                      />
                    </div>
                    <div className="text-right">
                      <p className="text-[11.5px] text-[#5A6577]">Workflow Stage</p>
                      <p className="font-mono-num text-[13px] font-medium text-[#0B1524] mt-0.5">
                        {selectedParcel.workflowStep} / 8
                      </p>
                    </div>
                  </div>

                  {/* Identifiers Grid */}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 text-[13px]">
                    <div>
                      <p className="text-[11.5px] text-[#5A6577]">Survey Number</p>
                      <p className="font-mono-num font-medium text-[#0B1524] mt-0.5">{selectedParcel.surveyNo}</p>
                    </div>
                    <div>
                      <p className="text-[11.5px] text-[#5A6577]">Khasra / Khata</p>
                      <p className="font-mono-num font-medium text-[#0B1524] mt-0.5">
                        {selectedParcel.khasraNo} / {selectedParcel.khataNo}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11.5px] text-[#5A6577]">Land Area</p>
                      <p className="font-mono-num font-medium text-[#0B1524] mt-0.5">
                        {formatHectares(selectedParcel.areaHectares)} ({haToSqm(selectedParcel.areaHectares)} m²)
                      </p>
                    </div>
                    <div>
                      <p className="text-[11.5px] text-[#5A6577]">Classification</p>
                      <p className="font-medium text-[#0B1524] mt-0.5">{selectedParcel.classification}</p>
                    </div>
                    <div>
                      <p className="text-[11.5px] text-[#5A6577]">Verification</p>
                      <p className="font-medium text-[#0B1524] mt-0.5">{selectedParcel.verificationStatus}</p>
                    </div>
                    <div>
                      <p className="text-[11.5px] text-[#5A6577]">Compensation</p>
                      <p className="font-medium text-[#0B1524] mt-0.5">{selectedParcel.compensationStatus}</p>
                    </div>
                  </div>

                  {/* Award Summary */}
                  <div className="p-3.5 bg-[#FAF9F6] border border-[#0B1524]/8 rounded-lg space-y-2">
                    <p className="text-[11.5px] font-medium text-[#5A6577]">
                      Illustrative Compensation Summary (Demo)
                    </p>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#475569]">Assessed Award</span>
                      <span className="font-mono-num font-semibold text-[#0B1524]">
                        {selectedParcel.assessedAmountLakhs > 0
                          ? formatINRFromLakhs(selectedParcel.assessedAmountLakhs)
                          : 'Pending Assessment'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#475569]">Disbursed to Date</span>
                      <span className="font-mono-num font-semibold text-[#0F6B5C]">
                        {formatINRFromLakhs(selectedParcel.disbursedAmountLakhs)}
                      </span>
                    </div>
                  </div>

                  {selectedParcel.coOwners.length > 0 && (
                    <div>
                      <p className="text-[11.5px] text-[#5A6577] mb-1">Registered Co-Owners</p>
                      <p className="text-[13px] text-[#334155]">{selectedParcel.coOwners.join(' · ')}</p>
                    </div>
                  )}

                  <div>
                    <p className="text-[11.5px] text-[#5A6577] mb-1">Field Remarks</p>
                    <p className="text-[13px] leading-snug text-[#475569]">{selectedParcel.remarks}</p>
                  </div>

                  {/* Officer Status Update */}
                  {(role === 'admin' || role === 'officer') && (
                    <div className="pt-3 border-t border-[#0B1524]/8">
                      <label
                        htmlFor="map-status-select"
                        className="block text-[11.5px] font-medium text-[#5A6577] mb-1.5"
                      >
                        Update Acquisition Stage
                      </label>
                      <select
                        id="map-status-select"
                        value={selectedParcel.acquisitionStatus}
                        onChange={(e) =>
                          updateParcelStatus(
                            selectedParcel.id,
                            e.target.value as AcquisitionStatus,
                            'Updated directly from GIS Land Map inspector.'
                          )
                        }
                        className="w-full px-3 py-2 text-[13px] bg-white border border-[#0B1524]/15 rounded-lg focus:outline-none focus:border-[#0F6B5C]"
                      >
                        {ALL_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Linked Documents */}
                  {linkedDocs.length > 0 && (
                    <div className="pt-3 border-t border-[#0B1524]/8">
                      <p className="text-[11.5px] font-medium text-[#5A6577] mb-2">Linked Documents</p>
                      <ul className="space-y-2">
                        {linkedDocs.map((doc) => (
                          <li key={doc.id} className="flex items-start gap-2 text-[12.5px] text-[#334155]">
                            <FileText className="w-3.5 h-3.5 text-[#0F6B5C] mt-0.5 shrink-0" />
                            <div className="min-w-0">
                              <p className="font-medium truncate">{doc.title}</p>
                              <p className="text-[11px] text-[#64748B]">
                                {doc.category} · {doc.status}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="pt-3 border-t border-[#0B1524]/8 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleCopyCoords}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[12.5px] font-medium border border-[#0B1524]/12 rounded-lg text-[#0B1524] hover:bg-[#F4F2EC] transition-colors whitespace-nowrap"
                    >
                      {copiedCoords ? <Check className="w-3.5 h-3.5 text-[#0F6B5C]" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedCoords ? 'Copied' : 'Copy Lat/Lng'}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/app/grievances?parcel=${selectedParcel.parcelCode}`)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[12.5px] font-medium bg-[#0B1524] text-[#FAF9F6] rounded-lg hover:bg-[#142238] transition-colors whitespace-nowrap"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Raise Grievance
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="p-8 h-full flex flex-col items-center justify-center text-center">
                <MapPin className="w-7 h-7 text-[#0F6B5C]/70 mb-3" />
                <h3 className="font-display text-[16px] font-bold text-[#0B1524]">Select a land parcel</h3>
                <p className="text-[13px] text-[#5A6577] mt-1.5 max-w-xs">
                  Click any colored boundary polygon on the map to inspect ownership details, survey numbers, and
                  compensation status.
                </p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
