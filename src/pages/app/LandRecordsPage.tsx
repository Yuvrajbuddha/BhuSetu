import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Map as MapIcon, Plus } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { AcquisitionStatus, LandClassification, LandParcel } from '../../types/bhusetu';
import {
  STATUS_COLORS,
  formatHectares,
  formatINRFromLakhs,
  haToSqm,
} from '../../utils/format';
import {
  Drawer,
  Modal,
  PageHeader,
} from '../../components/shared/Primitives';
import {
  BulkActionItem,
  DataTable,
  DataTableColumn,
  RowActionItem,
  StatusBadge,
} from '../../components/shared/DataTable';

export const LandRecordsPage: React.FC = () => {
  const { parcels, projects, role, addParcel, updateParcelStatus, pushToast } = useBhuSetu();
  const navigate = useNavigate();

  const [districtFilter, setDistrictFilter] = useState('All');
  const [classificationFilter, setClassificationFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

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

  const canManage = role === 'admin' || role === 'state_admin' || role === 'officer';

  const baseParcels = useMemo(
    () =>
      role === 'citizen'
        ? parcels.filter((p) => p.ownerName === 'Ramesh Chandra Verma' || p.village === 'Atrauli')
        : parcels,
    [parcels, role]
  );

  const districts = useMemo(
    () => Array.from(new Set(baseParcels.map((p) => p.district))).sort(),
    [baseParcels]
  );

  const filteredParcels = useMemo(() => {
    return baseParcels.filter((p) => {
      if (districtFilter !== 'All' && p.district !== districtFilter) return false;
      if (classificationFilter !== 'All' && p.classification !== classificationFilter) return false;
      if (statusFilter !== 'All' && p.acquisitionStatus !== statusFilter) return false;
      return true;
    });
  }, [baseParcels, districtFilter, classificationFilter, statusFilter]);

  const hasFilters =
    districtFilter !== 'All' || classificationFilter !== 'All' || statusFilter !== 'All';

  const resetFilters = () => {
    setDistrictFilter('All');
    setClassificationFilter('All');
    setStatusFilter('All');
  };

  const columns = useMemo<DataTableColumn<LandParcel>[]>(
    () => [
      {
        id: 'parcelCode',
        label: 'Parcel ID',
        sortable: true,
        hideable: false,
        sortValue: (p) => p.parcelCode,
        exportValue: (p) => p.parcelCode,
        render: (p) => (
          <span className="font-mono-num text-[12px] font-medium text-[#0B1524] dark:text-[#EDF1F5] whitespace-nowrap">
            {p.parcelCode}
          </span>
        ),
      },
      {
        id: 'ownerName',
        label: 'Owner',
        sortable: true,
        sortValue: (p) => p.ownerName,
        exportValue: (p) => p.ownerName,
        render: (p) => (
          <div className="min-w-[150px]">
            <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] whitespace-nowrap">{p.ownerName}</p>
            <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E] whitespace-nowrap">
              {p.village}, {p.district}
            </p>
          </div>
        ),
      },
      {
        id: 'khasra',
        label: 'Khasra / Khata',
        sortable: true,
        sortValue: (p) => p.khasraNo,
        exportValue: (p) => `${p.khasraNo} / ${p.khataNo}`,
        render: (p) => (
          <span className="font-mono-num text-[12px] text-[#526071] dark:text-[#97A3B4] whitespace-nowrap">
            {p.khasraNo} · {p.khataNo}
          </span>
        ),
      },
      {
        id: 'tehsil',
        label: 'Tehsil',
        sortable: true,
        defaultHidden: true,
        sortValue: (p) => p.tehsil,
        exportValue: (p) => p.tehsil,
        render: (p) => <span className="text-[#526071] dark:text-[#97A3B4] whitespace-nowrap">{p.tehsil}</span>,
      },
      {
        id: 'areaHectares',
        label: 'Area (ha)',
        align: 'right',
        sortable: true,
        sortValue: (p) => p.areaHectares,
        exportValue: (p) => p.areaHectares,
        render: (p) => (
          <span className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5] whitespace-nowrap">
            {p.areaHectares.toFixed(2)}
          </span>
        ),
      },
      {
        id: 'classification',
        label: 'Classification',
        sortable: true,
        sortValue: (p) => p.classification,
        exportValue: (p) => p.classification,
        render: (p) => <span className="text-[#526071] dark:text-[#97A3B4] whitespace-nowrap">{p.classification}</span>,
      },
      {
        id: 'verificationStatus',
        label: 'Verification',
        sortable: true,
        defaultHidden: true,
        sortValue: (p) => p.verificationStatus,
        exportValue: (p) => p.verificationStatus,
        render: (p) => {
          const color =
            p.verificationStatus === 'Verified'
              ? '#0F6B5C'
              : p.verificationStatus === 'Disputed'
              ? '#B91C1C'
              : '#B45309';
          return <StatusBadge label={p.verificationStatus} color={color} />;
        },
      },
      {
        id: 'acquisitionStatus',
        label: 'Status',
        sortable: true,
        sortValue: (p) => p.acquisitionStatus,
        exportValue: (p) => p.acquisitionStatus,
        render: (p) => (
          <StatusBadge
            label={p.acquisitionStatus}
            color={STATUS_COLORS[p.acquisitionStatus].stroke}
          />
        ),
      },
      {
        id: 'assessedAmountLakhs',
        label: 'Award (Demo)',
        align: 'right',
        sortable: true,
        sortValue: (p) => p.assessedAmountLakhs,
        exportValue: (p) => p.assessedAmountLakhs,
        render: (p) => (
          <span className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5] whitespace-nowrap">
            {p.assessedAmountLakhs > 0 ? formatINRFromLakhs(p.assessedAmountLakhs) : '—'}
          </span>
        ),
      },
      {
        id: 'lastUpdated',
        label: 'Updated',
        sortable: true,
        defaultHidden: true,
        sortValue: (p) => p.lastUpdated,
        exportValue: (p) => p.lastUpdated,
        render: (p) => (
          <span className="font-mono-num text-[11.5px] text-[#64748B] dark:text-[#8C99AB] whitespace-nowrap">
            {p.lastUpdated}
          </span>
        ),
      },
    ],
    []
  );

  const bulkActions = useMemo<BulkActionItem<LandParcel>[]>(() => {
    if (!canManage) return [];
    return [
      {
        label: 'Mark Notified',
        tone: 'default',
        onSelect: (rows) => {
          rows.forEach((p) => updateParcelStatus(p.id, 'Notified'));
          pushToast(
            'Bulk status updated',
            `${rows.length} parcel${rows.length === 1 ? '' : 's'} marked Notified.`,
            'success'
          );
        },
      },
      {
        label: 'Mark Under Assessment',
        tone: 'accent',
        onSelect: (rows) => {
          rows.forEach((p) => updateParcelStatus(p.id, 'Under Assessment'));
          pushToast(
            'Bulk status updated',
            `${rows.length} parcel${rows.length === 1 ? '' : 's'} moved to Under Assessment.`,
            'success'
          );
        },
      },
    ];
  }, [canManage, updateParcelStatus, pushToast]);

  const rowActions = (p: LandParcel): RowActionItem[] => [
    {
      label: 'View details',
      onSelect: () => setSelectedParcel(p),
    },
    {
      label: 'Open on GIS map',
      onSelect: () => navigate(`/app/map?parcel=${p.id}`),
    },
    {
      label: 'Copy parcel ID',
      onSelect: () => {
        navigator.clipboard?.writeText(p.parcelCode).catch(() => {});
        pushToast('Copied', `${p.parcelCode} copied to clipboard.`, 'info');
      },
    },
    {
      label: 'Raise grievance',
      dividerBefore: true,
      onSelect: () => navigate(`/app/grievances?parcel=${p.parcelCode}`),
    },
    {
      label: 'Mark Disputed',
      tone: 'danger',
      hidden: !canManage || p.acquisitionStatus === 'Disputed',
      onSelect: () => updateParcelStatus(p.id, 'Disputed'),
    },
  ];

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
        title={role === 'citizen' ? 'My Land Records' : 'Digital Land Records'}
        description="Searchable schedule of demo parcels with Khasra, Khata, and acquisition stage tracking."
        actions={
          canManage ? (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 text-[12.5px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#162336] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Parcel
            </button>
          ) : undefined
        }
      />

      <DataTable
        data={filteredParcels}
        rowKey={(p) => p.id}
        columns={columns}
        searchPlaceholder="Search owner, village, Khasra, or Khata…"
        searchAccessor={(p) =>
          `${p.parcelCode} ${p.ownerName} ${p.village} ${p.tehsil} ${p.district} ${p.khasraNo} ${p.khataNo} ${p.surveyNo}`
        }
        filters={
          <>
            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              aria-label="Filter by district"
              className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
            >
              <option value="All">All Districts</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              value={classificationFilter}
              onChange={(e) => setClassificationFilter(e.target.value)}
              aria-label="Filter by land classification"
              className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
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
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by acquisition status"
              className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
            >
              <option value="All">All Statuses</option>
              {Object.keys(STATUS_COLORS).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </>
        }
        hasActiveFilters={hasFilters}
        onResetFilters={resetFilters}
        defaultSortKey="parcelCode"
        defaultSortDir="asc"
        selectable
        bulkActions={bulkActions}
        rowActions={rowActions}
        onRowClick={(p) => setSelectedParcel(p)}
        activeRowKey={selectedParcel?.id || null}
        exportFileName="bhusetu-land-records-demo.csv"
        itemLabel="parcels"
        emptyTitle="No matching parcels found"
        emptyDescription="Try broadening your search keywords or resetting district, classification, and status filters."
      />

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
            <div className="flex items-center justify-between pb-4 border-b border-[#0B1524]/8 dark:border-slate-200/9">
              <StatusBadge
                label={selectedParcel.acquisitionStatus}
                color={STATUS_COLORS[selectedParcel.acquisitionStatus].stroke}
              />
              <button
                type="button"
                onClick={() => navigate(`/app/map?parcel=${selectedParcel.id}`)}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE] hover:text-[#0B5448] dark:hover:text-[#7DD3C4]"
              >
                <MapIcon className="w-3.5 h-3.5" />
                View on GIS Map
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-[13px]">
              <div>
                <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">State / District</p>
                <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                  {selectedParcel.state}, {selectedParcel.district}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">Tehsil / Village</p>
                <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                  {selectedParcel.tehsil} · {selectedParcel.village}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">Survey Number</p>
                <p className="font-mono-num font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                  {selectedParcel.surveyNo}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">Khasra / Khata</p>
                <p className="font-mono-num font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                  {selectedParcel.khasraNo} / {selectedParcel.khataNo}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">Total Area</p>
                <p className="font-mono-num font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                  {formatHectares(selectedParcel.areaHectares)} ({haToSqm(selectedParcel.areaHectares)} m²)
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">Classification</p>
                <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">{selectedParcel.classification}</p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">Verification</p>
                <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                  {selectedParcel.verificationStatus}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">Contact (Masked)</p>
                <p className="font-mono-num font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                  {selectedParcel.ownerPhoneMasked}
                </p>
              </div>
            </div>

            <div className="p-4 bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] space-y-2 text-[13px]">
              <p className="text-[11.5px] font-medium text-[#64748B] dark:text-[#8C99AB]">
                Illustrative Compensation Record (Demo)
              </p>
              <div className="flex justify-between">
                <span className="text-[#526071] dark:text-[#97A3B4]">Assessed Award</span>
                <span className="font-mono-num font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                  {selectedParcel.assessedAmountLakhs > 0
                    ? formatINRFromLakhs(selectedParcel.assessedAmountLakhs)
                    : 'Not Assessed'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#526071] dark:text-[#97A3B4]">Disbursed Amount</span>
                <span className="font-mono-num font-semibold text-[#0F6B5C] dark:text-[#4CC4AE]">
                  {formatINRFromLakhs(selectedParcel.disbursedAmountLakhs)}
                </span>
              </div>
            </div>

            {canManage && (
              <div>
                <label className="block text-[12px] font-medium text-[#64748B] dark:text-[#8C99AB] mb-1.5">
                  Update Acquisition Stage
                </label>
                <select
                  value={selectedParcel.acquisitionStatus}
                  onChange={(e) => {
                    const next = e.target.value as AcquisitionStatus;
                    updateParcelStatus(selectedParcel.id, next);
                    setSelectedParcel({ ...selectedParcel, acquisitionStatus: next });
                  }}
                  className="w-full h-9 px-3 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-white dark:bg-[#111A26] focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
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
              <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB] mb-1">Remarks</p>
              <p className="text-[13px] text-[#526071] dark:text-[#97A3B4] leading-relaxed">{selectedParcel.remarks}</p>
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
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">District</label>
              <select
                value={form.district}
                onChange={(e) => setForm((s) => ({ ...s, district: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              >
                <option value="Lucknow">Lucknow</option>
                <option value="Gorakhpur">Gorakhpur</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Tehsil</label>
              <input
                type="text"
                value={form.tehsil}
                onChange={(e) => setForm((s) => ({ ...s, tehsil: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Village</label>
              <input
                type="text"
                value={form.village}
                onChange={(e) => setForm((s) => ({ ...s, village: e.target.value }))}
                placeholder="e.g. Nigohan"
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
                required
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Owner Name</label>
              <input
                type="text"
                value={form.ownerName}
                onChange={(e) => setForm((s) => ({ ...s, ownerName: e.target.value }))}
                placeholder="Full name"
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Khasra No.</label>
              <input
                type="text"
                value={form.khasraNo}
                onChange={(e) => setForm((s) => ({ ...s, khasraNo: e.target.value }))}
                placeholder="142/1"
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
                required
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Khata No.</label>
              <input
                type="text"
                value={form.khataNo}
                onChange={(e) => setForm((s) => ({ ...s, khataNo: e.target.value }))}
                placeholder="KH-05201"
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Area (ha)</label>
              <input
                type="number"
                step="0.01"
                min="0.05"
                value={form.areaHectares}
                onChange={(e) => setForm((s) => ({ ...s, areaHectares: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
                Classification
              </label>
              <select
                value={form.classification}
                onChange={(e) =>
                  setForm((s) => ({ ...s, classification: e.target.value as LandClassification }))
                }
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              >
                <option value="Agricultural">Agricultural</option>
                <option value="Commercial">Commercial</option>
                <option value="Residential">Residential</option>
                <option value="Industrial">Industrial</option>
                <option value="Gram Sabha">Gram Sabha</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
                Acquisition Project
              </label>
              <select
                value={form.projectId}
                onChange={(e) => setForm((s) => ({ ...s, projectId: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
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
              className="px-4 py-2 text-[13px] font-medium text-[#475569] dark:text-[#9DA9B9] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] rounded-[4px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#152338]"
            >
              Save Parcel
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
