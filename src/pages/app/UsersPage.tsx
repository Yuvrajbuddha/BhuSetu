import React, { useMemo, useState } from 'react';
import { Plus, RotateCcw, Search } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { ROLE_PROFILES } from '../../data/demoData';
import { UserRole } from '../../types/bhusetu';
import {
  ConfirmDialog,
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

type UserSortKey = 'name' | 'role' | 'department' | 'district' | 'status';

export const UsersPage: React.FC = () => {
  const { users, toggleUserStatus, inviteUser } = useBhuSetu();
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<UserSortKey>('name');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [pendingToggleUser, setPendingToggleUser] = useState<{
    id: string;
    name: string;
    status: string;
  } | null>(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'officer' as UserRole,
    department: 'District Collectorate',
    district: 'Lucknow',
  });

  const hasFilters = roleFilter !== 'all' || statusFilter !== 'All' || query.trim() !== '';

  const resetFilters = () => {
    setRoleFilter('all');
    setStatusFilter('All');
    setQuery('');
    setPage(1);
  };

  const handleSort = (key: string) => {
    const typed = key as UserSortKey;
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
    const list = users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'All' && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.district.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      const cmp = String(a[sortKey]).localeCompare(String(b[sortKey]), 'en', { numeric: true });
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [users, roleFilter, statusFilter, query, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(
    () => filteredAndSorted.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredAndSorted, safePage, pageSize]
  );

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    inviteUser(form);
    setInviteOpen(false);
    setForm({ ...form, name: '', email: '' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: 'BhuSetu', to: '/app' },
          { label: 'Governance' },
          { label: 'User Management' },
        ]}
        title="User Management"
        description="Govern role-based access across administrators, district officers, agencies, and landowners (demo directory)."
        actions={
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-semibold bg-[#0B1524] text-white rounded-[4px] hover:bg-[#152338] whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Invite Stakeholder
          </button>
        }
      />

      {/* Underline Role Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[#0B1524]/8">
        {(['all', 'admin', 'state_admin', 'officer', 'agency', 'citizen'] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => {
              setRoleFilter(r);
              setPage(1);
            }}
            className={`px-3 py-2 text-[12.5px] font-medium border-b-2 whitespace-nowrap transition-colors ${
              roleFilter === r
                ? 'border-[#0F6B5C] text-[#0B1524] font-semibold'
                : 'border-transparent text-[#5F6B7A] hover:text-[#0B1524]'
            }`}
          >
            {r === 'all' ? 'All Roles' : ROLE_PROFILES[r].shortLabel}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#0B1524]/8 rounded-[6px] p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email, department, or district..."
            className="w-full h-8 pl-8 pr-3 text-[12.5px] bg-[#F8F8F6] border border-[#0B1524]/10 rounded-[4px] focus:outline-none focus:border-[#0F6B5C]"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by account status"
            className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] border border-[#0B1524]/10 rounded-[4px] text-[#0B1524] focus:border-[#0F6B5C]"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Suspended">Suspended</option>
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 h-8 px-2.5 text-[12px] font-medium text-[#5A6577] hover:text-[#0B1524] rounded-[4px] hover:bg-[#F1F1EE] whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Clear
            </button>
          )}
        </div>
      </div>

      {filteredAndSorted.length === 0 ? (
        <EmptyState
          title="No stakeholders match"
          description="Try clearing the search query or selecting a different role or account status filter."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 text-[12px] font-semibold bg-[#0B1524] text-white rounded-[4px] hover:bg-[#152338]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="bg-white border border-[#0B1524]/8 rounded-[6px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#0B1524]/8 bg-[#F8F8F6]">
                  <SortableTh
                    label="User"
                    sortKey="name"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                  />
                  <SortableTh
                    label="Role"
                    sortKey="role"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                  />
                  <SortableTh
                    label="Department"
                    sortKey="department"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                  />
                  <SortableTh
                    label="District"
                    sortKey="district"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                  />
                  <SortableTh
                    label="Status"
                    sortKey="status"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                  />
                  <th className="py-2.5 px-4 whitespace-nowrap text-right text-[11.5px] font-semibold tracking-[0.01em] text-[#5F6B7A]">
                    Access
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0B1524]/6 text-[13px]">
                {paginatedRows.map((u) => {
                  const color =
                    u.status === 'Active'
                      ? '#0F6B5C'
                      : u.status === 'Suspended'
                      ? '#B91C1C'
                      : '#B45309';
                  return (
                    <tr key={u.id} className="hover:bg-[#F7F7F4] transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#0B1524]">{u.name}</p>
                        <p className="font-mono-num text-[11.5px] text-[#5F6B7A]">{u.email}</p>
                      </td>
                      <td className="py-3 px-4 text-[#334155] whitespace-nowrap">
                        {ROLE_PROFILES[u.role].label}
                      </td>
                      <td className="py-3 px-4 text-[#475569] whitespace-nowrap">{u.department}</td>
                      <td className="py-3 px-4 text-[#475569] whitespace-nowrap">{u.district}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusText label={u.status} color={color} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            setPendingToggleUser({ id: u.id, name: u.name, status: u.status })
                          }
                          className="text-[12px] font-semibold text-[#0F6B5C] hover:text-[#0B5448] transition-colors"
                        >
                          {u.status === 'Active' ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <PaginationBar
            totalItems={filteredAndSorted.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            itemLabel="users"
          />
        </div>
      )}

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Stakeholder (Demo)"
        subtitle="Adds a new user entry to the local directory."
      >
        <form onSubmit={handleInvite} className="space-y-4">
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
                required
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm((s) => ({ ...s, role: e.target.value as UserRole }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
              >
                <option value="officer">District LAO</option>
                <option value="agency">Project Agency</option>
                <option value="state_admin">State Administrator</option>
                <option value="admin">National Administrator</option>
                <option value="citizen">Landowner / Citizen</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">District</label>
              <input
                type="text"
                value={form.district}
                onChange={(e) => setForm((s) => ({ ...s, district: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#334155] mb-1">Department</label>
            <input
              type="text"
              value={form.department}
              onChange={(e) => setForm((s) => ({ ...s, department: e.target.value }))}
              className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="px-4 py-2 text-[13px] font-medium text-[#475569] hover:text-[#0B1524] rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold bg-[#0B1524] text-white rounded-md hover:bg-[#152338]"
            >
              Add User
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={pendingToggleUser !== null}
        onClose={() => setPendingToggleUser(null)}
        onConfirm={() => {
          if (pendingToggleUser) {
            toggleUserStatus(pendingToggleUser.id);
          }
        }}
        title={
          pendingToggleUser?.status === 'Active'
            ? `Suspend ${pendingToggleUser.name}?`
            : `Activate ${pendingToggleUser?.name ?? 'account'}?`
        }
        description={
          pendingToggleUser?.status === 'Active'
            ? 'This will revoke demo directory access for this stakeholder until reactivated.'
            : 'This will restore active status for this stakeholder in the local demo directory.'
        }
        confirmLabel={pendingToggleUser?.status === 'Active' ? 'Suspend User' : 'Activate User'}
        tone={pendingToggleUser?.status === 'Active' ? 'danger' : 'default'}
      />
    </div>
  );
};
