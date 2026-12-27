import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Map as MapIcon, Plus, RotateCcw, Search } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { AcquisitionStatus, LandClassification, LandParcel } from '../../types/bhusetu';
import {
  STATUS_COLORS,
  downloadCSV,
  formatHectares,
  formatINRFromLakhs,
  haToSqm,
} from '../../utils/format';
import {
  Drawer,
  EmptyState,
  Modal,
  PageHeader,
  StatusText,
} from '../../components/shared/Primitives';
import {
  PaginationBar,
  SortDirection,
  SortableTh,
} from '../../components/shared/DataTableParts';

type ParcelSortKey =
  | 'parcelCode'
  | 'ownerName'
  | 'areaHectares'
  | 'acquisitionStatus'
  | 'assessedAmountLakhs';

export const LandRecordsPage: React.FC = () => {
  const { parcels, projects, role, addParcel, updateParcelStatus } = useBhuSetu();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [classificationFilter, setClassificationFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortKey, setSortKey] = useState<ParcelSortKey>('parcelCode');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const [selectedParcel, setSelectedParcel] = useState<LandParcel | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    district: 'Lucknow',
    tehsil: 'Mohanlalganj',
    village: '',
    surveyNo: '',
    khasraNo: '',
    khataNo: '',
    ownerName: '',
    areaHectares: '1.50',
    classification: 'Agricultural' as LandClassification,
    projectId: projects[0]?.id || 'PRJ-LKO-01',
  });

  const baseParcels = useMemo(
    () =>
      role === 'citizen'
        ? parcels.filter((p) => p.ownerName === 'Ramesh Chandra Verma' || p.village === 'Atrauli')
        : parcels,
    [parcels, role]
  );

  const hasFilters =
    query.trim() !== '' ||
    districtFilter !== 'All' ||
    classificationFilter !== 'All' ||
    statusFilter !== 'All';

  const resetFilters = () => {
    setQuery('');
    setDistrictFilter('All');
    setClassificationFilter('All');
    setStatusFilter('All');
    setPage(1);
  };

  const handleSort = (key: string) => {
    const typed = key as ParcelSortKey;
    if (sortKey === typed) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(typed);
      setSortDir('asc');
    }
    setPage(1);
  };

  const filteredAndSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = baseParcels.filter((p) => {
      if (districtFilter !== 'All' && p.district !== districtFilter) return false;
      if (classificationFilter !== 'All' && p.classification !== classificationFilter) return false;
      if (statusFilter !== 'All' && p.acquisitionStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        p.parcelCode.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q) ||
        p.village.toLowerCase().includes(q) ||
        p.tehsil.toLowerCase().includes(q) ||
        p.khasraNo.toLowerCase().includes(q) ||
        p.khataNo.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv), 'en', { numeric: true });
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [baseParcels, query, districtFilter, classificationFilter, statusFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(
    () => filteredAndSorted.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredAndSorted, safePage, pageSize]
  );

  const handleExport = () => {
    downloadCSV(
      'bhusetu-land-records-demo.csv',
      [
        'Parcel ID',
        'District',
        'Tehsil',
        'Village',
        'Survey No',
        'Khasra No',
        'Khata No',
        'Owner',
        'Area (ha)',
        'Classification',
        'Acquisition Status',
        'Assessed (INR Lakhs)',
      ],
      filteredAndSorted.map((p) => [
        p.parcelCode,
        p.district,
        p.tehsil,
        p.village,
        p.surveyNo,
        p.khasraNo,
        p.khataNo,
        p.ownerName,
        p.areaHectares,
        p.classification,
        p.acquisitionStatus,
        p.assessedAmountLakhs,
      ])
    );
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.village.trim() || !form.khasraNo.trim() || !form.ownerName.trim()) return;
    addParcel({
      district: form.district,
      tehsil: form.tehsil.trim() || 'Sadar',
      village: form.village.trim(),
      surveyNo: form.surveyNo.trim() || `SRV-${Math.floor(700 + Math.random() * 200)}/A`,
      khasraNo: form.khasraNo.trim(),
      khataNo: form.khataNo.trim() || `KH-0${Math.floor(4000 + Math.random() * 5000)}`,
      ownerName: form.ownerName.trim(),
      areaHectares: Math.max(0.1, Number(form.areaHectares) || 1.2),
      classification: form.classification,
      projectId: form.projectId,
    });
    setAddOpen(false);
    setForm({
      ...form,
      village: '',
      surveyNo: '',
      khasraNo: '',
      khataNo: '',
      ownerName: '',
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: 'BhuSetu', to: '/app' },
          { label: 'Land Operations' },
          { label: role === 'citizen' ? 'My Land Records' : 'Land Records' },
        ]}
        title={role === 'citizen' ? 'My Land Records' : 'Digital Land Records'}
        description="Searchable schedule of Uttar Pradesh demo parcels with Khasra, Khata, and acquisition stage tracking."
        actions={
          <>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium bg-white border border-[#0B1524]/12 rounded-md text-[#0B1524] hover:bg-[#F5F5F2] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            {(role === 'admin' || role === 'state_admin' || role === 'officer') && (
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold bg-[#0B1524] text-[#FAF9F6] rounded-md hover:bg-[#152338] transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Demo Parcel
              </button>
            )}
          </>
        }
      />

      {/* Filter Toolbar */}
      <div className="bg-white border border-[#0B1524]/10 rounded-lg p-3 flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search owner, village, parcel ID, Khasra, or Khata..."
            className="w-full pl-8 pr-3 py-1.5 text-[13px] bg-[#FAFAF8] border border-[#0B1524]/10 rounded-md focus:outline-none focus:border-[#0F6B5C]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={districtFilter}
            onChange={(e) => {
              setDistrictFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by district"
            className="px-2.5 py-1.5 text-[12.5px] bg-[#FAFAF8] border border-[#0B1524]/10 rounded-md text-[#0B1524] focus:border-[#0F6B5C]"
          >
            <option value="All">All Districts</option>
            <option value="Lucknow">Lucknow</option>
            <option value="Gorakhpur">Gorakhpur</option>
          </select>
          <select
            value={classificationFilter}
            onChange={(e) => {
              setClassificationFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by land classification"
            className="px-2.5 py-1.5 text-[12.5px] bg-[#FAFAF8] border border-[#0B1524]/10 rounded-md text-[#0B1524] focus:border-[#0F6B5C]"
          >
            <option value="All">All Classifications</option>
            <option value="Agricultural">Agricultural</option>
            <option value="Commercial">Commercial</option>
            <option value="Residential">Residential</option>
            <option value="Industrial">Industrial</option>
            <option value="Gram Sabha">Gram Sabha</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by acquisition status"
            className="px-2.5 py-1.5 text-[12.5px] bg-[#FAFAF8] border border-[#0B1524]/10 rounded-md text-[#0B1524] focus:border-[#0F6B5C]"
          >
            <option value="All">All Statuses</option>
            {Object.keys(STATUS_COLORS).map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12.5px] font-medium text-[#5A6577] hover:text-[#0B1524] rounded-md hover:bg-[#F1F1EE] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {filteredAndSorted.length === 0 ? (
        <EmptyState
          title="No matching parcels found"
          description="Try broadening your search keywords or resetting district, classification, and status filters."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold bg-[#0B1524] text-white rounded-md hover:bg-[#152338] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="bg-white border border-[#0B1524]/10 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#0B1524]/8 bg-[#FAFAF8]">
                  <SortableTh
                    label="Parcel ID"
                    sortKey="parcelCode"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                  />
                  <SortableTh
                    label="Owner Name"
                    sortKey="ownerName"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                  />
                  <th className="py-2.5 px-4 whitespace-nowrap text-[11.5px] font-semibold tracking-[0.01em] text-[#5F6B7A]">
                    Village / District
                  </th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-[11.5px] font-semibold tracking-[0.01em] text-[#5F6B7A]">
                    Khasra / Khata
                  </th>
                  <SortableTh
                    label="Area (ha)"
                    sortKey="areaHectares"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                    align="right"
                  />
                  <th className="py-2.5 px-4 whitespace-nowrap text-[11.5px] font-semibold tracking-[0.01em] text-[#5F6B7A]">
                    Classification
                  </th>
                  <SortableTh
                    label="Acquisition Status"
                    sortKey="acquisitionStatus"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                  />
                  <SortableTh
                    label="Award (Demo)"
                    sortKey="assessedAmountLakhs"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                    align="right"
                  />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0B1524]/6 text-[13px]">
                {paginatedRows.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedParcel(p)}
                    className="hover:bg-[#F7F7F4] cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono-num text-[12px] font-medium text-[#0B1524] whitespace-nowrap">
                      {p.parcelCode}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#0B1524] whitespace-nowrap">
                      {p.ownerName}
                    </td>
                    <td className="py-3 px-4 text-[#475569] whitespace-nowrap">
                      {p.village}, {p.district}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-[12px] text-[#475569] whitespace-nowrap">
                      {p.khasraNo} · {p.khataNo}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-right text-[#0B1524] whitespace-nowrap">
                      {p.areaHectares.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-[#475569] whitespace-nowrap">{p.classification}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusText
                        label={p.acquisitionStatus}
                        color={STATUS_COLORS[p.acquisitionStatus].stroke}
                      />
                    </td>
                    <td className="py-3 px-4 font-mono-num text-right text-[#0B1524] whitespace-nowrap">
                      {p.assessedAmountLakhs > 0 ? formatINRFromLakhs(p.assessedAmountLakhs) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar
            totalItems={filteredAndSorted.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            itemLabel="parcels"
          />
        </div>
      )}

      {/* Parcel Detail Drawer */}
      <Drawer
        open={selectedParcel !== null}
        onClose={() => setSelectedParcel(null)}
        title={selectedParcel?.ownerName || ''}
        subtitle={
          selectedParcel
            ? `${selectedParcel.parcelCode} · ${selectedParcel.village}, ${selectedParcel.district}`
            : ''
        }
      >
        {selectedParcel && (
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#0B1524]/8">
              <StatusText
                label={selectedParcel.acquisitionStatus}
                color={STATUS_COLORS[selectedParcel.acquisitionStatus].stroke}
              />
              <button
                type="button"
                onClick={() => navigate(`/app/map?parcel=${selectedParcel.id}`)}
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0F6B5C] hover:text-[#0B5448]"
              >
                <MapIcon className="w-4 h-4" />
                View on GIS Map
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-[13px]">
              <div>
                <p className="text-[11.5px] text-[#5F6B7A]">State / District</p>
                <p className="font-medium text-[#0B1524] mt-0.5">
                  {selectedParcel.state}, {selectedParcel.district}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#5F6B7A]">Tehsil / Village</p>
                <p className="font-medium text-[#0B1524] mt-0.5">
                  {selectedParcel.tehsil} · {selectedParcel.village}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#5F6B7A]">Survey Number</p>
                <p className="font-mono-num font-medium text-[#0B1524] mt-0.5">
                  {selectedParcel.surveyNo}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#5F6B7A]">Khasra / Khata</p>
                <p className="font-mono-num font-medium text-[#0B1524] mt-0.5">
                  {selectedParcel.khasraNo} / {selectedParcel.khataNo}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#5F6B7A]">Total Area</p>
                <p className="font-mono-num font-medium text-[#0B1524] mt-0.5">
                  {formatHectares(selectedParcel.areaHectares)} ({haToSqm(selectedParcel.areaHectares)} m²)
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#5F6B7A]">Classification</p>
                <p className="font-medium text-[#0B1524] mt-0.5">{selectedParcel.classification}</p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#5F6B7A]">Verification</p>
                <p className="font-medium text-[#0B1524] mt-0.5">
                  {selectedParcel.verificationStatus}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#5F6B7A]">Contact (Masked)</p>
                <p className="font-mono-num font-medium text-[#0B1524] mt-0.5">
                  {selectedParcel.ownerPhoneMasked}
                </p>
              </div>
            </div>

            <div className="p-4 bg-[#FAFAF8] border border-[#0B1524]/8 rounded-lg space-y-2 text-[13px]">
              <p className="text-[11.5px] font-medium text-[#5F6B7A]">
                Illustrative Compensation Record (Demo)
              </p>
              <div className="flex justify-between">
                <span className="text-[#475569]">Assessed Award</span>
                <span className="font-mono-num font-semibold text-[#0B1524]">
                  {selectedParcel.assessedAmountLakhs > 0
                    ? formatINRFromLakhs(selectedParcel.assessedAmountLakhs)
                    : 'Not Assessed'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569]">Disbursed Amount</span>
                <span className="font-mono-num font-semibold text-[#0F6B5C]">
                  {formatINRFromLakhs(selectedParcel.disbursedAmountLakhs)}
                </span>
              </div>
            </div>

            {(role === 'admin' || role === 'state_admin' || role === 'officer') && (
              <div>
                <label className="block text-[12px] font-medium text-[#5F6B7A] mb-1.5">
                  Update Acquisition Stage
                </label>
                <select
                  value={selectedParcel.acquisitionStatus}
                  onChange={(e) => {
                    const next = e.target.value as AcquisitionStatus;
                    updateParcelStatus(selectedParcel.id, next);
                    setSelectedParcel({ ...selectedParcel, acquisitionStatus: next });
                  }}
                  className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-white focus:border-[#0F6B5C]"
                >
                  {Object.keys(STATUS_COLORS).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <p className="text-[11.5px] text-[#5F6B7A] mb-1">Remarks</p>
              <p className="text-[13px] text-[#475569] leading-relaxed">{selectedParcel.remarks}</p>
            </div>
          </div>
        )}
      </Drawer>

      {/* Add Demo Parcel Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Register New Demo Parcel"
        subtitle="Adds a synthetic Uttar Pradesh land parcel to the registry and GIS map."
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">District</label>
              <select
                value={form.district}
                onChange={(e) => setForm((s) => ({ ...s, district: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
              >
                <option value="Lucknow">Lucknow</option>
                <option value="Gorakhpur">Gorakhpur</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Tehsil</label>
              <input
                type="text"
                value={form.tehsil}
                onChange={(e) => setForm((s) => ({ ...s, tehsil: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Village</label>
              <input
                type="text"
                value={form.village}
                onChange={(e) => setForm((s) => ({ ...s, village: e.target.value }))}
                placeholder="e.g. Nigohan"
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
                required
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Owner Name</label>
              <input
                type="text"
                value={form.ownerName}
                onChange={(e) => setForm((s) => ({ ...s, ownerName: e.target.value }))}
                placeholder="Full name"
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Khasra No.</label>
              <input
                type="text"
                value={form.khasraNo}
                onChange={(e) => setForm((s) => ({ ...s, khasraNo: e.target.value }))}
                placeholder="142/1"
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
                required
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Khata No.</label>
              <input
                type="text"
                value={form.khataNo}
                onChange={(e) => setForm((s) => ({ ...s, khataNo: e.target.value }))}
                placeholder="KH-05201"
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Area (ha)</label>
              <input
                type="number"
                step="0.01"
                min="0.05"
                value={form.areaHectares}
                onChange={(e) => setForm((s) => ({ ...s, areaHectares: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">
                Classification
              </label>
              <select
                value={form.classification}
                onChange={(e) =>
                  setForm((s) => ({ ...s, classification: e.target.value as LandClassification }))
                }
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
              >
                <option value="Agricultural">Agricultural</option>
                <option value="Commercial">Commercial</option>
                <option value="Residential">Residential</option>
                <option value="Industrial">Industrial</option>
                <option value="Gram Sabha">Gram Sabha</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">
                Acquisition Project
              </label>
              <select
                value={form.projectId}
                onChange={(e) => setForm((s) => ({ ...s, projectId: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
              >
                {projects.map((pr) => (
                  <option key={pr.id} value={pr.id}>
                    {pr.code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="px-4 py-2 text-[13px] font-medium text-[#475569] hover:text-[#0B1524] rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold bg-[#0B1524] text-white rounded-md hover:bg-[#152338]"
            >
              Save Parcel
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
