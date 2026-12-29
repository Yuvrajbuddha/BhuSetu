import React, { useMemo, useState } from 'react';
import { BellOff, CheckCheck, Plus } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { NotificationItem } from '../../types/bhusetu';
import { EmptyState, Modal, PageHeader } from '../../components/shared/Primitives';

const CATEGORIES: ('All' | NotificationItem['category'])[] = [
  'All',
  'Statutory Notice',
  'Compensation',
  'Verification',
  'Grievance',
  'Project Update',
];

export const NotificationsPage: React.FC = () => {
  const {
    notifications,
    role,
    markNotificationRead,
    markAllNotificationsRead,
    composeNotification,
  } = useBhuSetu();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | NotificationItem['category']>('All');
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
    return base.filter((n) => {
      if (filter === 'unread' && n.read) return false;
      if (categoryFilter !== 'All' && n.category !== categoryFilter) return false;
      return true;
    });
  }, [notifications, role, filter, categoryFilter]);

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
      <PageHeader
        breadcrumbs={[
          { label: 'BhuSetu', to: '/app' },
          { label: 'Governance' },
          { label: 'Notifications' },
        ]}
        title="Notifications & Notices"
        description="Statutory notices, verification updates, compensation alerts, and hearing announcements (demo feed)."
        actions={
          <>
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-medium bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B] whitespace-nowrap shrink-0"
            >
              <CheckCheck className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE]" />
              Mark all read
            </button>
            {(role === 'admin' || role === 'state_admin' || role === 'officer') && (
              <button
                type="button"
                onClick={() => setComposeOpen(true)}
                className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#152338] whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Publish Notice
              </button>
            )}
          </>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#0B1524]/8 dark:border-slate-200/9">
        <div className="flex items-center gap-1 overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-2 text-[12.5px] font-medium border-b-2 whitespace-nowrap transition-colors ${
                categoryFilter === cat
                  ? 'border-[#0F6B5C] dark:border-[#2EA68F] text-[#0B1524] dark:text-[#EDF1F5] font-semibold'
                  : 'border-transparent text-[#5F6875] dark:text-[#8F9CAE] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-0.5 p-0.5 bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[4px] w-fit mb-1.5 shrink-0 h-7">
          {(['all', 'unread'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`h-full px-2.5 text-[11.5px] font-medium rounded-[3px] capitalize transition-colors ${
                filter === f ? 'bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815]' : 'text-[#475569] dark:text-[#9DA9B9] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={BellOff}
          title={filter === 'unread' ? 'All caught up' : 'No matching notices'}
          description={
            filter === 'unread'
              ? 'There are no unread notifications remaining for your active stakeholder role.'
              : 'Try selecting another notice category or switching back to All.'
          }
          action={
            (filter !== 'all' || categoryFilter !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setCategoryFilter('All');
                }}
                className="h-8 px-3.5 text-[12px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#152338]"
              >
                Show All Notices
              </button>
            )
          }
        />
      ) : (
        <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] divide-y divide-[#0B1524]/8 dark:divide-slate-200/9 overflow-hidden">
          {visible.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.read && markNotificationRead(n.id)}
              className={`p-4 sm:p-5 transition-colors cursor-pointer ${
                n.read ? 'bg-white dark:bg-[#111A26] hover:bg-[#F8F8F6] dark:hover:bg-[#162231]' : 'bg-[#F4FAF8] hover:bg-[#EBF4F1]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                <div className="flex items-center gap-2">
                  {!n.read && (
                    <span className="w-1.5 h-1.5 rounded-[2px] bg-[#0F6B5C] shrink-0" aria-label="Unread" />
                  )}
                  <span className="font-semibold text-[#0F6B5C] dark:text-[#4CC4AE]">{n.category}</span>
                  <span className="text-[#CBD5E1]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#5F6875] dark:text-[#8F9CAE]">{n.district}</span>
                  {n.relatedParcelCode && (
                    <>
                      <span className="text-[#CBD5E1]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5]">{n.relatedParcelCode}</span>
                    </>
                  )}
                </div>
                <span className="font-mono-num text-[#64748B] dark:text-[#8C99AB]">{n.date}</span>
              </div>
              <h3
                className={`text-[14.5px] mt-1.5 ${
                  n.read ? 'font-medium text-[#334155] dark:text-[#C5D0DD]' : 'font-semibold text-[#0B1524] dark:text-[#EDF1F5]'
                }`}
              >
                {n.title}
              </h3>
              <p className="text-[13px] text-[#475569] dark:text-[#9DA9B9] mt-1 leading-relaxed">{n.message}</p>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Publish Demo Notification"
        subtitle="Broadcasts an update to stakeholders inside this session."
      >
        <form onSubmit={handleCompose} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
              Notice Title
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
              placeholder="e.g. Public Hearing Date — Tehsil Mohanlalganj"
              className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((s) => ({
                    ...s,
                    category: e.target.value as NotificationItem['category'],
                  }))
                }
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              >
                <option value="Statutory Notice">Statutory Notice</option>
                <option value="Compensation">Compensation</option>
                <option value="Verification">Verification</option>
                <option value="Grievance">Grievance</option>
                <option value="Project Update">Project Update</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">District</label>
              <select
                value={form.district}
                onChange={(e) => setForm((s) => ({ ...s, district: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              >
                <option value="Lucknow">Lucknow</option>
                <option value="Gorakhpur">Gorakhpur</option>
                <option value="All Pilot Districts">All Pilot Districts</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
              Message Body
            </label>
            <textarea
              rows={3}
              value={form.message}
              onChange={(e) => setForm((s) => ({ ...s, message: e.target.value }))}
              placeholder="Write a clear plain-language notice for stakeholders."
              className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E] resize-none"
              required
            />
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setComposeOpen(false)}
              className="px-4 py-2 text-[13px] font-medium text-[#475569] dark:text-[#9DA9B9] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] rounded-[4px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#152338]"
            >
              Publish
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
