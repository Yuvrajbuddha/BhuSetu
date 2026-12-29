import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, ArrowRight, Sun, Moon } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { PORTAL_BY_ROLE, useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ConfirmDialog, PageHeader, StatusText } from '../../components/shared/Primitives';

const PLANNED_INTEGRATIONS = [
  {
    name: 'State Land Records (Bhulekh / RoR Adapter)',
    desc: 'Designed to reconcile live Khasra, Khatauni, and mutation logs once authorized API credentials are provisioned.',
  },
  {
    name: 'Authorized Cadastral GIS Tile Service',
    desc: 'Supports GeoJSON / WMS village parcel overlays from state spatial data infrastructures alongside OpenStreetMap.',
  },
  {
    name: 'Document Verification Gateway',
    desc: 'Prepared for secure verification of owner consents, identity proofs, and digitally signed award orders.',
  },
  {
    name: 'Public Treasury Disbursement Ledger',
    desc: 'Schema ready to record official settlement references and tranche reconciliation without manual re-entry.',
  },
];

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const { currentProfile, preferredBasemap, setPreferredBasemap, resetDemoData } = useBhuSetu();
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const activeRoleLabel = user ? PORTAL_BY_ROLE.get(user.role)?.title ?? user.role : currentProfile.label;

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        breadcrumbs={[
          { label: 'BhuSetu', to: '/app' },
          { label: 'Governance' },
          { label: 'Settings' },
        ]}
        title="Settings & Integration Readiness"
        description="Manage local workspace preferences and inspect the planned adapter architecture."
      />

      {/* Active Profile */}
      <section className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
            {user?.authMode === 'demo' ? 'Active Demo Session Profile' : 'Active Account Profile'}
          </h2>
          <Link
            to="/app/profile"
            className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE] hover:text-[#0B5448] dark:hover:text-[#7DD3C4]"
          >
            Manage Profile & Session
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
          <div>
            <p className="text-[11.5px] text-[#5F6875] dark:text-[#8F9CAE]">Name</p>
            <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">{user?.name ?? currentProfile.name}</p>
          </div>
          <div>
            <p className="text-[11.5px] text-[#5F6875] dark:text-[#8F9CAE]">Role</p>
            <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">{activeRoleLabel}</p>
          </div>
          <div>
            <p className="text-[11.5px] text-[#5F6875] dark:text-[#8F9CAE]">Department</p>
            <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">{user?.department ?? currentProfile.department}</p>
          </div>
          <div>
            <p className="text-[11.5px] text-[#5F6875] dark:text-[#8F9CAE]">Jurisdiction</p>
            <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">{user?.jurisdiction ?? currentProfile.jurisdiction}</p>
          </div>
        </div>
      </section>

      {/* Appearance Theme */}
      <section className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
              Appearance
            </h2>
            <p className="text-[12.5px] text-[#5F6875] dark:text-[#8F9CAE] mt-0.5">
              Switch between Light Mode and Dark Mode. Your preference is saved across sessions.
            </p>
          </div>
          <div className="flex items-center gap-0.5 p-0.5 bg-[#F4F4F1] dark:bg-[#162231] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] shrink-0 h-8">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`h-full px-3 text-[12px] font-medium rounded-[3px] transition-colors inline-flex items-center gap-1.5 ${
                theme === 'light'
                  ? 'bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5]'
                  : 'text-[#5F6875] dark:text-[#8F9CAE] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Light
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`h-full px-3 text-[12px] font-medium rounded-[3px] transition-colors inline-flex items-center gap-1.5 ${
                theme === 'dark'
                  ? 'bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5]'
                  : 'text-[#5F6875] dark:text-[#8F9CAE] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Dark
            </button>
          </div>
        </div>
      </section>

      {/* Map Basemap Preference */}
      <section className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
              Default GIS Basemap
            </h2>
            <p className="text-[12.5px] text-[#5F6875] dark:text-[#8F9CAE] mt-0.5">
              Choose the initial tile layer loaded in the GIS Land Map view.
            </p>
          </div>
          <div className="flex items-center gap-0.5 p-0.5 bg-[#F4F4F1] dark:bg-[#162231] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] shrink-0 h-8">
            <button
              type="button"
              onClick={() => setPreferredBasemap('editorial')}
              className={`h-full px-3 text-[12px] font-medium rounded-[3px] transition-colors ${
                preferredBasemap === 'editorial'
                  ? 'bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5]'
                  : 'text-[#5F6875] dark:text-[#8F9CAE] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
              }`}
            >
              Street Map
            </button>
            <button
              type="button"
              onClick={() => setPreferredBasemap('satellite')}
              className={`h-full px-3 text-[12px] font-medium rounded-[3px] transition-colors ${
                preferredBasemap === 'satellite'
                  ? 'bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5]'
                  : 'text-[#5F6875] dark:text-[#8F9CAE] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
              }`}
            >
              Satellite
            </button>
          </div>
        </div>
      </section>

      {/* Planned Integrations */}
      <section className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-5 space-y-4">
        <div>
          <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
            Authorized Government API Readiness
          </h2>
          <p className="text-[12.5px] text-[#5F6875] dark:text-[#8F9CAE] mt-0.5">
            No live government APIs are connected in this hackathon prototype. The data models below
            are designed to bind securely to official endpoints during deployment.
          </p>
        </div>
        <div className="divide-y divide-[#0B1524]/8 dark:divide-slate-200/9 border-t border-[#0B1524]/8 dark:border-slate-200/9">
          {PLANNED_INTEGRATIONS.map((item) => (
            <div
              key={item.name}
              className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
            >
              <div className="max-w-xl">
                <p className="text-[13px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">{item.name}</p>
                <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE] mt-0.5">{item.desc}</p>
              </div>
              <StatusText label="Planned Adapter" color="#64748B" className="shrink-0 mt-0.5" />
            </div>
          ))}
        </div>
      </section>

      {/* Reset Demo Data */}
      <section className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
            Reset Local Demo Data
          </h2>
          <p className="text-[12.5px] text-[#5F6875] dark:text-[#8F9CAE] mt-0.5">
            Restore all parcels, grievances, documents, awards, and notices back to their initial
            baseline state.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setResetConfirmOpen(true)}
          className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-medium border border-[#0B1524]/14 dark:border-slate-200/16 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] hover:border-[#B91C1C]/40 hover:text-[#B91C1C] dark:hover:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#2A161A] whitespace-nowrap shrink-0 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Data
        </button>
      </section>

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={resetDemoData}
        title="Reset local demo workspace?"
        description="All edits made in this browser to parcels, grievances, documents, awards, and notices will be restored to the initial demonstration dataset."
        confirmLabel="Reset Demo Data"
        tone="danger"
      />
    </div>
  );
};
