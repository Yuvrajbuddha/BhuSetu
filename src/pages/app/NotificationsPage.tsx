import React, { useMemo, useState } from 'react';
import { CheckCheck, Plus } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { NotificationItem } from '../../types/bhusetu';
import { Modal } from '../../components/shared/Primitives';

export const NotificationsPage: React.FC = () => {
  const {
    notifications,
    role,
    markNotificationRead,
    markAllNotificationsRead,
    composeNotification,
  } = useBhuSetu();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [composeOpen, setComposeOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'Statutory Notice' as NotificationItem['category'],
    district: 'Lucknow',
    relatedParcelCode: '',
    message: '',
  });

  const visible = useMemo(() => {
    const base = notifications.filter((n) => n.targetRoles.includes(role));
    return filter === 'unread' ? base.filter((n) => !n.read) : base;
  }, [notifications, role, filter]);

  const handleCompose = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.message.trim()) return;
    composeNotification({
      title: form.title.trim(),
      category: form.category,
      district: form.district,
      message: form.message.trim(),
      relatedParcelCode: form.relatedParcelCode.trim() || undefined,
    });
    setComposeOpen(false);
    setForm({ ...form, title: '', message: '', relatedParcelCode: '' });
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[#0B1524]">
            Notifications & Notices
          </h1>
          <p className="text-[13.5px] text-[#5A6577] mt-0.5">
            Statutory notices, verification updates, compensation alerts, and hearing announcements (demo feed).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-medium bg-white border border-[#0B1524]/12 rounded-lg text-[#0B1524] hover:bg-[#FAF9F6] whitespace-nowrap"
          >
            <CheckCheck className="w-4 h-4 text-[#0F6B5C]" />
            Mark all read
          </button>
          {(role === 'admin' || role === 'officer') && (
            <button
              type="button"
              onClick={() => setComposeOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-semibold bg-[#0B1524] text-white rounded-lg hover:bg-[#142238] whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Publish Notice
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 bg-white border border-[#0B1524]/10 rounded-lg w-fit">
        {(['all', 'unread'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 text-[12.5px] font-medium rounded-md capitalize transition-colors ${
              filter === f ? 'bg-[#0B1524] text-white' : 'text-[#475569] hover:text-[#0B1524]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#0B1524]/8 rounded-xl divide-y divide-[#0B1524]/8">
        {visible.length === 0 ? (
          <p className="py-12 text-center text-[13.5px] text-[#5A6577]">
            No unread notifications remaining.
          </p>
        ) : (
          visible.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.read && markNotificationRead(n.id)}
              className={`p-5 transition-colors cursor-pointer ${
                n.read ? 'bg-white' : 'bg-[#F7FBF9] hover:bg-[#F1F8F6]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#0F6B5C]">{n.category}</span>
                  <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                  <span className="text-[#5A6577]">{n.district}</span>
                  {n.relatedParcelCode && (
                    <>
                      <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                      <span className="font-mono-num text-[#0B1524]">{n.relatedParcelCode}</span>
                    </>
                  )}
                </div>
                <span className="font-mono-num text-[#64748B]">{n.date}</span>
              </div>
              <h3 className={`text-[15px] mt-1.5 ${n.read ? 'font-medium text-[#334155]' : 'font-bold text-[#0B1524]'}`}>
                {n.title}
              </h3>
              <p className="text-[13.5px] text-[#475569] mt-1 leading-relaxed">{n.message}</p>
            </div>
          ))
        )}
      </div>

      <Modal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Publish Demo Notification"
        subtitle="Broadcasts an update to stakeholders inside this session."
      >
        <form onSubmit={handleCompose} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#334155] mb-1">Notice Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
              placeholder="e.g. Public Hearing Date — Tehsil Mohanlalganj"
              className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((s) => ({ ...s, category: e.target.value as NotificationItem['category'] }))
                }
                className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              >
                <option value="Statutory Notice">Statutory Notice</option>
                <option value="Compensation">Compensation</option>
                <option value="Verification">Verification</option>
                <option value="Grievance">Grievance</option>
                <option value="Project Update">Project Update</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">District</label>
              <select
                value={form.district}
                onChange={(e) => setForm((s) => ({ ...s, district: e.target.value }))}
                className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              >
                <option value="Lucknow">Lucknow</option>
                <option value="Gorakhpur">Gorakhpur</option>
                <option value="All Pilot Districts">All Pilot Districts</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#334155] mb-1">Message Body</label>
            <textarea
              rows={3}
              value={form.message}
              onChange={(e) => setForm((s) => ({ ...s, message: e.target.value }))}
              placeholder="Write a clear plain-language notice for stakeholders."
              className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6] resize-none"
              required
            />
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button type="button" onClick={() => setComposeOpen(false)} className="px-4 py-2 text-[13px] text-[#475569]">
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold bg-[#0B1524] text-white rounded-lg hover:bg-[#142238]"
            >
              Publish
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
