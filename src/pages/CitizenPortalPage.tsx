import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Clock,
  FileSpreadsheet,
  FileText,
  Globe,
  Home,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  MessageSquarePlus,
  Route,
  Search,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { useBhuSetu } from '../context/BhuSetuContext';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from '../context/ThemeContext';
import { BrandMark, StatusText } from '../components/shared/Primitives';
import {
  ACQ_STATUS_LABEL,
  APPLICATION_STEPS,
  CITIZEN_COPY,
  CitizenLang,
  CitizenTab,
} from '../i18n/citizenCopy';
import { formatINRFromLakhs, STATUS_COLORS } from '../utils/format';
import {
  ApplicationsSection,
  CompensationSection,
  DocumentsSection,
  GrievanceTrackingSection,
  HistorySection,
  LandRecordsSection,
  NotificationsSection,
  SubmitGrievanceSection,
} from '../components/citizen/CitizenPortalSections';

const LANG_KEY = 'bhusetu_citizen_lang_v1';
const LARGE_TEXT_KEY = 'bhusetu_citizen_large_text_v1';

export const CitizenPortalPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const {
    parcels,
    projects,
    compensations,
    documents,
    grievances,
    notifications,
    activities,
    addDocument,
    addGrievance,
    markNotificationRead,
    markAllNotificationsRead,
    pushToast,
  } = useBhuSetu();

  const [lang, setLang] = useState<CitizenLang>(() => {
    try {
      return localStorage.getItem(LANG_KEY) === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });
  const [largeText, setLargeText] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LARGE_TEXT_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [tab, setTab] = useState<CitizenTab>('overview');
  const [trackSeedQuery, setTrackSeedQuery] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(LARGE_TEXT_KEY, largeText ? '1' : '0');
    } catch {
      // ignore
    }
  }, [largeText]);

  const t = CITIZEN_COPY[lang];

  // Citizen demo household scope (Ramesh Chandra Verma & Village Atrauli demo records)
  const myParcels = useMemo(
    () => parcels.filter((p) => p.ownerName === 'Ramesh Chandra Verma' || p.village === 'Atrauli'),
    [parcels]
  );
  const myParcelCodes = useMemo(() => new Set(myParcels.map((p) => p.parcelCode)), [myParcels]);

  const myComps = useMemo(
    () =>
      compensations.filter(
        (c) => c.ownerName === 'Ramesh Chandra Verma' || c.village === 'Atrauli'
      ),
    [compensations]
  );
  const myDocs = useMemo(
    () =>
      documents.filter(
        (d) => myParcelCodes.has(d.parcelCode) || d.uploadedBy === 'Ramesh Chandra Verma'
      ),
    [documents, myParcelCodes]
  );
  const myGrievances = useMemo(
    () =>
      grievances.filter(
        (g) => myParcelCodes.has(g.parcelCode) || g.claimantName === 'Ramesh Chandra Verma'
      ),
    [grievances, myParcelCodes]
  );
  const myNotifications = useMemo(
    () =>
      notifications.filter(
        (n) =>
          n.targetRoles.includes('citizen') ||
          (n.relatedParcelCode ? myParcelCodes.has(n.relatedParcelCode) : false)
      ),
    [notifications, myParcelCodes]
  );
  const myActivities = useMemo(
    () =>
      activities.filter(
        (a) =>
          (a.parcelCode ? myParcelCodes.has(a.parcelCode) : false) ||
          a.actor === 'Ramesh Chandra Verma'
      ),
    [activities, myParcelCodes]
  );

  // Dashboard metrics
  const stats = useMemo(() => {
    const activeCases = myParcels.filter((p) => p.acquisitionStatus !== 'Acquired').length;
    const pendingVerification = myParcels.filter(
      (p) =>
        p.verificationStatus === 'Pending' ||
        p.verificationStatus === 'Clarification Needed' ||
        p.verificationStatus === 'Disputed'
    ).length;
    const disbursed = myComps.reduce((s, c) => s + c.disbursedLakhs, 0);
    const openGrievances = myGrievances.filter((g) => g.status !== 'Resolved').length;
    const unreadNotices = myNotifications.filter((n) => !n.read).length;
    return {
      registeredParcels: myParcels.length,
      activeCases,
      pendingVerification,
      disbursed,
      openGrievances,
      unreadNotices,
    };
  }, [myParcels, myComps, myGrievances, myNotifications]);

  // Featured active parcel for the dashboard step preview
  const featuredParcel = useMemo(
    () =>
      myParcels.find((p) => p.acquisitionStatus === 'Disputed') ||
      myParcels.find((p) => p.acquisitionStatus !== 'Acquired') ||
      myParcels[0],
    [myParcels]
  );

  const navTabs: { id: CitizenTab; icon: React.FC<{ className?: string }>; badge?: number }[] = [
    { id: 'overview', icon: Home },
    { id: 'records', icon: FileSpreadsheet },
    { id: 'applications', icon: Route },
    { id: 'notifications', icon: Bell, badge: stats.unreadNotices || undefined },
    { id: 'compensation', icon: IndianRupee },
    { id: 'documents', icon: FileText },
    { id: 'submit', icon: MessageSquarePlus },
    { id: 'tracking', icon: Search, badge: stats.openGrievances || undefined },
    { id: 'history', icon: Clock },
  ];

  const handleTrackTicket = (ticketNo: string) => {
    setTrackSeedQuery(ticketNo);
    setTab('tracking');
  };

  return (
    <div
      className={`min-h-screen bg-[#F8F8F6] dark:bg-[#0C1219] text-[#0B1524] dark:text-[#EDF1F5] flex flex-col ${
        largeText ? 'text-[108%]' : ''
      }`}
    >
      {/* Simple, High-Contrast Top Header */}
      <header className="sticky top-0 z-30 bg-white dark:bg-[#111A26] border-b border-[#0B1524]/8 dark:border-slate-200/9">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="shrink-0" aria-label="BhuSetu Home">
              <BrandMark compact />
            </Link>
            <div className="hidden md:block pl-3 border-l border-[#0B1524]/9 dark:border-slate-200/10 min-w-0">
              <p className="font-display text-[13.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] truncate">
                {t.portalTitle}
              </p>
              <p className="text-[11px] text-[#5F6875] dark:text-[#8F9CAE] truncate">{t.portalSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            {/* Accessible Text Size Toggle */}
            <button
              type="button"
              onClick={() => setLargeText((v) => !v)}
              title={t.largerText}
              aria-pressed={largeText}
              className={`h-8 px-2.5 text-[12px] font-semibold rounded-[4px] border transition-colors ${
                largeText
                  ? 'bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] border-[#0B1524] dark:border-[#4CC4AE]'
                  : 'bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5] border-[#0B1524]/14 dark:border-slate-200/16 hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B]'
              }`}
            >
              {largeText ? 'A+' : 'A'}
            </button>

            {/* English | हिन्दी Switcher */}
            <div
              className="inline-flex items-center rounded-[4px] border border-[#0B1524]/14 dark:border-slate-200/16 bg-[#F4F4F1] dark:bg-[#162231] p-0.5 h-8"
              role="group"
              aria-label="Language selector"
            >
              <Globe className="w-3.5 h-3.5 text-[#5F6875] dark:text-[#8F9CAE] ml-1.5 mr-1 hidden sm:block" />
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`h-full px-2.5 text-[12px] font-semibold rounded-[3px] transition-colors ${
                  lang === 'en' ? 'bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5]' : 'text-[#5F6875] dark:text-[#8F9CAE]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('hi')}
                className={`h-full px-2.5 text-[12px] font-semibold rounded-[3px] transition-colors ${
                  lang === 'hi' ? 'bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5]' : 'text-[#5F6875] dark:text-[#8F9CAE]'
                }`}
              >
                हिन्दी
              </button>
            </div>

            {user && user.role !== 'citizen' && (
              <Link
                to="/app"
                className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 text-[12px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] bg-white dark:bg-[#111A26] border border-[#0B1524]/14 dark:border-slate-200/16 rounded-[4px] hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B]"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                {t.officerView}
              </Link>
            )}
            <Link
              to="/"
              className="hidden md:inline-flex items-center gap-1 h-8 px-2 text-[12px] font-medium text-[#526071] dark:text-[#97A3B4] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]"
              aria-label={t.exitPortal}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">{t.exitPortal}</span>
            </Link>
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/login/citizen', { replace: true });
              }}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-[12px] font-semibold text-[#B91C1C] dark:text-[#F87171] bg-white dark:bg-[#111A26] border border-[#B91C1C]/20 rounded-[4px] hover:bg-[#FEF2F2] dark:hover:bg-[#2A161A] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{lang === 'hi' ? 'लॉग आउट' : 'Sign Out'}</span>
            </button>
          </div>
        </div>

        {/* Clean Underline Navigation Tabs */}
        <nav
          aria-label={t.portalTitle}
          className="border-t border-[#0B1524]/8 dark:border-slate-200/9 bg-white dark:bg-[#111A26]"
        >
          <div className="max-w-[1280px] mx-auto px-3 sm:px-6 flex items-center gap-1 overflow-x-auto">
            {navTabs.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 border-b-2 text-[13px] whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'border-[#0F6B5C] dark:border-[#2EA68F] text-[#0B1524] dark:text-[#EDF1F5] font-semibold'
                      : 'border-transparent text-[#5F6875] dark:text-[#8F9CAE] font-medium hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#0F6B5C] dark:text-[#4CC4AE]' : ''}`} />
                  <span>{t.tabs[item.id]}</span>
                  {item.badge !== undefined && (
                    <span className="font-mono-num text-[11px] text-[#0B5448] dark:text-[#5CD0BA] font-semibold tabular-nums">
                      ({item.badge})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
        {/* Clear Demonstration Portal Banner */}
        <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-[6px] bg-[#FEFCE8] border border-[#FDE68A]/80 text-[12.5px] text-[#854D0E]">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309] dark:text-[#FBBF24]" />
          <p className="leading-snug">{t.demoBanner}</p>
        </div>

        {tab === 'overview' && (
          <div className="space-y-5">
            {/* Friendly Greeting */}
            <section className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-5 sm:p-6">
              <p className="text-[12px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE]">{t.portalTitle}</p>
              <h1 className="font-display text-[24px] sm:text-[28px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 tracking-tight">
                {t.welcome}, Ramesh Chandra Verma
              </h1>
              <p className="text-[14.5px] text-[#475569] dark:text-[#9DA9B9] mt-1.5 max-w-2xl leading-relaxed">
                {t.welcomeSub}
              </p>
              <p className="text-[12px] text-[#64748B] dark:text-[#8C99AB] mt-2.5">{t.householdScope}</p>
            </section>

            {/* Unified 5-Cell Hairline Summary Strip */}
            <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-px bg-[#0B1524]/8 dark:bg-slate-200/10 border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] overflow-hidden">
              <button
                type="button"
                onClick={() => setTab('records')}
                className="text-left bg-white dark:bg-[#111A26] p-4 sm:p-5 hover:bg-[#F8F8F6] dark:hover:bg-[#162231] transition-colors"
              >
                <p className="text-[12.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">
                  {t.stats.registeredParcels}
                </p>
                <p className="font-mono-num text-[24px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 tabular-nums">
                  {stats.registeredParcels}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setTab('applications')}
                className="text-left bg-white dark:bg-[#111A26] p-4 sm:p-5 hover:bg-[#F8F8F6] dark:hover:bg-[#162231] transition-colors"
              >
                <p className="text-[12.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">{t.stats.activeCases}</p>
                <p className="font-mono-num text-[24px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 tabular-nums">
                  {stats.activeCases}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setTab('records')}
                className="text-left bg-white dark:bg-[#111A26] p-4 sm:p-5 hover:bg-[#F8F8F6] dark:hover:bg-[#162231] transition-colors"
              >
                <p className="text-[12.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">
                  {t.stats.pendingVerification}
                </p>
                <p className="font-mono-num text-[24px] font-semibold text-[#B45309] dark:text-[#FBBF24] mt-1 tabular-nums">
                  {stats.pendingVerification}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setTab('compensation')}
                className="text-left bg-white dark:bg-[#111A26] p-4 sm:p-5 hover:bg-[#F8F8F6] dark:hover:bg-[#162231] transition-colors"
              >
                <p className="text-[12.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">
                  {t.stats.compensationStatus}
                </p>
                <p className="font-mono-num text-[20px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE] mt-1 tabular-nums">
                  {formatINRFromLakhs(stats.disbursed)}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setTab('tracking')}
                className="text-left bg-white dark:bg-[#111A26] p-4 sm:p-5 hover:bg-[#F8F8F6] dark:hover:bg-[#162231] transition-colors col-span-2 sm:col-span-1"
              >
                <p className="text-[12.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">{t.stats.openGrievances}</p>
                <p className="font-mono-num text-[24px] font-semibold text-[#B91C1C] dark:text-[#F87171] mt-1 tabular-nums">
                  {stats.openGrievances}
                </p>
              </button>
            </section>

            {/* Quick Actions */}
            <section className="space-y-3">
              <h2 className="font-display text-[19px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                {t.quickActionsTitle}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {(
                  [
                    {
                      tab: 'records' as CitizenTab,
                      icon: Search,
                      title: t.quickSearchLand,
                      desc: t.quickSearchLandDesc,
                    },
                    {
                      tab: 'compensation' as CitizenTab,
                      icon: IndianRupee,
                      title: t.quickCheckPayment,
                      desc: t.quickCheckPaymentDesc,
                    },
                    {
                      tab: 'documents' as CitizenTab,
                      icon: Upload,
                      title: t.quickUploadDoc,
                      desc: t.quickUploadDocDesc,
                    },
                    {
                      tab: 'submit' as CitizenTab,
                      icon: MessageSquarePlus,
                      title: t.quickSubmitGrievance,
                      desc: t.quickSubmitGrievanceDesc,
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.tab}
                      type="button"
                      onClick={() => setTab(item.tab)}
                      className="text-left bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 hover:border-[#0F6B5C] dark:hover:border-[#2EA68F] rounded-[6px] p-5 transition-colors group flex flex-col justify-between gap-4"
                    >
                      <div className="w-11 h-11 rounded-[4px] bg-[#EFF5F3] dark:bg-[#132926] text-[#0F6B5C] dark:text-[#4CC4AE] flex items-center justify-center">
                        <Icon className="w-5.5 h-5.5" />
                      </div>
                      <div className="flex items-end justify-between gap-2">
                        <div>
                          <h3 className="font-display text-[16px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                            {item.title}
                          </h3>
                          <p className="text-[13px] text-[#5F6875] dark:text-[#8F9CAE] mt-0.5">{item.desc}</p>
                        </div>
                        <ArrowRight className="w-4.5 h-4.5 text-[#94A3B8] group-hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] shrink-0" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Featured Step-by-Step Progress Tracker */}
            {featuredParcel && (
              <section className="bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[6px] p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-[12.5px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE]">
                      {t.currentProgress}
                    </p>
                    <h3 className="font-display text-[19px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                      {t.khasraNo} {featuredParcel.khasraNo} — {featuredParcel.ownerName}
                    </h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusText
                      label={ACQ_STATUS_LABEL[featuredParcel.acquisitionStatus][lang]}
                      color={STATUS_COLORS[featuredParcel.acquisitionStatus].text}
                    />
                    <button
                      type="button"
                      onClick={() => setTab('applications')}
                      className="text-[13px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE] hover:underline whitespace-nowrap"
                    >
                      {t.viewAllSteps}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                  {APPLICATION_STEPS.map((s) => {
                    const done = s.step < featuredParcel.workflowStep;
                    const active = s.step === featuredParcel.workflowStep;
                    return (
                      <div
                        key={s.step}
                        className={`p-2.5 rounded-[4px] border text-[12px] ${
                          done
                            ? 'bg-[#ECF5F3] dark:bg-[#132926] border-[#0F6B5C]/25 text-[#0B5448] dark:text-[#5CD0BA]'
                            : active
                            ? 'bg-[#0B1524] border-[#0B1524] dark:border-[#4CC4AE] text-white'
                            : 'bg-[#FAFAF8] dark:bg-[#141F2E] border-[#0B1524]/8 dark:border-slate-200/9 text-[#64748B] dark:text-[#8C99AB]'
                        }`}
                      >
                        <p className="font-mono-num font-semibold">0{s.step}</p>
                        <p className="font-medium leading-tight mt-1">{s.title[lang]}</p>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}

        {tab === 'records' && (
          <LandRecordsSection lang={lang} myParcels={myParcels} allParcels={parcels} />
        )}

        {tab === 'applications' && (
          <ApplicationsSection lang={lang} myParcels={myParcels} projects={projects} />
        )}

        {tab === 'notifications' && (
          <NotificationsSection
            lang={lang}
            notifications={myNotifications}
            onMarkRead={markNotificationRead}
            onMarkAllRead={markAllNotificationsRead}
          />
        )}

        {tab === 'compensation' && (
          <CompensationSection
            lang={lang}
            records={myComps}
            parcels={parcels}
            onReceiptDownloaded={(code) =>
              pushToast(
                lang === 'hi' ? 'डेमो रसीद डाउनलोड हो गई' : 'Demo receipt downloaded',
                `${code} — ${t.mockNote}`,
                'info'
              )
            }
          />
        )}

        {tab === 'documents' && (
          <DocumentsSection
            lang={lang}
            myParcels={myParcels}
            documents={myDocs}
            onUpload={addDocument}
          />
        )}

        {tab === 'submit' && (
          <SubmitGrievanceSection
            lang={lang}
            myParcels={myParcels}
            defaultClaimant="Ramesh Chandra Verma"
            onSubmitGrievance={addGrievance}
            onTrackTicket={handleTrackTicket}
          />
        )}

        {tab === 'tracking' && (
          <GrievanceTrackingSection
            key={trackSeedQuery}
            lang={lang}
            grievances={grievances}
            initialQuery={trackSeedQuery}
          />
        )}

        {tab === 'history' && (
          <HistorySection
            lang={lang}
            activities={myActivities}
            documents={myDocs}
            compensations={myComps}
            grievances={myGrievances}
          />
        )}
      </main>

      {/* Simple Accessible Footer */}
      <footer className="bg-white dark:bg-[#111A26] border-t border-[#0B1524]/9 dark:border-slate-200/10 py-5 px-4 sm:px-6 text-center text-[12.5px] text-[#5F6875] dark:text-[#8F9CAE]">
        BhuSetu · {t.portalTitle} — Demo Prototype · {t.mockNote}
      </footer>
    </div>
  );
};
