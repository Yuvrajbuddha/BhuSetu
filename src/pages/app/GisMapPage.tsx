import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Download,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  PanelRightOpen,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { AcquisitionStatus, LandParcel } from '../../types/bhusetu';
import { STATUS_COLORS, formatHectares } from '../../utils/format';
import {
  BASEMAP_OPTIONS,
  DEMO_CORRIDORS,
  DISTRICT_BOUNDS,
  GIS_CATEGORIES,
  GisCategoryKey,
  MapBasemapId,
  exportParcelGeoJSON,
  findNearbyParcels,
  getParcelGisCategory,
  getParcelGisMeta,
} from '../../utils/gis';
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
  const corridorLayerRef = useRef<L.LayerGroup | null>(null);
  const nearbyLayerRef = useRef<L.LayerGroup | null>(null);
  const polygonLayerRef = useRef<L.LayerGroup | null>(null);

  // Basemap defaults to modern light cartographic style (CartoDB Positron)
  const [basemap, setBasemap] = useState<MapBasemapId>(
    preferredBasemap === 'satellite' ? 'satellite' : 'editorial'
  );
  const [showBoundaries, setShowBoundaries] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showCorridors, setShowCorridors] = useState(true);
  const [showNearbyLinks, setShowNearbyLinks] = useState(true);
  const [showSatLabels, setShowSatLabels] = useState(true);
  const [colorMode, setColorMode] = useState<'category' | 'workflow'>('category');
  const [fillOpacity, setFillOpacity] = useState(0.28);

  // Compact search & filter state
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [districtFilter, setDistrictFilter] = useState<'All' | 'Lucknow' | 'Gorakhpur'>('Lucknow');
  const [categoryFilter, setCategoryFilter] = useState<'All' | GisCategoryKey>('All');

  // Selection state (supports single & multi-select)
  const initialParcel = searchParams.get('parcel') || 'UP-LKO-001';
  const [selectedIds, setSelectedIds] = useState<string[]>([initialParcel]);
  const [primaryParcelId, setPrimaryParcelId] = useState<string | null>(initialParcel);
  const [multiSelectMode, setMultiSelectMode] = useState(false);

  // UI chrome state
  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [layerPanelOpen, setLayerPanelOpen] = useState(false);
  const [legendExpanded, setLegendExpanded] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cssFullscreenFallback, setCssFullscreenFallback] = useState(false);
  const [copiedCoords, setCopiedCoords] = useState(false);

  // Live cursor telemetry
  const [cursorCoords, setCursorCoords] = useState<[number, number] | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(13);

  const inFullscreen = isFullscreen || cssFullscreenFallback;

  const handleSelectBasemap = (next: MapBasemapId) => {
    setBasemap(next);
    setPreferredBasemap(next === 'satellite' ? 'satellite' : 'editorial');
  };

  // Parcels scoped by district
  const districtScopedParcels = useMemo(() => {
    return parcels.filter((p) => districtFilter === 'All' || p.district === districtFilter);
  }, [parcels, districtFilter]);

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

  // Instant search matches across ALL districts (Khasra, village, district, owner, Khata)
  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return parcels
      .filter(
        (p) =>
          p.khasraNo.toLowerCase().includes(q) ||
          p.village.toLowerCase().includes(q) ||
          p.district.toLowerCase().includes(q) ||
          p.parcelCode.toLowerCase().includes(q) ||
          p.khataNo.toLowerCase().includes(q) ||
          p.tehsil.toLowerCase().includes(q) ||
          p.ownerName.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [parcels, query]);

  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const selectedParcels = useMemo(
    () => parcels.filter((p) => selectedIdSet.has(p.id)),
    [parcels, selectedIdSet]
  );

  const primaryParcel: LandParcel | null = useMemo(() => {
    if (primaryParcelId) {
      const found = parcels.find((p) => p.id === primaryParcelId);
      if (found) return found;
    }
    return selectedParcels[0] || null;
  }, [parcels, primaryParcelId, selectedParcels]);

  const nearbyParcels = useMemo(() => {
    if (!primaryParcel || selectedParcels.length > 1) return [];
    return findNearbyParcels(primaryParcel, parcels, 4, 15);
  }, [primaryParcel, selectedParcels.length, parcels]);

  const nearbyIdSet = useMemo(
    () => new Set(nearbyParcels.map((n) => n.parcel.id)),
    [nearbyParcels]
  );

  const selectedProjectTitle = useMemo(() => {
    if (!primaryParcel) return undefined;
    return projects.find((pr) => pr.id === primaryParcel.projectId)?.title;
  }, [projects, primaryParcel]);

  const linkedDocs = useMemo(
    () =>
      primaryParcel ? documents.filter((d) => d.parcelCode === primaryParcel.parcelCode) : [],
    [documents, primaryParcel]
  );

  const totalVisibleArea = useMemo(
    () => filteredParcels.reduce((sum, p) => sum + p.areaHectares, 0),
    [filteredParcels]
  );

  const selectedTotalArea = useMemo(
    () => selectedParcels.reduce((sum, p) => sum + p.areaHectares, 0),
    [selectedParcels]
  );

  const hasActiveFilters = query.trim() !== '' || categoryFilter !== 'All';

  const resetFilters = () => {
    setQuery('');
    setCategoryFilter('All');
  };

  // Keep Leaflet map sized cleanly when collapsible panel or fullscreen changes
  const invalidateMapSoon = useCallback((delay = 220) => {
    window.setTimeout(() => {
      mapRef.current?.invalidateSize({ animate: false });
    }, delay);
  }, []);

  useEffect(() => {
    invalidateMapSoon(220);
  }, [panelOpen, inFullscreen, invalidateMapSoon]);

  // Fly & focus single parcel
  const flyToParcel = useCallback(
    (parcel: LandParcel, addToSelection = false) => {
      if (addToSelection) {
        setSelectedIds((prev) =>
          prev.includes(parcel.id) ? prev : [...prev, parcel.id]
        );
      } else {
        setSelectedIds([parcel.id]);
      }
      setPrimaryParcelId(parcel.id);
      setPanelOpen(true);
      if (window.innerWidth < 1024) {
        setMobileSheetOpen(true);
      }
      if (districtFilter !== 'All' && parcel.district !== districtFilter) {
        setDistrictFilter(parcel.district as 'Lucknow' | 'Gorakhpur');
      }
      window.setTimeout(() => {
        if (!mapRef.current) return;
        mapRef.current.flyToBounds(L.polygon(parcel.coordinates).getBounds(), {
          padding: [80, 80],
          maxZoom: 16,
          duration: 0.6,
        });
      }, 60);
    },
    [districtFilter]
  );

  const toggleMultiParcel = useCallback((parcel: LandParcel) => {
    setSelectedIds((prev) => {
      if (prev.includes(parcel.id)) {
        const next = prev.filter((id) => id !== parcel.id);
        setPrimaryParcelId((curr) => (curr === parcel.id ? next[0] || null : curr));
        return next;
      }
      setPrimaryParcelId(parcel.id);
      return [...prev, parcel.id];
    });
    setPanelOpen(true);
    if (window.innerWidth < 1024) {
      setMobileSheetOpen(true);
    }
  }, []);

  const removeFromSelection = useCallback((parcelId: string) => {
    setSelectedIds((prev) => {
      const next = prev.filter((id) => id !== parcelId);
      setPrimaryParcelId((curr) => (curr === parcelId ? next[0] || null : curr));
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
    setPrimaryParcelId(null);
    setMobileSheetOpen(false);
  }, []);

  const zoomToSelection = useCallback(() => {
    const map = mapRef.current;
    if (!map || selectedParcels.length === 0) return;
    const group = L.featureGroup(selectedParcels.map((p) => L.polygon(p.coordinates)));
    map.fitBounds(group.getBounds(), { padding: [70, 70], maxZoom: 16 });
  }, [selectedParcels]);

  const handleExport = useCallback(
    (list: LandParcel[], label?: string) => {
      if (list.length === 0) return;
      exportParcelGeoJSON(list);
      pushToast(
        'GeoJSON exported',
        label || `${list.length} illustrative parcel${list.length === 1 ? '' : 's'} downloaded.`,
        'success'
      );
    },
    [pushToast]
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [26.742, 80.985],
      zoom: 13,
      minZoom: 5,
      maxZoom: 19,
      zoomControl: false,
      attributionControl: true,
    });

    mapRef.current = map;
    corridorLayerRef.current = L.layerGroup().addTo(map);
    nearbyLayerRef.current = L.layerGroup().addTo(map);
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
    }, 150);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      satLabelsLayerRef.current = null;
      corridorLayerRef.current = null;
      nearbyLayerRef.current = null;
      polygonLayerRef.current = null;
    };
  }, []);

  // Update basemap tile layer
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

  // Corridor alignment overlay
  useEffect(() => {
    const layer = corridorLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showCorridors) return;

    DEMO_CORRIDORS.forEach((corridor) => {
      if (districtFilter !== 'All' && corridor.district !== districtFilter) return;
      const line = L.polyline(corridor.path, {
        color: basemap === 'satellite' ? '#FFFFFF' : '#334155',
        weight: 2,
        opacity: basemap === 'satellite' ? 0.72 : 0.36,
        dashArray: '7 6',
      });
      line.bindTooltip(corridor.name, {
        sticky: true,
        className: 'bhusetu-parcel-tooltip',
      });
      line.addTo(layer);
    });
  }, [showCorridors, districtFilter, basemap]);

  // Nearby proximity connector lines (when single parcel is selected)
  useEffect(() => {
    const layer = nearbyLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showNearbyLinks || !primaryParcel || selectedParcels.length > 1) return;

    nearbyParcels.forEach(({ parcel: np }) => {
      const connector = L.polyline([primaryParcel.center, np.center], {
        color: basemap === 'satellite' ? '#7DD3C4' : '#0F6B5C',
        weight: 1.25,
        opacity: 0.55,
        dashArray: '3 5',
        interactive: false,
      });
      connector.addTo(layer);
    });
  }, [showNearbyLinks, primaryParcel, selectedParcels.length, nearbyParcels, basemap]);

  // Draw parcel polygons with crisp distinct boundaries + selection double-stroke highlight
  useEffect(() => {
    const layer = polygonLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showBoundaries) return;

    const isDarkTiles = basemap === 'satellite';

    filteredParcels.forEach((parcel) => {
      const catMeta = getParcelGisMeta(parcel.acquisitionStatus);
      const stageMeta = STATUS_COLORS[parcel.acquisitionStatus];
      const strokeColor = colorMode === 'category' ? catMeta.stroke : stageMeta.stroke;
      const fillColor = colorMode === 'category' ? catMeta.fill : stageMeta.fill;
      const isSelected = selectedIdSet.has(parcel.id);
      const isNearby = !isSelected && showNearbyLinks && nearbyIdSet.has(parcel.id);
      const isDisputed = parcel.acquisitionStatus === 'Disputed';

      // High-contrast white halo beneath selected polygons for crisp geospatial standout
      if (isSelected) {
        const halo = L.polygon(parcel.coordinates, {
          color: '#FFFFFF',
          weight: 6.5,
          opacity: 0.92,
          fill: false,
          interactive: false,
        });
        halo.addTo(layer);
      }

      const poly = L.polygon(parcel.coordinates, {
        color: isSelected
          ? '#0B1524'
          : isNearby
          ? '#0F6B5C'
          : strokeColor,
        weight: isSelected ? 2.8 : isNearby ? 2.2 : 1.7,
        fillColor,
        fillOpacity: isSelected
          ? Math.min(0.68, fillOpacity + 0.24)
          : isNearby
          ? Math.min(0.5, fillOpacity + 0.08)
          : fillOpacity,
        dashArray:
          isDisputed && !isSelected
            ? '5 4'
            : isNearby
            ? '3 3'
            : undefined,
      });

      poly.bindTooltip(
        `<div style="line-height:1.4;min-width:176px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:2px">
            <strong style="font-family:'IBM Plex Mono',monospace;font-size:11px">${parcel.parcelCode}</strong>
            <span style="width:7px;height:7px;border-radius:1px;background:${fillColor};display:inline-block"></span>
          </div>
          <div style="font-weight:600;color:#FFFFFF">${parcel.ownerName}</div>
          <div style="color:#CBD5E1;font-size:11px">Khasra ${parcel.khasraNo} · ${parcel.village}, ${parcel.district}</div>
          <div style="color:#7DD3C4;font-size:11px;margin-top:2px">${catMeta.shortLabel} · ${formatHectares(parcel.areaHectares)}</div>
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
            fillOpacity: Math.min(0.65, fillOpacity + 0.16),
          });
        }
      });
      poly.on('mouseout', () => {
        if (!isSelected) {
          poly.setStyle({
            weight: isNearby ? 2.2 : 1.7,
            fillOpacity: isNearby ? Math.min(0.5, fillOpacity + 0.08) : fillOpacity,
          });
        }
      });
      poly.on('click', (evt: L.LeafletMouseEvent) => {
        const additive =
          multiSelectMode ||
          evt.originalEvent.shiftKey ||
          evt.originalEvent.ctrlKey ||
          evt.originalEvent.metaKey;

        if (additive) {
          toggleMultiParcel(parcel);
        } else {
          setSelectedIds([parcel.id]);
          setPrimaryParcelId(parcel.id);
          setPanelOpen(true);
          if (window.innerWidth < 1024) {
            setMobileSheetOpen(true);
          }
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
            html: `<div style="font-family:'IBM Plex Mono',monospace;font-size:${
              isSelected ? 10.5 : 9.5
            }px;font-weight:${isSelected ? 700 : 600};color:${
              isSelected ? '#FFFFFF' : isDarkTiles ? '#FFFFFF' : '#0B1524'
            };background:${
              isSelected
                ? '#0B1524'
                : isDarkTiles
                ? 'rgba(11,21,36,0.72)'
                : 'rgba(255,255,255,0.9)'
            };border:1px solid ${
              isSelected
                ? '#0B1524'
                : isNearby
                ? '#0F6B5C'
                : isDarkTiles
                ? 'rgba(255,255,255,0.28)'
                : 'rgba(11,21,36,0.16)'
            };border-radius:3px;padding:1px 4px;white-space:nowrap;transform:translate(-50%,-50%);pointer-events:none;">${
              parcel.khasraNo
            }</div>`,
            iconSize: [0, 0],
          }),
          interactive: false,
        });
        marker.addTo(layer);
      }
    });
  }, [
    filteredParcels,
    selectedIdSet,
    nearbyIdSet,
    showNearbyLinks,
    basemap,
    showBoundaries,
    showLabels,
    colorMode,
    fillOpacity,
    multiSelectMode,
    toggleMultiParcel,
  ]);

  // Fit bounds when district changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const targetParcels = parcels.filter(
      (p) => districtFilter === 'All' || p.district === districtFilter
    );
    if (districtFilter === 'All') {
      map.fitBounds(DISTRICT_BOUNDS.All, { padding: [48, 48], maxZoom: 11 });
    } else if (targetParcels.length > 0) {
      const group = L.featureGroup(targetParcels.map((p) => L.polygon(p.coordinates)));
      map.fitBounds(group.getBounds(), { padding: [64, 64], maxZoom: 14 });
    } else {
      map.fitBounds(DISTRICT_BOUNDS[districtFilter], { padding: [48, 48] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [districtFilter]);

  // Deep link (?parcel=...)
  useEffect(() => {
    const paramId = searchParams.get('parcel');
    if (!paramId) return;
    const found = parcels.find((p) => p.id === paramId || p.parcelCode === paramId);
    if (found) {
      flyToParcel(found);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Fullscreen handlers (native + CSS fallback)
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === workspaceRef.current);
      invalidateMapSoon(180);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (cssFullscreenFallback) {
          setCssFullscreenFallback(false);
          invalidateMapSoon(180);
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
  }, [cssFullscreenFallback, invalidateMapSoon]);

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
      invalidateMapSoon(180);
      return;
    }
    const el = workspaceRef.current;
    if (el && el.requestFullscreen) {
      try {
        await el.requestFullscreen();
        return;
      } catch {
        // Fallback when iframe restricts native fullscreen
      }
    }
    setCssFullscreenFallback(true);
    invalidateMapSoon(180);
  };

  const handleResetView = () => {
    const map = mapRef.current;
    if (!map) return;
    if (filteredParcels.length > 0) {
      const group = L.featureGroup(filteredParcels.map((p) => L.polygon(p.coordinates)));
      map.fitBounds(group.getBounds(), { padding: [64, 64], maxZoom: 14 });
    } else {
      map.fitBounds(DISTRICT_BOUNDS[districtFilter], { padding: [48, 48], maxZoom: 13 });
    }
  };

  const handleCopyCoords = () => {
    if (!primaryParcel) return;
    const text = `${primaryParcel.center[0].toFixed(5)}, ${primaryParcel.center[1].toFixed(5)}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedCoords(true);
    pushToast('Coordinates copied', text, 'info');
    window.setTimeout(() => setCopiedCoords(false), 1800);
  };

  return (
    <div
      ref={workspaceRef}
      className={
        cssFullscreenFallback
          ? 'fixed inset-0 z-[90] w-screen h-screen flex overflow-hidden bg-[#EEF0F2]'
          : isFullscreen
          ? 'w-screen h-screen flex overflow-hidden bg-[#EEF0F2]'
          : 'relative w-full h-[calc(100vh-50px)] min-h-[520px] flex overflow-hidden bg-[#EEF0F2]'
      }
    >
      {/* Full-Bleed Map Viewport */}
      <div className="relative flex-1 min-w-0 h-full overflow-hidden">
        <div ref={mapContainerRef} className="w-full h-full" />

        {/* TOP-LEFT: Compact Floating Search & Essential Filter Bar */}
        <div
          className={`absolute top-3 left-3 right-3 sm:right-auto z-[460] flex flex-col gap-1.5 ${
            panelOpen
              ? 'sm:max-w-[min(540px,calc(100%-164px))]'
              : 'sm:max-w-[min(540px,calc(100%-252px))]'
          }`}
        >
          <div className="flex items-center bg-white/95 backdrop-blur-md border border-[#0B1524]/12 rounded-[6px] shadow-[0_8px_24px_-10px_rgba(11,21,36,0.22)] h-10 px-1.5 gap-1">
            {/* Search input */}
            <div className="relative flex-1 min-w-[140px] flex items-center h-full">
              <Search className="w-3.5 h-3.5 text-[#64748B] ml-2 mr-2 shrink-0 pointer-events-none" />
              <input
                type="text"
                value={query}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Khasra, village, or district…"
                aria-label="Search Khasra number, village, or district"
                className="w-full h-full text-[12.5px] bg-transparent text-[#0B1524] placeholder:text-[#8A94A3] focus:outline-none pr-6"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-1.5 text-[#7A8594] hover:text-[#0B1524] p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <span className="hidden sm:block w-px h-5 bg-[#0B1524]/10 shrink-0" aria-hidden="true" />

            {/* Compact District Selector */}
            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value as 'All' | 'Lucknow' | 'Gorakhpur')}
              aria-label="Filter by district"
              className="hidden sm:block h-7 px-2 text-[12px] font-medium bg-transparent text-[#0B1524] rounded-[4px] hover:bg-[#F3F3F0] focus:outline-none cursor-pointer shrink-0"
            >
              <option value="Lucknow">Lucknow</option>
              <option value="Gorakhpur">Gorakhpur</option>
              <option value="All">All districts</option>
            </select>

            <span className="hidden md:block w-px h-5 bg-[#0B1524]/10 shrink-0" aria-hidden="true" />

            {/* Compact Acquisition Status Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | GisCategoryKey)}
              aria-label="Filter acquisition status"
              className="hidden md:block h-7 px-2 text-[12px] font-medium bg-transparent text-[#0B1524] rounded-[4px] hover:bg-[#F3F3F0] focus:outline-none cursor-pointer shrink-0 max-w-[146px]"
            >
              <option value="All">All statuses ({districtScopedParcels.length})</option>
              {GIS_CATEGORIES.map((cat) => (
                <option key={cat.key} value={cat.key}>
                  {cat.shortLabel} ({categoryCounts[cat.key]})
                </option>
              ))}
            </select>

            <span className="w-px h-5 bg-[#0B1524]/10 shrink-0" aria-hidden="true" />

            {/* Multi-select toggle */}
            <button
              type="button"
              onClick={() => setMultiSelectMode((v) => !v)}
              title="Toggle multi-select mode (or hold Shift + click)"
              aria-pressed={multiSelectMode}
              className={`h-7 px-2 rounded-[4px] inline-flex items-center gap-1 text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                multiSelectMode
                  ? 'bg-[#0F6B5C] text-white'
                  : 'text-[#526071] hover:text-[#0B1524] hover:bg-[#F3F3F0]'
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Select</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                title="Reset filters"
                aria-label="Reset filters"
                className="h-7 w-7 rounded-[4px] inline-flex items-center justify-center text-[#64748B] hover:text-[#0B1524] hover:bg-[#F3F3F0] transition-colors shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Mobile compact filter row (only below sm/md) */}
          <div className="flex sm:hidden items-center gap-1.5">
            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value as 'All' | 'Lucknow' | 'Gorakhpur')}
              aria-label="Filter by district"
              className="flex-1 h-8 px-2.5 text-[12px] font-medium bg-white/95 backdrop-blur-md border border-[#0B1524]/12 rounded-[6px] text-[#0B1524] shadow-sm"
            >
              <option value="Lucknow">Lucknow</option>
              <option value="Gorakhpur">Gorakhpur</option>
              <option value="All">All districts</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | GisCategoryKey)}
              aria-label="Filter acquisition status"
              className="flex-1 h-8 px-2.5 text-[12px] font-medium bg-white/95 backdrop-blur-md border border-[#0B1524]/12 rounded-[6px] text-[#0B1524] shadow-sm"
            >
              <option value="All">All statuses</option>
              {GIS_CATEGORIES.map((cat) => (
                <option key={cat.key} value={cat.key}>
                  {cat.shortLabel} ({categoryCounts[cat.key]})
                </option>
              ))}
            </select>
          </div>

          {/* Floating Search Results Dropdown */}
          <AnimatePresence>
            {searchFocused && query.trim().length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12 }}
                className="bg-white border border-[#0B1524]/12 rounded-[6px] shadow-[0_14px_32px_-10px_rgba(11,21,36,0.22)] max-h-[300px] overflow-y-auto divide-y divide-[#0B1524]/6"
              >
                {searchMatches.length === 0 ? (
                  <p className="px-3.5 py-3 text-[12px] text-[#64748B]">
                    No parcels match &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  searchMatches.map((p) => {
                    const cat = getParcelGisMeta(p.acquisitionStatus);
                    const isPicked = selectedIdSet.has(p.id);
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-[#F7F7F4] transition-colors"
                      >
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            flyToParcel(p, multiSelectMode);
                            setSearchFocused(false);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="text-[12px] font-semibold text-[#0B1524] truncate">
                            <span className="font-mono-num">Khasra {p.khasraNo}</span>
                            <span className="text-[#7A8594] font-normal"> · {p.parcelCode}</span>
                          </p>
                          <p className="text-[11px] text-[#64748B] truncate">
                            {p.village}, {p.district} — {p.ownerName}
                          </p>
                        </button>
                        <span
                          className="inline-flex items-center gap-1 text-[10.5px] font-medium whitespace-nowrap shrink-0"
                          style={{ color: cat.text }}
                        >
                          <span
                            className="w-2 h-2 rounded-[1px]"
                            style={{ backgroundColor: cat.fill }}
                          />
                          {cat.shortLabel}
                        </span>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            toggleMultiParcel(p);
                          }}
                          title={isPicked ? 'Remove from selection' : 'Add to selection'}
                          className={`h-6 w-6 rounded-[4px] inline-flex items-center justify-center shrink-0 transition-colors ${
                            isPicked
                              ? 'bg-[#0F6B5C] text-white'
                              : 'border border-[#0B1524]/12 text-[#64748B] hover:text-[#0F6B5C] hover:border-[#0F6B5C]'
                          }`}
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* TOP-RIGHT: Minimal Floating Layer, Fullscreen & Panel Controls */}
        <div className="flex absolute top-[94px] sm:top-3 right-3 z-[460] items-center gap-1.5">
          <div className="relative">
            <button
              type="button"
              onClick={() => setLayerPanelOpen((v) => !v)}
              aria-expanded={layerPanelOpen}
              className={`inline-flex items-center gap-1.5 h-9 px-3 text-[12px] font-medium rounded-[6px] border shadow-[0_6px_20px_-8px_rgba(11,21,36,0.2)] transition-colors whitespace-nowrap ${
                layerPanelOpen
                  ? 'bg-[#0B1524] text-white border-[#0B1524]'
                  : 'bg-white/95 backdrop-blur-md text-[#0B1524] border-[#0B1524]/12 hover:bg-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Layers</span>
            </button>

            <AnimatePresence>
              {layerPanelOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 3 }}
                  transition={{ duration: 0.13 }}
                  className="absolute right-0 top-full mt-2 w-[264px] bg-white border border-[#0B1524]/12 rounded-[6px] shadow-[0_16px_38px_-12px_rgba(11,21,36,0.24)] p-3.5 space-y-3.5 z-[500]"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-[#0B1524]/8">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0B1524]">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#0F6B5C]" />
                      Map layers &amp; style
                    </span>
                    <button
                      type="button"
                      onClick={() => setLayerPanelOpen(false)}
                      aria-label="Close layers"
                      className="text-[#64748B] hover:text-[#0B1524]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Base map */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#64748B]">Base map</p>
                    <div className="grid grid-cols-1 gap-1">
                      {(['editorial', 'osm', 'satellite'] as MapBasemapId[]).map((id) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handleSelectBasemap(id)}
                          className={`text-left px-2.5 py-1.5 text-[12px] font-medium rounded-[4px] border transition-colors ${
                            basemap === id
                              ? 'bg-[#EFF5F3] border-[#0F6B5C]/40 text-[#0B5448]'
                              : 'bg-white border-[#0B1524]/8 text-[#334155] hover:bg-[#F8F8F6]'
                          }`}
                        >
                          {BASEMAP_OPTIONS[id].label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Overlays */}
                  <div className="space-y-2 pt-2.5 border-t border-[#0B1524]/8 text-[12px] text-[#334155]">
                    <p className="text-[11px] font-semibold text-[#64748B]">Overlays</p>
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
                      <span>Khasra labels</span>
                      <input
                        type="checkbox"
                        checked={showLabels}
                        onChange={(e) => setShowLabels(e.target.checked)}
                        className="accent-[#0F6B5C] w-3.5 h-3.5"
                      />
                    </label>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span>Corridor alignment</span>
                      <input
                        type="checkbox"
                        checked={showCorridors}
                        onChange={(e) => setShowCorridors(e.target.checked)}
                        className="accent-[#0F6B5C] w-3.5 h-3.5"
                      />
                    </label>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span>Nearby parcel links</span>
                      <input
                        type="checkbox"
                        checked={showNearbyLinks}
                        onChange={(e) => setShowNearbyLinks(e.target.checked)}
                        className="accent-[#0F6B5C] w-3.5 h-3.5"
                      />
                    </label>
                    {basemap === 'satellite' && (
                      <label className="flex items-center justify-between cursor-pointer">
                        <span>Place labels</span>
                        <input
                          type="checkbox"
                          checked={showSatLabels}
                          onChange={(e) => setShowSatLabels(e.target.checked)}
                          className="accent-[#0F6B5C] w-3.5 h-3.5"
                        />
                      </label>
                    )}
                  </div>

                  {/* Coloring */}
                  <div className="space-y-1.5 pt-2.5 border-t border-[#0B1524]/8">
                    <p className="text-[11px] font-semibold text-[#64748B]">Polygon coloring</p>
                    <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#F3F3F0] rounded-[4px]">
                      <button
                        type="button"
                        onClick={() => setColorMode('category')}
                        className={`py-1 text-[11.5px] font-medium rounded-[3px] transition-colors ${
                          colorMode === 'category'
                            ? 'bg-white text-[#0B1524]'
                            : 'text-[#64748B] hover:text-[#0B1524]'
                        }`}
                      >
                        5 Categories
                      </button>
                      <button
                        type="button"
                        onClick={() => setColorMode('workflow')}
                        className={`py-1 text-[11.5px] font-medium rounded-[3px] transition-colors ${
                          colorMode === 'workflow'
                            ? 'bg-white text-[#0B1524]'
                            : 'text-[#64748B] hover:text-[#0B1524]'
                        }`}
                      >
                        8 Stages
                      </button>
                    </div>
                  </div>

                  {/* Fill opacity */}
                  <div className="space-y-1 pt-2.5 border-t border-[#0B1524]/8">
                    <div className="flex justify-between text-[11.5px] text-[#526071]">
                      <span>Fill opacity</span>
                      <span className="font-mono-num font-medium text-[#0B1524]">
                        {Math.round(fillOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.12}
                      max={0.65}
                      step={0.04}
                      value={fillOpacity}
                      onChange={(e) => setFillOpacity(Number(e.target.value))}
                      className="w-full accent-[#0F6B5C]"
                    />
                  </div>

                  {/* Export visible */}
                  <div className="pt-2.5 border-t border-[#0B1524]/8">
                    <button
                      type="button"
                      onClick={() => {
                        handleExport(filteredParcels);
                        setLayerPanelOpen(false);
                      }}
                      className="w-full h-8 inline-flex items-center justify-center gap-1.5 text-[12px] font-medium bg-[#F6F6F4] hover:bg-[#ECECE8] text-[#0B1524] rounded-[4px] transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-[#0F6B5C]" />
                      Export visible GeoJSON
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={inFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
            aria-label={inFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
            className="inline-flex items-center justify-center h-9 w-9 bg-white/95 backdrop-blur-md border border-[#0B1524]/12 rounded-[6px] text-[#0B1524] shadow-[0_6px_20px_-8px_rgba(11,21,36,0.2)] hover:bg-white transition-colors"
          >
            {inFullscreen ? (
              <Minimize2 className="w-4 h-4 text-[#0F6B5C]" />
            ) : (
              <Maximize2 className="w-4 h-4 text-[#0B1524]" />
            )}
          </button>

          {!panelOpen && (
            <button
              type="button"
              onClick={() => setPanelOpen(true)}
              title="Open parcel details panel"
              aria-label="Open parcel details panel"
              className="hidden lg:inline-flex items-center gap-1.5 h-9 px-3 bg-white/95 backdrop-blur-md border border-[#0B1524]/12 rounded-[6px] text-[12px] font-medium text-[#0B1524] shadow-[0_6px_20px_-8px_rgba(11,21,36,0.2)] hover:bg-white transition-colors whitespace-nowrap"
            >
              <PanelRightOpen className="w-3.5 h-3.5 text-[#0F6B5C]" />
              <span>Details</span>
            </button>
          )}
        </div>

        {/* BOTTOM-RIGHT: Clean Stacked Zoom & Fit Controls */}
        <div className="absolute bottom-8 right-3 z-[450] flex flex-col gap-1.5">
          <div className="flex flex-col bg-white/95 backdrop-blur-md border border-[#0B1524]/12 rounded-[6px] shadow-[0_6px_20px_-8px_rgba(11,21,36,0.2)] overflow-hidden">
            <button
              type="button"
              onClick={() => mapRef.current?.zoomIn()}
              title="Zoom in"
              aria-label="Zoom in"
              className="w-8 h-8 flex items-center justify-center text-[#0B1524] hover:bg-[#F3F3F0] border-b border-[#0B1524]/8 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => mapRef.current?.zoomOut()}
              title="Zoom out"
              aria-label="Zoom out"
              className="w-8 h-8 flex items-center justify-center text-[#0B1524] hover:bg-[#F3F3F0] border-b border-[#0B1524]/8 transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              title="Fit visible parcels"
              aria-label="Fit visible parcels"
              className="w-8 h-8 flex items-center justify-center text-[#0F6B5C] hover:bg-[#F3F3F0] transition-colors"
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="w-8 py-0.5 text-center text-[10px] font-mono-num font-medium text-[#526071] bg-white/90 backdrop-blur-sm border border-[#0B1524]/10 rounded-[4px]">
            Z{zoomLevel}
          </div>
        </div>

        {/* BOTTOM-LEFT: Elegant Collapsible Map Legend & Live Coordinates */}
        <div className="hidden sm:flex flex-col items-start gap-1.5 absolute bottom-6 left-3 z-[450]">
          <div className="bg-white/95 backdrop-blur-md border border-[#0B1524]/12 rounded-[6px] shadow-[0_6px_20px_-8px_rgba(11,21,36,0.18)] overflow-hidden min-w-[206px]">
            <button
              type="button"
              onClick={() => setLegendExpanded((v) => !v)}
              aria-expanded={legendExpanded}
              className="w-full px-3 py-2 flex items-center justify-between gap-4 text-[11.5px] font-semibold text-[#0B1524] hover:bg-[#F8F8F6] transition-colors"
            >
              <span>{colorMode === 'category' ? 'Parcel legend' : 'Workflow stages'}</span>
              {legendExpanded ? (
                <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5 text-[#64748B]" />
              )}
            </button>

            {legendExpanded && (
              <div className="px-2.5 pb-2.5 pt-1 border-t border-[#0B1524]/7 space-y-0.5">
                {colorMode === 'category' ? (
                  GIS_CATEGORIES.map((cat) => {
                    const active = categoryFilter === cat.key;
                    const dimmed = categoryFilter !== 'All' && !active;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => setCategoryFilter(active ? 'All' : cat.key)}
                        className={`w-full px-1.5 py-1 rounded-[4px] flex items-center justify-between gap-3 text-[11.5px] transition-colors ${
                          active ? 'bg-[#F1F1EE] font-semibold text-[#0B1524]' : 'hover:bg-[#F8F8F6] text-[#334155]'
                        } ${dimmed ? 'opacity-45 hover:opacity-85' : ''}`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-[2px] border shrink-0"
                            style={{ backgroundColor: cat.fill, borderColor: cat.stroke }}
                          />
                          <span>{cat.shortLabel}</span>
                        </span>
                        <span className="font-mono-num text-[11px] text-[#64748B]">
                          {categoryCounts[cat.key]}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <div className="space-y-1 px-1 py-0.5 text-[11px] text-[#334155]">
                    {ALL_STATUSES.map((st) => (
                      <div key={st} className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-[1px] border shrink-0"
                          style={{
                            backgroundColor: STATUS_COLORS[st].fill,
                            borderColor: STATUS_COLORS[st].stroke,
                          }}
                        />
                        <span>{st}</span>
                      </div>
                    ))}
                  </div>
                )}
                <p className="px-1.5 pt-1.5 mt-1 border-t border-[#0B1524]/6 text-[10px] text-[#7A8594]">
                  Illustrative demo data · not official records
                </p>
              </div>
            )}
          </div>

          <div className="px-2.5 py-1 bg-white/90 backdrop-blur-sm border border-[#0B1524]/10 rounded-[4px] flex items-center gap-2.5 text-[10.5px] font-mono-num text-[#526071]">
            <span>
              {cursorCoords
                ? `${cursorCoords[0].toFixed(4)}°N, ${cursorCoords[1].toFixed(4)}°E`
                : `${filteredParcels.length} parcels · ${totalVisibleArea.toFixed(1)} ha`}
            </span>
            <span className="text-[#CBD5E1]" aria-hidden="true">
              |
            </span>
            <span className="font-sans text-[#64748B]">
              {BASEMAP_OPTIONS[basemap].shortLabel}
            </span>
          </div>
        </div>

        {/* BOTTOM-CENTER: Contextual Multi-Select Bar */}
        <AnimatePresence>
          {selectedParcels.length > 1 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.16 }}
              className="hidden sm:flex absolute bottom-6 left-1/2 -translate-x-1/2 z-[460] items-center gap-3 px-3.5 h-10 bg-[#0B1524] text-white rounded-[6px] shadow-[0_12px_30px_-8px_rgba(11,21,36,0.4)] text-[12px] whitespace-nowrap"
            >
              <span className="font-medium tabular-nums">
                {selectedParcels.length} selected{' '}
                <span className="font-mono-num text-[#7DD3C4] ml-1">
                  {selectedTotalArea.toFixed(2)} ha
                </span>
              </span>
              <span className="w-px h-4 bg-white/15" aria-hidden="true" />
              <button
                type="button"
                onClick={zoomToSelection}
                className="text-white/90 hover:text-white font-medium transition-colors"
              >
                Fit
              </button>
              <button
                type="button"
                onClick={() => handleExport(selectedParcels)}
                className="text-[#7DD3C4] hover:text-white font-medium transition-colors"
              >
                Export
              </button>
              <button
                type="button"
                onClick={clearSelection}
                aria-label="Clear selection"
                className="text-white/60 hover:text-white transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Floating Selection Summary Bar */}
        {selectedParcels.length > 0 && !mobileSheetOpen && (
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className="lg:hidden absolute bottom-4 left-3 right-14 z-[460] flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#0B1524] text-white rounded-[6px] shadow-[0_10px_28px_rgba(11,21,36,0.32)]"
          >
            <div className="min-w-0 text-left">
              <p className="font-mono-num text-[10.5px] text-[#7DD3C4] truncate">
                {selectedParcels.length > 1
                  ? `${selectedParcels.length} parcels · ${selectedTotalArea.toFixed(2)} ha`
                  : `${primaryParcel?.parcelCode} · Khasra ${primaryParcel?.khasraNo}`}
              </p>
              <p className="text-[12.5px] font-semibold truncate">
                {selectedParcels.length > 1
                  ? 'View selection summary'
                  : primaryParcel?.ownerName}
              </p>
            </div>
            <span className="text-[11.5px] font-semibold text-[#7DD3C4] whitespace-nowrap">
              Details
            </span>
          </button>
        )}
      </div>

      {/* RIGHT: Clean Collapsible Parcel Information Sidebar (Desktop) */}
      <AnimatePresence initial={false}>
        {panelOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 356, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="hidden lg:flex flex-col shrink-0 h-full bg-white border-l border-[#0B1524]/10 overflow-hidden z-[470]"
          >
            <div className="w-[356px] h-full flex flex-col">
              {primaryParcel ? (
                <ParcelDetailsPanel
                  parcel={primaryParcel}
                  selectedParcels={selectedParcels}
                  nearbyParcels={nearbyParcels}
                  linkedDocs={linkedDocs}
                  role={role}
                  copiedCoords={copiedCoords}
                  projectTitle={selectedProjectTitle}
                  onCollapse={() => setPanelOpen(false)}
                  onClose={clearSelection}
                  onZoomTo={() => flyToParcel(primaryParcel)}
                  onCopyCoords={handleCopyCoords}
                  onRaiseGrievance={() =>
                    navigate(`/app/grievances?parcel=${primaryParcel.parcelCode}`)
                  }
                  onUpdateStatus={(st) =>
                    updateParcelStatus(
                      primaryParcel.id,
                      st,
                      'Updated directly from GIS Land Map inspector.'
                    )
                  }
                  onSelectParcel={(p) => flyToParcel(p)}
                  onToggleMultiParcel={toggleMultiParcel}
                  onRemoveFromSelection={removeFromSelection}
                  onClearSelection={clearSelection}
                  onExportSelected={handleExport}
                  onZoomToSelection={zoomToSelection}
                />
              ) : (
                <div className="flex flex-col h-full bg-white">
                  <div className="px-4 py-3 border-b border-[#0B1524]/8 flex items-center justify-between bg-[#FBFBFA]">
                    <span className="text-[12.5px] font-semibold text-[#0B1524]">
                      Parcel Inspector
                    </span>
                    <button
                      type="button"
                      onClick={() => setPanelOpen(false)}
                      aria-label="Collapse panel"
                      className="p-1.5 rounded-[4px] text-[#64748B] hover:text-[#0B1524] hover:bg-[#ECECE8]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex-1 p-8 flex flex-col items-center justify-center text-center">
                    <div className="w-10 h-10 rounded-[6px] bg-[#F3F3F0] flex items-center justify-center mb-3">
                      <MapPin className="w-4 h-4 text-[#0F6B5C]" />
                    </div>
                    <h3 className="font-display text-[15px] font-bold text-[#0B1524]">
                      Select a parcel
                    </h3>
                    <p className="text-[12.5px] text-[#64748B] mt-1.5 max-w-[240px] leading-relaxed">
                      Click any boundary on the map to view Khasra records, ownership, acquisition
                      stage, and nearby parcels. Hold Shift or toggle Select to pick multiple.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Mobile / Tablet Bottom Sheet Inspector */}
      <AnimatePresence>
        {mobileSheetOpen && primaryParcel && (
          <div className="lg:hidden fixed inset-0 z-[120] flex items-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              onClick={() => setMobileSheetOpen(false)}
              className="absolute inset-0 bg-[#0B1524]/40"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              role="dialog"
              aria-modal="true"
              aria-label="Parcel details"
              className="relative z-10 w-full h-[80vh] bg-white rounded-t-[10px] border-t border-[#0B1524]/12 shadow-[0_-12px_36px_rgba(11,21,36,0.22)] overflow-hidden flex flex-col"
            >
              <div className="pt-2 pb-1 flex justify-center bg-[#FBFBFA] shrink-0">
                <span className="w-9 h-1 rounded-full bg-[#CBD5E1]" aria-hidden="true" />
              </div>
              <div className="flex-1 min-h-0">
                <ParcelDetailsPanel
                  parcel={primaryParcel}
                  selectedParcels={selectedParcels}
                  nearbyParcels={nearbyParcels}
                  linkedDocs={linkedDocs}
                  role={role}
                  copiedCoords={copiedCoords}
                  projectTitle={selectedProjectTitle}
                  onClose={() => setMobileSheetOpen(false)}
                  onZoomTo={() => {
                    setMobileSheetOpen(false);
                    flyToParcel(primaryParcel);
                  }}
                  onCopyCoords={handleCopyCoords}
                  onRaiseGrievance={() =>
                    navigate(`/app/grievances?parcel=${primaryParcel.parcelCode}`)
                  }
                  onUpdateStatus={(st) =>
                    updateParcelStatus(
                      primaryParcel.id,
                      st,
                      'Updated directly from GIS Land Map inspector.'
                    )
                  }
                  onSelectParcel={(p) => {
                    setMobileSheetOpen(false);
                    flyToParcel(p);
                  }}
                  onToggleMultiParcel={toggleMultiParcel}
                  onRemoveFromSelection={removeFromSelection}
                  onClearSelection={clearSelection}
                  onExportSelected={handleExport}
                  onZoomToSelection={() => {
                    setMobileSheetOpen(false);
                    zoomToSelection();
                  }}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
