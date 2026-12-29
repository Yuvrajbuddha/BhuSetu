import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { ROLE_PROFILES } from '../../data/demoData';
import { ManagedUser, UserRole } from '../../types/bhusetu';
import {
  ConfirmDialog,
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

function userStatusColor(status: ManagedUser['status']): string {
  if (status === 'Active') return '#0F6B5C';
  if (status === 'Suspended') return '#B91C1C';
  return '#B45309';
}

export const UsersPage: React.FC = () => {
  const { users, toggleUserStatus, inviteUser, pushToast } = useBhuSetu();
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState('All');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<ManagedUser | null>(null);
  const [pendingToggleUser, setPendingToggleUser] = useState<ManagedUser | null>(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'officer' as UserRole,
    department: 'District Collectorate',
    district: 'Lucknow',
  });

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'All' && u.status !== statusFilter) return false;
      return true;
    });
  }, [users, roleFilter, statusFilter]);

  const hasFilters = roleFilter !== 'all' || statusFilter !== 'All';

  const resetFilters = () => {
    setRoleFilter('all');
    setStatusFilter('All');
  };

  const columns = useMemo<DataTableColumn<ManagedUser>[]>(
    () => [
      {
        id: 'name',
        label: 'User',
        sortable: true,
        hideable: false,
        sortValue: (u) => u.name,
        exportValue: (u) => `${u.name} <${u.email}>`,
        render: (u) => (
          <div className="min-w-[180px]">
            <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5]">{u.name}</p>
            <p className="font-mono-num text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">{u.email}</p>
          </div>
        ),
      },
      {
        id: 'role',
        label: 'Role',
        sortable: true,
        sortValue: (u) => ROLE_PROFILES[u.role].label,
        exportValue: (u) => ROLE_PROFILES[u.role].label,
        render: (u) => (
          <span className="text-[#334155] dark:text-[#C5D0DD] whitespace-nowrap">{ROLE_PROFILES[u.role].label}</span>
        ),
      },
      {
        id: 'department',
        label: 'Department',
        sortable: true,
        sortValue: (u) => u.department,
        exportValue: (u) => u.department,
        render: (u) => <span className="text-[#526071] dark:text-[#97A3B4] whitespace-nowrap">{u.department}</span>,
      },
      {
        id: 'district',
        label: 'District',
        sortable: true,
        sortValue: (u) => u.district,
        exportValue: (u) => u.district,
        render: (u) => <span className="text-[#526071] dark:text-[#97A3B4] whitespace-nowrap">{u.district}</span>,
      },
      {
        id: 'lastActive',
        label: 'Last Active',
        sortable: true,
        defaultHidden: true,
        sortValue: (u) => u.lastActive,
        exportValue: (u) => u.lastActive,
        render: (u) => (
          <span className="font-mono-num text-[11.5px] text-[#64748B] dark:text-[#8C99AB] whitespace-nowrap">
            {u.lastActive}
          </span>
        ),
      },
      {
        id: 'status',
        label: 'Status',
        sortable: true,
        sortValue: (u) => u.status,
        exportValue: (u) => u.status,
        render: (u) => <StatusBadge label={u.status} color={userStatusColor(u.status)} />,
      },
    ],
    []
  );

  const bulkActions = useMemo<BulkActionItem<ManagedUser>[]>(
    () => [
      {
        label: 'Toggle Active / Suspend',
        onSelect: (rows) => {
          rows.forEach((u) => toggleUserStatus(u.id));
          pushToast(
            'Access updated',
            `Updated access state for ${rows.length} user${rows.length === 1 ? '' : 's'}.`,
            'info'
          );
        },
      },
    ],
    [toggleUserStatus, pushToast]
  );

  const rowActions = (u: ManagedUser): RowActionItem[] => [
    {
      label: 'View profile',
      onSelect: () => setSelectedUser(u),
    },
    {
      label: 'Copy email',
      onSelect: () => {
        navigator.clipboard?.writeText(u.email).catch(() => {});
        pushToast('Copied', `${u.email} copied to clipboard.`, 'info');
      },
    },
    {
      label: u.status === 'Active' ? 'Suspend access' : 'Activate account',
      tone: u.status === 'Active' ? 'danger' : 'accent',
      dividerBefore: true,
      onSelect: () => setPendingToggleUser(u),
    },
  ];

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
        title="User Management"
        description="Govern role-based access across administrators, district officers, agencies, and landowners (demo directory)."
        actions={
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 text-[12.5px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#162336] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Invite Stakeholder
          </button>
        }
      />

      {/* Underline Role Tabs */}
      <div className="flex items-center gap-4 overflow-x-auto border-b border-[#0B1524]/8 dark:border-slate-200/9">
        {(['all', 'admin', 'state_admin', 'officer', 'agency', 'citizen'] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRoleFilter(r)}
            className={`pb-2.5 text-[12.5px] font-medium border-b-2 whitespace-nowrap transition-colors ${
              roleFilter === r
                ? 'border-[#0F6B5C] dark:border-[#2EA68F] text-[#0B1524] dark:text-[#EDF1F5]'
                : 'border-transparent text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
            }`}
          >
            {r === 'all' ? 'All Roles' : ROLE_PROFILES[r].shortLabel}
          </button>
        ))}
      </div>

      <DataTable
        data={filteredUsers}
        rowKey={(u) => u.id}
        columns={columns}
        searchPlaceholder="Search name, email, department, or district…"
        searchAccessor={(u) =>
          `${u.name} ${u.email} ${u.department} ${u.district} ${ROLE_PROFILES[u.role].label}`
        }
        filters={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by account status"
            className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Invited">Invited</option>
            <option value="Suspended">Suspended</option>
          </select>
        }
        hasActiveFilters={hasFilters}
        onResetFilters={resetFilters}
        defaultSortKey="name"
        defaultSortDir="asc"
        selectable
        bulkActions={bulkActions}
        rowActions={rowActions}
        onRowClick={(u) => setSelectedUser(u)}
        activeRowKey={selectedUser?.id || null}
        exportFileName="bhusetu-users-demo.csv"
        itemLabel="users"
        emptyTitle="No stakeholders match"
        emptyDescription="Try clearing the search query or selecting a different role or account status filter."
      />

      {/* User Detail Drawer */}
      <Drawer
        open={selectedUser !== null}
        onClose={() => setSelectedUser(null)}
        title={selectedUser?.name || ''}
        subtitle={selectedUser ? selectedUser.email : ''}
      >
        {selectedUser && (
          <div className="space-y-5 text-[13px]">
            <div className="flex items-center justify-between pb-4 border-b border-[#0B1524]/8 dark:border-slate-200/9">
              <StatusBadge
                label={selectedUser.status}
                color={userStatusColor(selectedUser.status)}
              />
              <span className="font-mono-num text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">
                Last active: {selectedUser.lastActive}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">Assigned Role</p>
                <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                  {ROLE_PROFILES[selectedUser.role].label}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">Jurisdiction</p>
                <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">{selectedUser.district}</p>
              </div>
              <div className="col-span-2">
                <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">Department</p>
                <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">{selectedUser.department}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-[#0B1524]/8 dark:border-slate-200/9">
              <button
                type="button"
                onClick={() => setPendingToggleUser(selectedUser)}
                className={`h-8 px-3.5 rounded-[4px] text-[12px] font-semibold transition-colors ${
                  selectedUser.status === 'Active'
                    ? 'text-[#B91C1C] dark:text-[#F87171] bg-[#FEF2F2] dark:bg-[#2A161A] border border-[#B91C1C]/20 hover:bg-[#FEE2E2]'
                    : 'bg-[#0F6B5C] text-white hover:bg-[#0B5448]'
                }`}
              >
                {selectedUser.status === 'Active' ? 'Suspend Access' : 'Activate Account'}
              </button>
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Stakeholder (Demo)"
        subtitle="Adds a new user entry to the local directory."
      >
        <form onSubmit={handleInvite} className="space-y-4">
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
                required
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm((s) => ({ ...s, role: e.target.value as UserRole }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              >
                <option value="officer">District LAO</option>
                <option value="agency">Project Agency</option>
                <option value="state_admin">State Administrator</option>
                <option value="admin">National Administrator</option>
                <option value="citizen">Landowner / Citizen</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">District</label>
              <input
                type="text"
                value={form.district}
                onChange={(e) => setForm((s) => ({ ...s, district: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Department</label>
            <input
              type="text"
              value={form.department}
              onChange={(e) => setForm((s) => ({ ...s, department: e.target.value }))}
              className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="px-4 py-2 text-[13px] font-medium text-[#475569] dark:text-[#9DA9B9] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] rounded-[4px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#152338]"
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
            if (selectedUser?.id === pendingToggleUser.id) {
              setSelectedUser({
                ...pendingToggleUser,
                status: pendingToggleUser.status === 'Active' ? 'Suspended' : 'Active',
              });
            }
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
