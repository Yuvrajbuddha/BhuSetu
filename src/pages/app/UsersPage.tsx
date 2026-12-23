import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { ROLE_PROFILES } from '../../data/demoData';
import { UserRole } from '../../types/bhusetu';
import { Modal, StatusText } from '../../components/shared/Primitives';

export const UsersPage: React.FC = () => {
  const { users, toggleUserStatus, inviteUser } = useBhuSetu();
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [inviteOpen, setInviteOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'officer' as UserRole,
    department: 'District Collectorate',
    district: 'Lucknow',
  });

  const filtered = useMemo(
    () => (roleFilter === 'all' ? users : users.filter((u) => u.role === roleFilter)),
    [users, roleFilter]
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[#0B1524]">
            User Management
          </h1>
          <p className="text-[13.5px] text-[#5A6577] mt-0.5">
            Govern role-based access across administrators, district officers, agencies, and landowners (demo directory).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setInviteOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold bg-[#0B1524] text-white rounded-lg hover:bg-[#142238] whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Invite Stakeholder
        </button>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(['all', 'admin', 'officer', 'agency', 'citizen'] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRoleFilter(r)}
            className={`px-3.5 py-1.5 text-[12.5px] font-medium rounded-lg border whitespace-nowrap transition-colors ${
              roleFilter === r
                ? 'bg-[#0B1524] text-white border-[#0B1524]'
                : 'bg-white text-[#475569] border-[#0B1524]/10 hover:text-[#0B1524]'
            }`}
          >
            {r === 'all' ? 'All Roles' : ROLE_PROFILES[r].shortLabel}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#0B1524]/8 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#0B1524]/8 bg-[#FAF9F6] text-[12px] font-semibold text-[#5A6577]">
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4 whitespace-nowrap">Role</th>
                <th className="py-3 px-4 whitespace-nowrap">Department</th>
                <th className="py-3 px-4 whitespace-nowrap">District</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0B1524]/6 text-[13px]">
              {filtered.map((u) => {
                const color =
                  u.status === 'Active' ? '#0F6B5C' : u.status === 'Suspended' ? '#B91C1C' : '#B45309';
                return (
                  <tr key={u.id} className="hover:bg-[#FAF9F6] transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#0B1524]">{u.name}</p>
                      <p className="font-mono-num text-[11.5px] text-[#5A6577]">{u.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-[#334155] whitespace-nowrap">
                      {ROLE_PROFILES[u.role].label}
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">{u.department}</td>
                    <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">{u.district}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusText label={u.status} color={color} />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleUserStatus(u.id)}
                        className="text-[12px] font-medium text-[#0F6B5C] hover:text-[#0B5448]"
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
      </div>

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
                className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
                required
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
                className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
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
                className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              >
                <option value="officer">District LAO</option>
                <option value="agency">Project Agency</option>
                <option value="admin">Government Admin</option>
                <option value="citizen">Landowner / Citizen</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">District</label>
              <input
                type="text"
                value={form.district}
                onChange={(e) => setForm((s) => ({ ...s, district: e.target.value }))}
                className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#334155] mb-1">Department</label>
            <input
              type="text"
              value={form.department}
              onChange={(e) => setForm((s) => ({ ...s, department: e.target.value }))}
              className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button type="button" onClick={() => setInviteOpen(false)} className="px-4 py-2 text-[13px] text-[#475569]">
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold bg-[#0B1524] text-white rounded-lg hover:bg-[#142238]"
            >
              Add User
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
