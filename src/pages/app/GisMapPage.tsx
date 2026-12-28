import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Crosshair,
  Download,
  Info,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { AcquisitionStatus, LandClassification, LandParcel } from '../../types/bhusetu';
import { STATUS_COLORS, formatHectares } from '../../utils/format';
import {
  BASEMAP_OPTIONS,
  DEMO_CORRIDORS,
  DISTRICT_BOUNDS,
  GIS_CATEGORIES,
  GisCategoryKey,
  MapBasemapId,
  exportParcelGeoJSON,
  getParcelGisCategory,
  getParcelGisMeta,
} from '../../utils/gis';
import { PageHeader } from '../../components/shared/Primitives';
import { ParcelDetailsPanel } from '../../components/map/ParcelDetailsPanel';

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

const CLASSIFICATIONS: ('All' | LandClassification)[] = [
  'All',
  'Agricultural',
  'Commercial',
  'Residential',
  'Industrial',
  'Gram Sabha',
];

export const GisMapPage: React.FC = () => {
  const {
    parcels,
    projects,
    documents,
    role,
    preferredBasemap,
    setPreferredBasemap,
    updateParcelStatus,
    pushToast,
  } = useBhuSetu();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const satLabelsLayerRef = useRef<L.TileLayer | null>(null);
  const polygonLayerRef = useRef<L.LayerGroup | null>(null);
  const corridorLayerRef = useRef<L.LayerGroup | null>(null);

  // Active basemap (defaults to OpenStreetMap Standard unless user picked Satellite in Settings)
  const [basemap, setBasemap] = useState<MapBasemapId>(
    preferredBasemap === 'satellite' ? 'satellite' : 'osm'
  );
  const [showBoundaries, setShowBoundaries] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showCorridors, setShowCorridors] = useState(true);
  const [showSatLabels, setShowSatLabels] = useState(true);
  const [colorMode, setColorMode] = useState<'category' | 'workflow'>('category');
  const [fillOpacity, setFillOpacity] = useState(0.34);

  // Filters & search
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [districtFilter, setDistrictFilter] = useState<'All' | 'Lucknow' | 'Gorakhpur'>('Lucknow');
  const [categoryFilter, setCategoryFilter] = useState<'All' | GisCategoryKey>('All');
  const [classificationFilter, setClassificationFilter] = useState<'All' | LandClassification>('All');

  // Panel & map state
  const [selectedParcelId, setSelectedParcelId] = useState<string | null>(
    searchParams.get('parcel') || 'UP-LKO-001'
  );
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [layerPanelOpen, setLayerPanelOpen] = useState(false);
  const [legendExpandedFs, setLegendExpandedFs] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cssFullscreenFallback, setCssFullscreenFallback] = useState(false);
  const [copiedCoords, setCopiedCoords] = useState(false);

  // Live map telemetry readout
  const [cursorCoords, setCursorCoords] = useState<[number, number] | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(13);

  const inFullscreen = isFullscreen || cssFullscreenFallback;

  // Keep Settings preference synced when user switches between satellite and non-satellite
  const handleSelectBasemap = (next: MapBasemapId) => {
    setBasemap(next);
    setPreferredBasemap(next === 'satellite' ? 'satellite' : 'editorial');
  };

  // Parcels scoped by district & classification (used to compute category chip counts)
  const districtScopedParcels = useMemo(() => {
    return parcels.filter((p) => {
      if (districtFilter !== 'All' && p.district !== districtFilter) return false;
      if (classificationFilter !== 'All' && p.classification !== classificationFilter) return false;
      return true;
    });
  }, [parcels, districtFilter, classificationFilter]);

  const categoryCounts = useMemo(() => {
    const counts: Record<GisCategoryKey, number> = {
      available: 0,
      in_acquisition: 0,
      completed: 0,
      verification_pending: 0,
      disputed: 0,
    };
    districtScopedParcels.forEach((p) => {
      counts[getParcelGisCategory(p.acquisitionStatus)] += 1;
    });
    return counts;
  }, [districtScopedParcels]);

  const filteredParcels = useMemo(() => {
    const q = query.trim().toLowerCase();
    return districtScopedParcels.filter((p) => {
      if (categoryFilter !== 'All' && getParcelGisCategory(p.acquisitionStatus) !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.parcelCode.toLowerCase().includes(q) ||
        p.khasraNo.toLowerCase().includes(q) ||
        p.khataNo.toLowerCase().includes(q) ||
        p.village.toLowerCase().includes(q) ||
        p.tehsil.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        p.state.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q)
      );
    });
  }, [districtScopedParcels, categoryFilter, query]);

  // Global search results across ALL districts so searching "Gorakhpur" or a Khasra finds it instantly
  const globalSearchMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return parcels.filter(
      (p) =>
        p.parcelCode.toLowerCase().includes(q) ||
        p.khasraNo.toLowerCase().includes(q) ||
        p.khataNo.toLowerCase().includes(q) ||
        p.village.toLowerCase().includes(q) ||
        p.tehsil.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q)
    );
  }, [parcels, query]);

  const totalVisibleArea = useMemo(
    () => filteredParcels.reduce((sum, p) => sum + p.areaHectares, 0),
    [filteredParcels]
  );

  const selectedParcel: LandParcel | null = useMemo(
    () => parcels.find((p) => p.id === selectedParcelId) || null,
    [parcels, selectedParcelId]
  );

  const selectedProjectTitle = useMemo(() => {
    if (!selectedParcel) return undefined;
    return projects.find((pr) => pr.id === selectedParcel.projectId)?.title;
  }, [projects, selectedParcel]);

  const linkedDocs = useMemo(
    () =>
      selectedParcel ? documents.filter((d) => d.parcelCode === selectedParcel.parcelCode) : [],
    [documents, selectedParcel]
  );

  const hasActiveFilters =
    query.trim() !== '' || categoryFilter !== 'All' || classificationFilter !== 'All';

  const resetAllFilters = () => {
    setQuery('');
    setCategoryFilter('All');
    setClassificationFilter('All');
  };

  // Focus helper
  const flyToParcel = useCallback((parcel: LandParcel) => {
    setSelectedParcelId(parcel.id);
    if (window.innerWidth < 1280) {
      setMobileSheetOpen(true);
    }
    if (districtFilter !== 'All' && parcel.district !== districtFilter) {
      setDistrictFilter(parcel.district as 'Lucknow' | 'Gorakhpur');
    }
    window.setTimeout(() => {
      if (!mapRef.current) return;
      mapRef.current.flyToBounds(L.polygon(parcel.coordinates).getBounds(), {
        padding: [72, 72],
        maxZoom: 16,
        duration: 0.65,
      });
    }, 60);
  }, [districtFilter]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [26.742, 80.985],
      zoom: 13,
      minZoom: 5,
      maxZoom: 19,
      zoomControl: false, // Using crisp custom zoom buttons in our HUD
    });

    mapRef.current = map;
    corridorLayerRef.current = L.layerGroup().addTo(map);
    polygonLayerRef.current = L.layerGroup().addTo(map);

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      setCursorCoords([e.latlng.lat, e.latlng.lng]);
    });
    map.on('mouseout', () => {
      setCursorCoords(null);
    });
    map.on('zoomend', () => {
      setZoomLevel(map.getZoom());
    });

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 180);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      satLabelsLayerRef.current = null;
      polygonLayerRef.current = null;
      corridorLayerRef.current = null;
    };
  }, []);

  // Update tile basemap and optional satellite reference labels
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }
    if (satLabelsLayerRef.current) {
      map.removeLayer(satLabelsLayerRef.current);
      satLabelsLayerRef.current = null;
    }

    const cfg = BASEMAP_OPTIONS[basemap];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
    }).addTo(map);

    if (basemap === 'satellite' && showSatLabels && cfg.overlayLabelsUrl) {
      satLabelsLayerRef.current = L.tileLayer(cfg.overlayLabelsUrl, {
        maxZoom: 19,
        opacity: 0.9,
      }).addTo(map);
    }
  }, [basemap, showSatLabels]);

  // Draw optional corridor alignment overlays
  useEffect(() => {
    const layer = corridorLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showCorridors) return;

    DEMO_CORRIDORS.forEach((corridor) => {
      if (districtFilter !== 'All' && corridor.district !== districtFilter) return;
      const line = L.polyline(corridor.path, {
        color: basemap === 'satellite' ? '#FFFFFF' : '#0B1524',
        weight: 2.2,
        opacity: basemap === 'satellite' ? 0.72 : 0.45,
        dashArray: '8 7',
      });
      line.bindTooltip(corridor.name, {
        sticky: true,
        className: 'bhusetu-parcel-tooltip',
      });
      line.addTo(layer);
    });
  }, [showCorridors, districtFilter, basemap]);

  // Draw & update interactive parcel polygons
  useEffect(() => {
    const layer = polygonLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (!showBoundaries) return;

    const useLightLabels = basemap === 'satellite';

    filteredParcels.forEach((parcel) => {
      const catMeta = getParcelGisMeta(parcel.acquisitionStatus);
      const stageMeta = STATUS_COLORS[parcel.acquisitionStatus];
      const strokeColor = colorMode === 'category' ? catMeta.stroke : stageMeta.stroke;
      const fillColor = colorMode === 'category' ? catMeta.fill : stageMeta.fill;
      const isSelected = parcel.id === selectedParcelId;

      const poly = L.polygon(parcel.coordinates, {
        color: isSelected ? '#0B1524' : strokeColor,
        weight: isSelected ? 3.2 : 1.8,
        fillColor,
        fillOpacity: isSelected ? Math.min(0.75, fillOpacity + 0.22) : fillOpacity,
        dashArray: parcel.acquisitionStatus === 'Disputed' && !isSelected ? '5 4' : undefined,
      });

      poly.bindTooltip(
        `<div style="line-height:1.4;min-width:170px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:2px">
            <strong style="font-family:'IBM Plex Mono',monospace;font-size:11.5px">${parcel.parcelCode}</strong>
            <span style="width:8px;height:8px;border-radius:2px;background:${fillColor};display:inline-block"></span>
          </div>
          <div style="font-weight:600;color:#FFFFFF">${parcel.ownerName}</div>
          <div style="color:#CBD5E1;font-size:11px">Khasra ${parcel.khasraNo} · ${parcel.village}, ${parcel.district}</div>
          <div style="color:#7DD3C4;font-size:11px;margin-top:2px">${catMeta.label} · ${formatHectares(parcel.areaHectares)}</div>
        </div>`,
        {
          sticky: true,
          className: 'bhusetu-parcel-tooltip',
          direction: 'top',
          offset: [0, -8],
        }
      );

      poly.on('mouseover', () => {
        if (!isSelected) {
          poly.setStyle({
            weight: 2.6,
            fillOpacity: Math.min(0.75, fillOpacity + 0.14),
          });
        }
      });
      poly.on('mouseout', () => {
        if (!isSelected) {
          poly.setStyle({
            weight: 1.8,
            fillOpacity,
          });
        }
      });
      poly.on('click', () => {
        setSelectedParcelId(parcel.id);
        if (window.innerWidth < 1280) {
          setMobileSheetOpen(true);
        }
      });

      poly.addTo(layer);
      if (isSelected) {
        poly.bringToFront();
      }

      if (showLabels) {
        const marker = L.marker(parcel.center, {
          icon: L.divIcon({
            className: 'bhusetu-khasra-label',
            html: `<div style="font-family:'IBM Plex Mono',monospace;font-size:${isSelected ? 11 : 10}px;font-weight:${isSelected ? 700 : 600};color:${useLightLabels ? '#FFFFFF' : '#0B1524'};background:${useLightLabels ? 'rgba(11,21,36,0.68)' : 'rgba(255,255,255,0.88)'};border:1px solid ${isSelected ? '#0B1524' : 'rgba(11,21,36,0.16)'};border-radius:3px;padding:1px 4px;white-space:nowrap;transform:translate(-50%,-50%);pointer-events:none;box-shadow:0 1px 2px rgba(0,0,0,0.08);">${parcel.khasraNo}</div>`,
            iconSize: [0, 0],
          }),
          interactive: false,
        });
        marker.addTo(layer);
      }
    });
  }, [filteredParcels, selectedParcelId, basemap, showBoundaries, showLabels, colorMode, fillOpacity]);

  // Fit bounds when district filter changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const targetParcels = parcels.filter(
      (p) => districtFilter === 'All' || p.district === districtFilter
    );
    if (districtFilter === 'All') {
      map.fitBounds(DISTRICT_BOUNDS.All, { padding: [36, 36], maxZoom: 12 });
    } else if (targetParcels.length > 0) {
      const group = L.featureGroup(targetParcels.map((p) => L.polygon(p.coordinates)));
      map.fitBounds(group.getBounds(), { padding: [46, 46], maxZoom: 14 });
    } else {
      map.fitBounds(DISTRICT_BOUNDS[districtFilter], { padding: [36, 36] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [districtFilter]);

  // Focus parcel passed via URL query string (?parcel=...)
  useEffect(() => {
    const paramId = searchParams.get('parcel');
    if (!paramId) return;
    const found = parcels.find((p) => p.id === paramId || p.parcelCode === paramId);
    if (found) {
      flyToParcel(found);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Native Fullscreen listener + fallback Escape handler
  useEffect(() => {
    const onFsChange = () => {
      const active = document.fullscreenElement === workspaceRef.current;
      setIsFullscreen(active);
      window.setTimeout(() => mapRef.current?.invalidateSize(), 180);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (cssFullscreenFallback) {
          setCssFullscreenFallback(false);
          window.setTimeout(() => mapRef.current?.invalidateSize(), 180);
        }
        setLayerPanelOpen(false);
        setSearchFocused(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [cssFullscreenFallback]);

  const toggleFullscreen = async () => {
    if (isFullscreen) {
      try {
        await document.exitFullscreen();
      } catch {
        setIsFullscreen(false);
      }
      return;
    }
    if (cssFullscreenFallback) {
      setCssFullscreenFallback(false);
      window.setTimeout(() => mapRef.current?.invalidateSize(), 180);
      return;
    }
    const el = workspaceRef.current;
    if (el && el.requestFullscreen) {
      try {
        await el.requestFullscreen();
        return;
      } catch {
        // Fallback for sandboxed iframes blocking native Fullscreen API
      }
    }
    setCssFullscreenFallback(true);
    window.setTimeout(() => mapRef.current?.invalidateSize(), 180);
  };

  const handleResetView = () => {
    const map = mapRef.current;
    if (!map) return;
    if (filteredParcels.length > 0 && districtFilter !== 'All') {
      const group = L.featureGroup(filteredParcels.map((p) => L.polygon(p.coordinates)));
      map.fitBounds(group.getBounds(), { padding: [46, 46], maxZoom: 14 });
    } else {
      map.fitBounds(DISTRICT_BOUNDS[districtFilter], { padding: [36, 36], maxZoom: 13 });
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
      <PageHeader
        breadcrumbs={[
          { label: 'BhuSetu', to: '/app' },
          { label: 'Overview' },
          { label: 'GIS Land Map' },
        ]}
        title="GIS Land Parcel Mapping"
        description="Interactive OpenStreetMap & satellite parcel explorer with live filtering, boundary inspection, and layer controls."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/* District Switcher */}
            <div className="flex items-center gap-0.5 p-0.5 bg-white border border-[#0B1524]/12 rounded-[4px] h-8">
              {(['Lucknow', 'Gorakhpur', 'All'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDistrictFilter(d)}
                  className={`h-full px-2.5 text-[12px] font-medium rounded-[3px] transition-colors whitespace-nowrap ${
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
              onClick={() => {
                exportParcelGeoJSON(filteredParcels);
                pushToast(
                  'Sample GeoJSON exported',
                  `${filteredParcels.length} illustrative parcels downloaded.`,
                  'success'
                );
              }}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-medium bg-white border border-[#0B1524]/12 rounded-[4px] text-[#0B1524] hover:bg-[#F4F4F1] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#0F6B5C]" />
              Export GeoJSON
            </button>
          </div>
        }
      />

      {/* Explicit Sample Geographic Data Notice */}
      <div className="flex items-start sm:items-center gap-2.5 px-3.5 py-2 bg-[#F4F4F1] border border-[#0B1524]/8 rounded-[6px] text-[12px] text-[#475569]">
        <Info className="w-3.5 h-3.5 text-[#0F6B5C] shrink-0 mt-0.5 sm:mt-0" />
        <span>
          <strong className="font-semibold text-[#0B1524]">Illustrative sample data:</strong>{' '}
          Polygon boundaries, Khasra numbers, ownership details, and compensation values shown on this
          map are synthetic demo records and do not represent official government land records.
        </span>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white border border-[#0B1524]/8 rounded-[6px] p-2.5 space-y-2.5">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
          {/* Global Instant Search */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search district, village, Khasra no., Khata no., parcel ID, or owner..."
              className="w-full h-8 pl-8 pr-8 text-[12.5px] bg-[#F8F8F6] border border-[#0B1524]/10 rounded-[4px] focus:outline-none focus:border-[#0F6B5C]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0B1524]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Instant Search Results Popover */}
            {searchFocused && query.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-[600] bg-white border border-[#0B1524]/14 rounded-md shadow-[0_14px_32px_-8px_rgba(11,21,36,0.22)] max-h-64 overflow-y-auto divide-y divide-[#0B1524]/6">
                {globalSearchMatches.length === 0 ? (
                  <p className="px-3.5 py-3 text-[12.5px] text-[#5F6B7A]">
                    No parcels match &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  globalSearchMatches.map((p) => {
                    const cat = getParcelGisMeta(p.acquisitionStatus);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          flyToParcel(p);
                          setSearchFocused(false);
                        }}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-[#F5F5F2] flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-semibold text-[#0B1524] truncate">
                            <span className="font-mono-num">{p.parcelCode}</span> · Khasra{' '}
                            <span className="font-mono-num">{p.khasraNo}</span>
                          </p>
                          <p className="text-[11.5px] text-[#5F6B7A] truncate">
                            {p.village}, {p.tehsil}, {p.district} — {p.ownerName}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap shrink-0" style={{ color: cat.text }}>
                          <span className="w-2 h-2 rounded-[2px]" style={{ backgroundColor: cat.fill }} />
                          {cat.shortLabel}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Classification Filter */}
          <select
            value={classificationFilter}
            onChange={(e) => setClassificationFilter(e.target.value as 'All' | LandClassification)}
            aria-label="Filter by land classification"
            className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] border border-[#0B1524]/10 rounded-[4px] text-[#0B1524] focus:border-[#0F6B5C]"
          >
            {CLASSIFICATIONS.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Classifications' : c}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12.5px] font-medium text-[#5F6B7A] hover:text-[#0B1524] hover:bg-[#F1F1EE] rounded-md transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          )}
        </div>

        {/* Interactive 5-Category Status Filter Strip */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#0B1524]/6">
          <button
            type="button"
            onClick={() => setCategoryFilter('All')}
            className={`px-2.5 py-1 text-[12px] font-medium rounded-md border transition-colors whitespace-nowrap ${
              categoryFilter === 'All'
                ? 'bg-[#0B1524] text-white border-[#0B1524]'
                : 'bg-white text-[#475569] border-[#0B1524]/10 hover:text-[#0B1524]'
            }`}
          >
            All Statuses{' '}
            <span className={`font-mono-num ml-1 ${categoryFilter === 'All' ? 'text-[#94A3B8]' : 'text-[#9AA5B4]'}`}>
              {districtScopedParcels.length}
            </span>
          </button>

          {GIS_CATEGORIES.map((cat) => {
            const active = categoryFilter === cat.key;
            const count = categoryCounts[cat.key];
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setCategoryFilter(active ? 'All' : cat.key)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium rounded-md border transition-colors whitespace-nowrap"
                style={{
                  backgroundColor: active ? cat.bgSoft : '#FFFFFF',
                  borderColor: active ? cat.stroke : 'rgba(11, 21, 36, 0.1)',
                  color: active ? cat.text : '#334155',
                }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-[2px] border shrink-0"
                  style={{
                    backgroundColor: cat.fill,
                    borderColor: cat.stroke,
                  }}
                />
                <span>{cat.shortLabel}</span>
                <span className="font-mono-num text-[11px] opacity-75">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Interactive Map Workspace (supports Native + CSS Fullscreen) */}
      <div
        ref={workspaceRef}
        className={
          cssFullscreenFallback
            ? 'fixed inset-0 z-[90] bg-[#F5F5F2] p-0 flex flex-col'
            : isFullscreen
            ? 'bg-[#F5F5F2] w-screen h-screen flex flex-col'
            : 'grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch'
        }
      >
        {/* Interactive Leaflet Map Container */}
        <div
          className={
            inFullscreen
              ? 'relative flex-1 bg-white overflow-hidden flex flex-col'
              : 'xl:col-span-8 bg-white border border-[#0B1524]/10 rounded-lg overflow-hidden flex flex-col'
          }
        >
          <div
            className={
              inFullscreen
                ? 'relative flex-1 w-full min-h-0'
                : 'relative h-[440px] sm:h-[540px] lg:h-[580px] w-full'
            }
          >
            <div ref={mapContainerRef} className="w-full h-full" />

            {/* Top-Left Compact Map Toolbar (Zoom + Basemap Quick Switch) */}
            <div className="absolute top-3 left-3 z-[450] flex items-start gap-2">
              {/* Zoom & Fit Controls */}
              <div className="flex flex-col bg-white border border-[#0B1524]/14 rounded-md shadow-[0_2px_8px_rgba(11,21,36,0.08)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => mapRef.current?.zoomIn()}
                  title="Zoom in"
                  aria-label="Zoom in"
                  className="w-8 h-8 flex items-center justify-center text-[#0B1524] hover:bg-[#F5F5F2] border-b border-[#0B1524]/8 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => mapRef.current?.zoomOut()}
                  title="Zoom out"
                  aria-label="Zoom out"
                  className="w-8 h-8 flex items-center justify-center text-[#0B1524] hover:bg-[#F5F5F2] border-b border-[#0B1524]/8 transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  title="Fit visible parcels"
                  aria-label="Reset map view"
                  className="w-8 h-8 flex items-center justify-center text-[#0F6B5C] hover:bg-[#F5F5F2] transition-colors"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Quick Basemap Toggle Strip (Desktop) */}
              <div className="hidden sm:flex items-center gap-0.5 p-0.5 bg-white border border-[#0B1524]/14 rounded-md shadow-[0_2px_8px_rgba(11,21,36,0.08)]">
                {(['osm', 'editorial', 'satellite'] as MapBasemapId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectBasemap(id)}
                    className={`px-2.5 py-1 text-[11.5px] font-medium rounded-[4px] transition-colors whitespace-nowrap ${
                      basemap === id
                        ? 'bg-[#0B1524] text-white'
                        : 'text-[#475569] hover:text-[#0B1524] hover:bg-[#F5F5F2]'
                    }`}
                  >
                    {BASEMAP_OPTIONS[id].shortLabel}
                  </button>
                ))}
              </div>
            </div>

            {/* Top-Right Controls: Layer Options & Fullscreen */}
            <div className="absolute top-3 right-3 z-[450] flex items-center gap-1.5">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setLayerPanelOpen((o) => !o)}
                  aria-expanded={layerPanelOpen}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium rounded-md border shadow-[0_2px_8px_rgba(11,21,36,0.08)] transition-colors whitespace-nowrap ${
                    layerPanelOpen
                      ? 'bg-[#0B1524] text-white border-[#0B1524]'
                      : 'bg-white text-[#0B1524] border-[#0B1524]/14 hover:bg-[#F5F5F2]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Layers</span>
                </button>

                {/* Layer Controls Popover */}
                <AnimatePresence>
                  {layerPanelOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 top-full mt-2 w-64 bg-white border border-[#0B1524]/14 rounded-lg shadow-[0_14px_34px_-8px_rgba(11,21,36,0.22)] p-3.5 space-y-3.5 z-[500]"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-[#0B1524]/8">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0B1524]">
                          <SlidersHorizontal className="w-3.5 h-3.5 text-[#0F6B5C]" />
                          Map Layers &amp; Style
                        </span>
                        <button
                          type="button"
                          onClick={() => setLayerPanelOpen(false)}
                          aria-label="Close layers panel"
                          className="text-[#5F6B7A] hover:text-[#0B1524]"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Basemap selector */}
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
                          Base Map
                        </p>
                        <div className="grid grid-cols-1 gap-1">
                          {(['osm', 'editorial', 'satellite'] as MapBasemapId[]).map((id) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() => handleSelectBasemap(id)}
                              className={`text-left px-2.5 py-1.5 text-[12px] font-medium rounded-md border transition-colors ${
                                basemap === id
                                  ? 'bg-[#EFF5F3] border-[#0F6B5C]/40 text-[#0B5448]'
                                  : 'bg-white border-[#0B1524]/8 text-[#334155] hover:bg-[#FAFAF8]'
                              }`}
                            >
                              {BASEMAP_OPTIONS[id].label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Overlay toggles */}
                      <div className="space-y-2 pt-2 border-t border-[#0B1524]/8 text-[12px] text-[#334155]">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
                          Overlays
                        </p>
                        <label className="flex items-center justify-between cursor-pointer">
                          <span>Parcel boundaries</span>
                          <input
                            type="checkbox"
                            checked={showBoundaries}
                            onChange={(e) => setShowBoundaries(e.target.checked)}
                            className="accent-[#0F6B5C] w-3.5 h-3.5"
                          />
                        </label>
                        <label className="flex items-center justify-between cursor-pointer">
                          <span>Khasra number labels</span>
                          <input
                            type="checkbox"
                            checked={showLabels}
                            onChange={(e) => setShowLabels(e.target.checked)}
                            className="accent-[#0F6B5C] w-3.5 h-3.5"
                          />
                        </label>
                        <label className="flex items-center justify-between cursor-pointer">
                          <span>Corridor alignment line</span>
                          <input
                            type="checkbox"
                            checked={showCorridors}
                            onChange={(e) => setShowCorridors(e.target.checked)}
                            className="accent-[#0F6B5C] w-3.5 h-3.5"
                          />
                        </label>
                        {basemap === 'satellite' && (
                          <label className="flex items-center justify-between cursor-pointer">
                            <span>Satellite place labels</span>
                            <input
                              type="checkbox"
                              checked={showSatLabels}
                              onChange={(e) => setShowSatLabels(e.target.checked)}
                              className="accent-[#0F6B5C] w-3.5 h-3.5"
                            />
                          </label>
                        )}
                      </div>

                      {/* Color Scheme */}
                      <div className="space-y-1.5 pt-2 border-t border-[#0B1524]/8">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
                          Polygon Coloring
                        </p>
                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            onClick={() => setColorMode('category')}
                            className={`px-2 py-1 text-[11.5px] font-medium rounded-md border transition-colors ${
                              colorMode === 'category'
                                ? 'bg-[#0B1524] text-white border-[#0B1524]'
                                : 'bg-white text-[#475569] border-[#0B1524]/10'
                            }`}
                          >
                            5 Categories
                          </button>
                          <button
                            type="button"
                            onClick={() => setColorMode('workflow')}
                            className={`px-2 py-1 text-[11.5px] font-medium rounded-md border transition-colors ${
                              colorMode === 'workflow'
                                ? 'bg-[#0B1524] text-white border-[#0B1524]'
                                : 'bg-white text-[#475569] border-[#0B1524]/10'
                            }`}
                          >
                            8 Stages
                          </button>
                        </div>
                      </div>

                      {/* Opacity Slider */}
                      <div className="space-y-1 pt-2 border-t border-[#0B1524]/8">
                        <div className="flex justify-between text-[11.5px] text-[#475569]">
                          <span>Polygon fill opacity</span>
                          <span className="font-mono-num font-medium text-[#0B1524]">
                            {Math.round(fillOpacity * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.15}
                          max={0.7}
                          step={0.05}
                          value={fillOpacity}
                          onChange={(e) => setFillOpacity(Number(e.target.value))}
                          className="w-full accent-[#0F6B5C]"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                type="button"
                onClick={toggleFullscreen}
                title={inFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                aria-label={inFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-[#0B1524]/14 rounded-md text-[12px] font-medium text-[#0B1524] shadow-[0_2px_8px_rgba(11,21,36,0.08)] hover:bg-[#F5F5F2] transition-colors whitespace-nowrap"
              >
                {inFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5 text-[#0F6B5C]" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5 text-[#0F6B5C]" />
                )}
                <span className="hidden sm:inline">{inFullscreen ? 'Exit' : 'Fullscreen'}</span>
              </button>
            </div>

            {/* Fullscreen Floating Legend */}
            {inFullscreen && (
              <div className="hidden md:block absolute bottom-10 left-3 z-[450] bg-white border border-[#0B1524]/14 rounded-md shadow-[0_4px_16px_rgba(11,21,36,0.12)] p-3 max-w-xs">
                <button
                  type="button"
                  onClick={() => setLegendExpandedFs((v) => !v)}
                  className="w-full flex items-center justify-between text-[11.5px] font-semibold text-[#0B1524]"
                >
                  <span>Parcel Status Legend</span>
                  <span className="text-[#5F6B7A] font-normal ml-4">
                    {legendExpandedFs ? 'Hide' : 'Show'}
                  </span>
                </button>
                {legendExpandedFs && (
                  <div className="mt-2.5 space-y-1.5 text-[11.5px]">
                    {GIS_CATEGORIES.map((cat) => (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() =>
                          setCategoryFilter((curr) => (curr === cat.key ? 'All' : cat.key))
                        }
                        className="w-full flex items-center gap-2 text-left hover:opacity-80"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-[2px] border shrink-0"
                          style={{ backgroundColor: cat.fill, borderColor: cat.stroke }}
                        />
                        <span className="text-[#334155] flex-1">{cat.label}</span>
                        <span className="font-mono-num text-[#64748B]">
                          {categoryCounts[cat.key]}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Fullscreen Floating Side Inspector */}
            {inFullscreen && selectedParcel && (
              <div className="hidden xl:block absolute top-14 right-3 bottom-10 w-[370px] z-[450] bg-white border border-[#0B1524]/14 rounded-lg shadow-[0_12px_36px_-8px_rgba(11,21,36,0.22)] overflow-hidden">
                <ParcelDetailsPanel
                  parcel={selectedParcel}
                  linkedDocs={linkedDocs}
                  role={role}
                  copiedCoords={copiedCoords}
                  projectTitle={selectedProjectTitle}
                  onClose={() => setSelectedParcelId(null)}
                  onZoomTo={() => flyToParcel(selectedParcel)}
                  onCopyCoords={handleCopyCoords}
                  onRaiseGrievance={() =>
                    navigate(`/app/grievances?parcel=${selectedParcel.parcelCode}`)
                  }
                  onUpdateStatus={(st) =>
                    updateParcelStatus(
                      selectedParcel.id,
                      st,
                      'Updated directly from GIS Land Map inspector.'
                    )
                  }
                />
              </div>
            )}

            {/* Mobile Open-Details Pill if a parcel is selected */}
            {selectedParcel && !mobileSheetOpen && (
              <button
                type="button"
                onClick={() => setMobileSheetOpen(true)}
                className="xl:hidden absolute bottom-3 left-3 right-3 z-[450] flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#0B1524] text-[#FAF9F6] rounded-md shadow-[0_8px_24px_rgba(11,21,36,0.28)]"
              >
                <div className="min-w-0 text-left">
                  <p className="font-mono-num text-[11px] text-[#7DD3C4] truncate">
                    {selectedParcel.parcelCode} · Khasra {selectedParcel.khasraNo}
                  </p>
                  <p className="text-[13px] font-semibold truncate">{selectedParcel.ownerName}</p>
                </div>
                <span className="text-[12px] font-semibold whitespace-nowrap text-[#7DD3C4]">
                  View Details
                </span>
              </button>
            )}
          </div>

          {/* Live GIS Coordinate & Status Bar */}
          <div className="px-4 py-2 border-t border-[#0B1524]/8 bg-[#FAFAF8] flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11.5px] text-[#5F6B7A]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="font-mono-num">
                {cursorCoords
                  ? `${cursorCoords[0].toFixed(5)}°N, ${cursorCoords[1].toFixed(5)}°E`
                  : 'Move cursor over map'}
              </span>
              <span className="text-[#CBD5E1] hidden sm:inline" aria-hidden="true">
                |
              </span>
              <span className="font-mono-num">Zoom: {zoomLevel}</span>
              <span className="text-[#CBD5E1] hidden sm:inline" aria-hidden="true">
                |
              </span>
              <span>
                <strong className="font-mono-num text-[#0B1524]">{filteredParcels.length}</strong>{' '}
                parcels ({totalVisibleArea.toFixed(2)} ha)
              </span>
            </div>
            <span className="font-medium text-[#475569]">
              {BASEMAP_OPTIONS[basemap].shortLabel}
            </span>
          </div>

          {/* Interactive Color Legend */}
          {!inFullscreen && (
            <div className="px-4 py-3 border-t border-[#0B1524]/8 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
                  {colorMode === 'category'
                    ? 'Map Legend — Land Acquisition Categories (click to filter)'
                    : 'Map Legend — 8-Stage Detailed Workflow'}
                </p>
                {colorMode === 'workflow' && (
                  <button
                    type="button"
                    onClick={() => setColorMode('category')}
                    className="text-[11.5px] font-medium text-[#0F6B5C] hover:underline"
                  >
                    Switch to 5 Categories
                  </button>
                )}
              </div>

              {colorMode === 'category' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  {GIS_CATEGORIES.map((cat) => {
                    const active = categoryFilter === cat.key;
                    const dimmed = categoryFilter !== 'All' && !active;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => setCategoryFilter(active ? 'All' : cat.key)}
                        className={`text-left p-2 rounded-md border transition-all ${
                          active
                            ? 'border-[#0B1524]/30 bg-[#FAFAF8]'
                            : 'border-[#0B1524]/8 bg-white hover:bg-[#FAFAF8]'
                        } ${dimmed ? 'opacity-45 hover:opacity-85' : 'opacity-100'}`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-[2px] border shrink-0"
                            style={{
                              backgroundColor: cat.fill,
                              borderColor: cat.stroke,
                            }}
                          />
                          <span className="text-[11.5px] font-semibold text-[#0B1524] leading-tight">
                            {cat.label}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-[#5F6B7A] mt-1 leading-snug">
                          {cat.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px]">
                  {ALL_STATUSES.map((st) => (
                    <span key={st} className="inline-flex items-center gap-1.5 text-[#334155]">
                      <span
                        className="w-2.5 h-2.5 rounded-[2px] border"
                        style={{
                          backgroundColor: STATUS_COLORS[st].fill,
                          borderColor: STATUS_COLORS[st].stroke,
                        }}
                      />
                      {st}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Desktop Docked Parcel Details Side Panel */}
        {!inFullscreen && (
          <div className="hidden xl:flex xl:col-span-4 bg-white border border-[#0B1524]/10 rounded-lg overflow-hidden flex-col h-[742px]">
            <AnimatePresence mode="wait">
              {selectedParcel ? (
                <motion.div
                  key={selectedParcel.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className="h-full"
                >
                  <ParcelDetailsPanel
                    parcel={selectedParcel}
                    linkedDocs={linkedDocs}
                    role={role}
                    copiedCoords={copiedCoords}
                    projectTitle={selectedProjectTitle}
                    onClose={() => setSelectedParcelId(null)}
                    onZoomTo={() => flyToParcel(selectedParcel)}
                    onCopyCoords={handleCopyCoords}
                    onRaiseGrievance={() =>
                      navigate(`/app/grievances?parcel=${selectedParcel.parcelCode}`)
                    }
                    onUpdateStatus={(st) =>
                      updateParcelStatus(
                        selectedParcel.id,
                        st,
                        'Updated directly from GIS Land Map inspector.'
                      )
                    }
                  />
                </motion.div>
              ) : (
                <div className="p-8 h-full flex flex-col items-center justify-center text-center">
                  <div className="w-11 h-11 rounded-md bg-[#F5F5F2] border border-[#0B1524]/8 flex items-center justify-center mb-3.5">
                    <MapPin className="w-5 h-5 text-[#0F6B5C]" />
                  </div>
                  <h3 className="font-display text-[16px] font-bold text-[#0B1524]">
                    Select a land parcel
                  </h3>
                  <p className="text-[13px] text-[#5F6B7A] mt-1.5 max-w-xs leading-relaxed">
                    Click any polygon boundary on the map to inspect its Khasra, Khata, ownership,
                    acquisition status, and compensation record.
                  </p>
                </div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Responsive Mobile / Tablet Bottom Sheet Drawer */}
      <AnimatePresence>
        {mobileSheetOpen && selectedParcel && (
          <div className="xl:hidden fixed inset-0 z-[100] flex items-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMobileSheetOpen(false)}
              className="absolute inset-0 bg-[#0B1524]/45"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              role="dialog"
              aria-modal="true"
              aria-label="Parcel details"
              className="relative z-10 w-full h-[84vh] bg-white rounded-t-xl border-t border-[#0B1524]/14 shadow-[0_-12px_36px_rgba(11,21,36,0.22)] overflow-hidden flex flex-col"
            >
              <div className="pt-2 pb-1 flex justify-center bg-[#FAFAF8] shrink-0">
                <span className="w-10 h-1 rounded-full bg-[#CBD5E1]" aria-hidden="true" />
              </div>
              <div className="flex-1 min-h-0">
                <ParcelDetailsPanel
                  parcel={selectedParcel}
                  linkedDocs={linkedDocs}
                  role={role}
                  copiedCoords={copiedCoords}
                  projectTitle={selectedProjectTitle}
                  onClose={() => setMobileSheetOpen(false)}
                  onZoomTo={() => {
                    setMobileSheetOpen(false);
                    flyToParcel(selectedParcel);
                  }}
                  onCopyCoords={handleCopyCoords}
                  onRaiseGrievance={() =>
                    navigate(`/app/grievances?parcel=${selectedParcel.parcelCode}`)
                  }
                  onUpdateStatus={(st) =>
                    updateParcelStatus(
                      selectedParcel.id,
                      st,
                      'Updated directly from GIS Land Map inspector.'
                    )
                  }
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
