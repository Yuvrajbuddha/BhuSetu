import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Menu,
  X,
  Map as MapIcon,
  FileText,
  ShieldCheck,
  GitBranch,
  IndianRupee,
  FolderCheck,
  MessageSquareText,
  BarChart3,
} from 'lucide-react';
import { BrandMark, Modal, SectionHeading } from '../components/shared/Primitives';
import { InteractiveHeroMap } from '../components/shared/InteractiveHeroMap';
import { ImageWithFallback } from '../components/shared/ImageWithFallback';
import { ASSETS, ROLE_PROFILES, WORKFLOW_STEPS } from '../data/demoData';
import { useBhuSetu } from '../context/BhuSetuContext';
import { PORTAL_BY_ROLE } from '../context/AuthContext';
import { ThemeToggle } from '../context/ThemeContext';
import { UserRole } from '../types/bhusetu';

const OVERVIEW_ITEMS = [
  {
    index: '01',
    title: 'Centralized land records',
    desc: 'Standardized digital schedules indexing state, district, tehsil, village, survey, Khasra, and Khata identifiers in one searchable ledger.',
    icon: FileText,
  },
  {
    index: '02',
    title: 'Digital land parcel mapping',
    desc: 'Geo-referenced boundary polygons rendered on interactive maps with real-time status layers and parcel inspection.',
    icon: MapIcon,
  },
  {
    index: '03',
    title: 'Acquisition workflow management',
    desc: 'Structured eight-stage progression from initial corridor identification through formal possession handover.',
    icon: GitBranch,
  },
  {
    index: '04',
    title: 'Compensation tracking',
    desc: 'Transparent record-keeping for illustrative valuations, solatium components, award approvals, and staged disbursements.',
    icon: IndianRupee,
  },
  {
    index: '05',
    title: 'Document management',
    desc: 'Centralized archive for Khatauni extracts, survey sheets, statutory notices, consent forms, and award copies.',
    icon: FolderCheck,
  },
  {
    index: '06',
    title: 'Stakeholder coordination',
    desc: 'Role-scoped workspaces aligning central administrators, district officers, landowners, and implementing agencies.',
    icon: ShieldCheck,
  },
  {
    index: '07',
    title: 'Real-time project monitoring',
    desc: 'Corridor-level readiness metrics across districts, helping teams spot bottlenecks before civil works begin.',
    icon: BarChart3,
  },
  {
    index: '08',
    title: 'Transparent grievance management',
    desc: 'Timestamped ticket logging, hearing schedules, and resolution trails accessible to both citizens and officers.',
    icon: MessageSquareText,
  },
];

interface ShowcaseTab {
  id: string;
  label: string;
  title: string;
  description: string;
  points: string[];
  image: string;
  imageAlt: string;
  route: string;
  cta: string;
  caption: string;
}

const SHOWCASE_TABS: ShowcaseTab[] = [
  {
    id: 'gis',
    label: 'GIS Land Mapping',
    title: 'Spatial clarity down to every individual Khasra polygon.',
    description:
      'Replace static paper maps with an interactive Leaflet workspace. Search by village, district, or parcel ID, filter acquisition stages, and inspect ownership and award details straight from the map.',
    points: [
      'Color-coded boundaries paired with explicit status labels',
      'Instant district jumps across Lucknow and Gorakhpur pilot corridors',
      'Switch cleanly between editorial street map and satellite imagery',
    ],
    image: ASSETS.heroAerial,
    imageAlt: 'High-altitude aerial view of agricultural parcels along a planned highway corridor in northern India',
    route: '/app/map',
    cta: 'Open GIS Land Map',
    caption: 'Illustrative corridor visualization · Uttar Pradesh plains',
  },
  {
    id: 'records',
    label: 'Digital Land Records',
    title: 'One unified ledger connecting survey numbers and owners.',
    description:
      'Filter thousands of structured parcel entries by tehsil, classification, or verification status. Open any row to view co-owners, linked documents, and historical workflow updates.',
    points: [
      'Tabular numeric precision for areas in hectares and square meters',
      'Instant CSV exports for district review meetings',
      'Ready to integrate with authorized state land-record APIs',
    ],
    image: ASSETS.digitalRecords,
    imageAlt: 'Minimalist modern public governance desk with digital laptop and organized archival folios',
    route: '/app/records',
    cta: 'Browse Land Records',
    caption: 'Structured demo registry · Lucknow & Gorakhpur',
  },
  {
    id: 'verification',
    label: 'Ownership Verification',
    title: 'Structured verification queues before any notice goes public.',
    description:
      'Reconcile mutation entries, e-KYC checks, and co-owner consent records in a clean review queue. Officers can verify, request clarification, or flag disputes with full audit attribution.',
    points: [
      'Side-by-side deed, Khasra, and map polygon area review',
      'Clarification and dispute flags immediately reflected on the map',
      'Timestamped action log recorded per reviewing officer',
    ],
    image: ASSETS.gisSurvey,
    imageAlt: 'Civil land surveyor reviewing digital topographic boundary plans on a tablet at a corridor site',
    route: '/app/verification',
    cta: 'Review Verification Queue',
    caption: 'Field survey & tehsil reconciliation workflow',
  },
  {
    id: 'workflow',
    label: 'Acquisition Tracking',
    title: 'Monitor corridor progress across all eight statutory stages.',
    description:
      'Track each infrastructure project from preliminary identification to possession handover. Agencies and administrators view the exact percentage of area cleared and remaining.',
    points: [
      'Project-level area acquisition and budget utilization rollups',
      'New land requirement proposals submitted directly by agencies',
      'Clear visibility into parcels awaiting assessment or hearing',
    ],
    image: ASSETS.heroAerial,
    imageAlt: 'Highway corridor intersecting surveyed agricultural parcels',
    route: '/app/projects',
    cta: 'Explore Acquisition Projects',
    caption: 'Corridor readiness monitoring · 4 active demo projects',
  },
  {
    id: 'compensation',
    label: 'Compensation',
    title: 'Transparent breakdowns from assessment to disbursement.',
    description:
      'Inspect base market value, solatium, and structure bonus components separately in clearly labelled illustrative demo ledgers. Record staged releases and preserve payment references.',
    points: [
      'Separate tracking for assessed, approved, partial, and disbursed awards',
      'District comparison charts for rapid administrative oversight',
      'Automatic landowner notification when demo disbursement is recorded',
    ],
    image: ASSETS.digitalRecords,
    imageAlt: 'Governance officer reviewing structured award records on laptop',
    route: '/app/compensation',
    cta: 'View Compensation Ledger',
    caption: 'Illustrative demo figures only · Not live treasury calculations',
  },
  {
    id: 'documents',
    label: 'Documents',
    title: 'Every statutory notice, mandate, and survey sheet indexed.',
    description:
      'Stop chasing fragmented paper files across offices. Upload, categorize, and verify Khatauni extracts, Section 11/19 notices, consent forms, and award orders tied directly to parcel IDs.',
    points: [
      'Parcel-linked document repository with verification states',
      'Instant filtering by document category and district',
      'Local demo upload flow ready for DigiLocker-compatible backends',
    ],
    image: ASSETS.digitalRecords,
    imageAlt: 'Organized archival folios on a clean modern governance desk',
    route: '/app/documents',
    cta: 'Open Document Vault',
    caption: 'Structured metadata archive · Demo repository',
  },
  {
    id: 'grievances',
    label: 'Grievance Redressal',
    title: 'Clear ticket timelines so no objection goes unheard.',
    description:
      'Landowners can log valuation disputes, boundary mismatches, or payment queries linked to their exact Khasra number and track every hearing date and response in plain view.',
    points: [
      'Priority-sorted officer queues with direct hearing notes',
      'Immutable chronological timeline per grievance ticket',
      'Citizen-friendly submission form accessible directly from parcel maps',
    ],
    image: ASSETS.gisSurvey,
    imageAlt: 'Field inspection surveyor verifying land boundary details',
    route: '/app/grievances',
    cta: 'Open Grievance Desk',
    caption: 'Accountable objection tracking · Demo tickets',
  },
  {
    id: 'analytics',
    label: 'Reports & Analytics',
    title: 'Decision-ready district briefs without spreadsheet chaos.',
    description:
      'Visual charts track monthly acquisition velocity, disbursement trends, and district comparisons—ready to export as clean CSV schedules for executive briefings.',
    points: [
      'Interactive monthly progression charts across workflow milestones',
      'District-wise assessed vs. disbursed visual comparisons',
      'One-click CSV downloads across parcels, awards, and grievances',
    ],
    image: ASSETS.heroAerial,
    imageAlt: 'Aerial planning view of land parcels along a major infrastructure link',
    route: '/app/reports',
    cta: 'View Reports & Analytics',
    caption: 'Live aggregations computed from active demo records',
  },
];

const TRANSPARENCY_ACCESS: Record<
  UserRole,
  { visibility: string[]; actions: string[]; sampleScope: string }
> = {
  admin: {
    sampleScope: 'National Oversight · All states, districts & projects',
    visibility: [
      'Cross-state acquisition completion and compensation progress',
      'Pending executive approvals and high-priority grievance escalations',
      'Complete audit trail of officer updates and stakeholder notices',
      'User directory, role permissions, and integration readiness status',
    ],
    actions: ['Approve or return proposals', 'Review national analytics', 'Manage user access', 'Export CSV briefs'],
  },
  state_admin: {
    sampleScope: 'State Secretariat · Multi-district coordination',
    visibility: [
      'District-wise acquisition progress and pending bottlenecks',
      'State award approvals, project milestones, and budget allocation',
      'Escalated land disputes and grievance SLA monitoring',
      'Departmental document repository and statutory notices',
    ],
    actions: ['Approve state milestones', 'Compare district progress', 'Oversee award approvals', 'Review escalations'],
  },
  officer: {
    sampleScope: 'District Collectorate · Lucknow & Gorakhpur Divisions',
    visibility: [
      'Ownership verification queue with mutation and area flags',
      'GIS parcel layers filtered by notice, assessment, and dispute state',
      'Award approval backlog and bank mandate review checklist',
      'Assigned citizen grievances and scheduled hearing calendar',
    ],
    actions: ['Verify Khasra records', 'Issue public notices', 'Record demo disbursements', 'Resolve grievances'],
  },
  citizen: {
    sampleScope: 'Personal Landholding · Village Atrauli, Mohanlalganj',
    visibility: [
      'Exact parcel boundaries, Khasra/Khata identifiers, and classification',
      'Real-time acquisition stage across the 8-step timeline',
      'Plain-language notices and illustrative compensation status',
      'Uploaded document statuses and grievance hearing updates',
    ],
    actions: ['Inspect parcel on GIS map', 'Upload supporting documents', 'Submit new grievance', 'Track award status'],
  },
  agency: {
    sampleScope: 'Corridor Implementation · Eastern & Central UP',
    visibility: [
      'Corridor-level target parcels, hectares acquired, and pending blocks',
      'Spatial view of disputed or unverified bottleneck parcels',
      'Budget utilization across allocated and disbursed demo funds',
      'Handover timelines aligned with engineering milestones',
    ],
    actions: ['Submit land requirements', 'Monitor corridor GIS map', 'Track handover readiness', 'Export parcel schedules'],
  },
};

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { pushToast } = useBhuSetu();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [activeTabId, setActiveTabId] = useState('gis');
  const [selectedRole, setSelectedRole] = useState<UserRole>('officer');
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | 'sih' | null>(null);

  // Contact form state
  const [contactForm, setContactForm] = useState({ name: '', email: '', organization: '', message: '' });
  const [contactError, setContactError] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const activeStep = WORKFLOW_STEPS[activeStepIndex];
  const activeTab = SHOWCASE_TABS.find((t) => t.id === activeTabId) || SHOWCASE_TABS[0];

  const enterWorkspaceAs = (role: UserRole) => {
    const portal = PORTAL_BY_ROLE.get(role);
    navigate(portal ? `/login/${portal.slug}` : '/login');
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      setContactError('Please complete your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactForm.email)) {
      setContactError('Please enter a valid email address.');
      return;
    }
    setContactError('');
    setContactSubmitted(true);
    pushToast('Inquiry received', 'Thank you for reaching out regarding BhuSetu.', 'success');
  };

  const navItems = [
    { label: 'Overview', href: '#overview' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Features', href: '#features' },
    { label: 'Transparency', href: '#transparency' },
    { label: 'Contact', href: '#contact' },
  ];

  return (
    <div className="min-h-screen bg-[#F8F8F6] dark:bg-[#0C1219] text-[#0B1524] dark:text-[#EDF1F5] flex flex-col">
      {/* Navigation Bar — Clean 3-zone contract */}
      <header className="sticky top-0 z-40 bg-[#F8F8F6] dark:bg-[#0C1219] border-b border-[#0B1524]/9 dark:border-slate-200/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <Link to="/" className="shrink-0">
            <BrandMark />
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-[13.5px] font-medium text-[#475569] dark:text-[#9DA9B9]">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-[#0B1524] dark:hover:text-[#EDF1F5] transition-colors whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
            <ThemeToggle />
            <Link
              to="/login"
              className="px-3 py-2 text-[13.5px] font-medium text-[#334155] dark:text-[#C5D0DD] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] transition-colors whitespace-nowrap shrink-0"
            >
              Log in
            </Link>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="px-4 py-2 text-[13px] font-medium bg-[#0B1524] dark:bg-[#2EA68F] text-[#F8F8F6] dark:text-[#071815] rounded-[4px] hover:bg-[#162336] transition-colors whitespace-nowrap shrink-0"
            >
              Get Started
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden p-2 -mr-2 text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F4F2EC] dark:hover:bg-[#1B293B] rounded-[6px] transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Menu Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="lg:hidden border-t border-[#0B1524]/8 dark:border-slate-200/9 bg-[#F8F8F6] dark:bg-[#0C1219] overflow-hidden"
            >
              <div className="px-5 py-4 flex flex-col gap-3">
                {navItems.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-1.5 text-[15px] font-medium text-[#334155] dark:text-[#C5D0DD] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]"
                  >
                    {item.label}
                  </a>
                ))}
                <div className="pt-3 mt-1 border-t border-[#0B1524]/8 dark:border-slate-200/9 flex flex-col gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full py-2.5 text-center text-[14px] font-medium text-[#0B1524] dark:text-[#EDF1F5] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[6px]"
                  >
                    Log in
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/login');
                    }}
                    className="w-full py-2.5 text-center text-[13.5px] font-medium bg-[#0B1524] dark:bg-[#2EA68F] text-[#F8F8F6] dark:text-[#071815] rounded-[4px]"
                  >
                    Get Started
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        {/* B. Hero Section */}
        <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <p className="text-[12.5px] font-semibold tracking-[0.04em] text-[#0F6B5C] dark:text-[#4CC4AE] mb-5">
                National Land Acquisition & Management Platform
              </p>
              <h1 className="font-display text-[clamp(2.25rem,4.1vw,3.65rem)] font-semibold tracking-[-0.03em] leading-[1.06] text-[#0B1524] dark:text-[#EDF1F5] [text-wrap:balance]">
                Bringing India&apos;s Land Acquisition Process Into One Connected System.
              </h1>
              <p className="mt-6 text-[16.5px] leading-[1.68] text-[#475569] dark:text-[#9DA9B9] max-w-xl">
                From land identification and acquisition to compensation, documentation, and project monitoring,
                BhuSetu brings transparency, accountability, and efficiency to every stage of land management.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => navigate('/app')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-[14px] font-medium bg-[#0B1524] dark:bg-[#2EA68F] text-[#F8F8F6] dark:text-[#071815] rounded-[4px] hover:bg-[#162336] transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Platform
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-2 px-5 py-3 text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] border border-[#0B1524]/15 dark:border-slate-200/16 bg-white dark:bg-[#111A26] rounded-[6px] hover:bg-[#F4F2EC] dark:hover:bg-[#1B293B] transition-colors whitespace-nowrap shrink-0"
                >
                  See How It Works
                </a>
              </div>

              <p className="mt-6 text-[12.5px] text-[#5F6875] dark:text-[#8F9CAE]">
                Smart India Hackathon prototype · Interactive demo dataset for Lucknow & Gorakhpur, Uttar Pradesh
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <InteractiveHeroMap />
            </motion.div>
          </div>

          {/* Grounded Editorial Proof Strip */}
          <div className="mt-14 pt-8 border-t border-[#0B1524]/9 dark:border-slate-200/10 grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <p className="font-display text-[28px] font-semibold tracking-tight text-[#0B1524] dark:text-[#EDF1F5] tabular-nums">16</p>
              <p className="text-[13px] text-[#5F6875] dark:text-[#8F9CAE] mt-1">Interactive Demo Parcels Mapped</p>
            </div>
            <div>
              <p className="font-display text-[28px] font-semibold tracking-tight text-[#0B1524] dark:text-[#EDF1F5] tabular-nums">4</p>
              <p className="text-[13px] text-[#5F6875] dark:text-[#8F9CAE] mt-1">Stakeholder Role Dashboards</p>
            </div>
            <div>
              <p className="font-display text-[28px] font-semibold tracking-tight text-[#0B1524] dark:text-[#EDF1F5] tabular-nums">8</p>
              <p className="text-[13px] text-[#5F6875] dark:text-[#8F9CAE] mt-1">Tracked Acquisition Stages</p>
            </div>
            <div>
              <p className="font-display text-[28px] font-semibold tracking-tight text-[#0F6B5C] dark:text-[#4CC4AE] tabular-nums">2</p>
              <p className="text-[13px] text-[#5F6875] dark:text-[#8F9CAE] mt-1">UP Pilot Districts (Lucknow · Gorakhpur)</p>
            </div>
          </div>
        </section>

        {/* C. Platform Overview */}
        <section id="overview" className="border-t border-[#0B1524]/8 dark:border-slate-200/9 bg-white dark:bg-[#111A26] py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
              <SectionHeading
                label="Platform Overview"
                title="Every land record. Every stakeholder. One platform."
                description="Land acquisition touches revenue offices, infrastructure agencies, surveyors, and families. BhuSetu replaces disconnected spreadsheets and paper notices with one coherent, auditable system."
              />
              <Link
                to="/app"
                className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE] hover:text-[#0B5448] dark:hover:text-[#7DD3C4] transition-colors whitespace-nowrap shrink-0"
              >
                Open live workspace
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10 pt-4 border-t border-[#0B1524]/8 dark:border-slate-200/9">
              {OVERVIEW_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.index}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.35 }}
                    className="pt-4 flex flex-col"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <span className="font-mono-num text-[12px] text-[#5F6875] dark:text-[#8F9CAE]">{item.index}</span>
                      <Icon className="w-4 h-4 text-[#0F6B5C] dark:text-[#4CC4AE]" strokeWidth={1.75} />
                    </div>
                    <h3 className="font-display text-[17px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] tracking-tight">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-[14px] leading-[1.6] text-[#5F6875] dark:text-[#8F9CAE]">{item.desc}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* D. How It Works — Interactive 8-Step Workflow */}
        <section id="how-it-works" className="border-t border-[#0B1524]/8 dark:border-slate-200/9 bg-[#F8F8F6] dark:bg-[#0C1219] py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <SectionHeading
              label="How It Works"
              title="Eight clear stages from identification to handover."
              description="Select any stage below to inspect the responsible stakeholder, expected deliverable, and typical administrative window."
            />

            {/* Step Selector Rail */}
            <div className="mt-12 overflow-x-auto pb-2">
              <div className="relative min-w-[760px]">
                {/* Connecting background track */}
                <div className="absolute top-[19px] left-6 right-6 h-[1.5px] bg-[#0B1524]/12" aria-hidden="true" />
                {/* Active progress line */}
                <motion.div
                  className="absolute top-[19px] left-6 h-[2px] bg-[#0F6B5C] origin-left"
                  aria-hidden="true"
                  animate={{
                    width: `calc(${(activeStepIndex / (WORKFLOW_STEPS.length - 1)) * 100}% - ${
                      (activeStepIndex / (WORKFLOW_STEPS.length - 1)) * 48
                    }px)`,
                  }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                />

                <div className="grid grid-cols-8 gap-2 relative">
                  {WORKFLOW_STEPS.map((step, idx) => {
                    const isActive = idx === activeStepIndex;
                    const isCompleted = idx < activeStepIndex;
                    return (
                      <button
                        key={step.number}
                        type="button"
                        onClick={() => setActiveStepIndex(idx)}
                        className="group flex flex-col items-start text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5C] rounded-[6px] p-1"
                      >
                        <span
                          className={`w-9 h-9 rounded-full flex items-center justify-center font-mono-num text-[12px] font-medium border transition-colors ${
                            isActive
                              ? 'bg-[#0B1524] dark:bg-[#2EA68F] text-[#F8F8F6] dark:text-[#071815] border-[#0B1524] dark:border-[#4CC4AE]'
                              : isCompleted
                              ? 'bg-[#0F6B5C] text-white border-[#0F6B5C] dark:border-[#2EA68F]'
                              : 'bg-[#F8F8F6] dark:bg-[#0C1219] text-[#475569] dark:text-[#9DA9B9] border-[#0B1524]/20 dark:border-slate-200/22 group-hover:border-[#0B1524]/50 dark:hover:border-slate-200/42'
                          }`}
                        >
                          {isCompleted ? <Check className="w-4 h-4" /> : step.number}
                        </span>
                        <span
                          className={`mt-3 text-[13px] font-semibold leading-tight transition-colors ${
                            isActive ? 'text-[#0B1524] dark:text-[#EDF1F5]' : 'text-[#5F6875] dark:text-[#8F9CAE] group-hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
                          }`}
                        >
                          {step.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Active Stage Detail Strip */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep.number}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="mt-6 bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[6px] p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center"
              >
                <div className="lg:col-span-7">
                  <p className="font-mono-num text-[12.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE]">
                    Stage {activeStep.number} of 08
                  </p>
                  <h3 className="font-display text-[26px] sm:text-[30px] font-semibold tracking-tight text-[#0B1524] dark:text-[#EDF1F5] mt-2">
                    {activeStep.title}
                  </h3>
                  <p className="mt-3 text-[15.5px] leading-[1.68] text-[#475569] dark:text-[#9DA9B9] max-w-2xl">
                    {activeStep.summary}
                  </p>
                </div>

                <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4 lg:border-l lg:border-[#0B1524]/8 lg:pl-8">
                  <div>
                    <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE]">Primary Stakeholder</p>
                    <p className="text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">{activeStep.owner}</p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE]">Key Deliverable</p>
                    <p className="text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">{activeStep.output}</p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE]">Illustrative Window</p>
                    <p className="font-mono-num text-[14px] font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                      {activeStep.typicalWindow}
                    </p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* E. Feature Showcase — Interactive Tabbed Editorial Split */}
        <section id="features" className="border-t border-[#0B1524]/8 dark:border-slate-200/9 bg-white dark:bg-[#111A26] py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <SectionHeading
              label="Feature Showcase"
              title="Purpose-built modules for every part of the acquisition lifecycle."
            />

            {/* Single-line Horizontal Filter Tabs */}
            <div className="mt-9 flex items-center gap-2 overflow-x-auto pb-2 border-b border-[#0B1524]/8 dark:border-slate-200/9">
              {SHOWCASE_TABS.map((tab) => {
                const active = tab.id === activeTabId;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTabId(tab.id)}
                    className={`relative px-3.5 py-2.5 text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      active ? 'text-[#0B1524] dark:text-[#EDF1F5]' : 'text-[#5F6875] dark:text-[#8F9CAE] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
                    }`}
                  >
                    {tab.label}
                    {active && (
                      <motion.span
                        layoutId="feature-tab-underline"
                        transition={{ duration: 0.2 }}
                        className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-[#0F6B5C]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch"
              >
                <div className="lg:col-span-5 flex flex-col justify-between">
                  <div>
                    <h3 className="font-display text-[26px] sm:text-[30px] font-semibold tracking-[-0.02em] leading-[1.16] text-[#0B1524] dark:text-[#EDF1F5] [text-wrap:balance]">
                      {activeTab.title}
                    </h3>
                    <p className="mt-4 text-[15px] leading-[1.68] text-[#475569] dark:text-[#9DA9B9]">{activeTab.description}</p>
                    <ul className="mt-7 space-y-3.5">
                      {activeTab.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-3 text-[14px] text-[#334155] dark:text-[#C5D0DD]">
                          <Check className="w-4 h-4 text-[#0F6B5C] dark:text-[#4CC4AE] mt-0.5 shrink-0" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-8 pt-6 border-t border-[#0B1524]/8 dark:border-slate-200/9">
                    <Link
                      to={activeTab.route}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-[13.5px] font-medium bg-[#0B1524] dark:bg-[#2EA68F] text-[#F8F8F6] dark:text-[#071815] rounded-[4px] hover:bg-[#162336] transition-colors whitespace-nowrap"
                    >
                      {activeTab.cta}
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-7 flex flex-col">
                  <div className="rounded-[6px] overflow-hidden border border-[#0B1524]/9 dark:border-slate-200/10 bg-[#F4F2EC] flex-1 min-h-[280px] lg:min-h-[380px]">
                    <ImageWithFallback
                      src={activeTab.image}
                      alt={activeTab.imageAlt}
                      className="w-full h-full object-cover"
                      fallbackLabel={activeTab.label}
                    />
                  </div>
                  <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE] mt-3">{activeTab.caption}</p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* F. Transparency Section — Deep Navy Contrast Band */}
        <section id="transparency" className="bg-[#0B1524] dark:bg-[#2EA68F] text-[#F8F8F6] dark:text-[#071815] py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <SectionHeading
              light
              label="Accountability & Access"
              title="Making land acquisition more transparent and accountable."
              description="Every stakeholder sees the exact records, notices, compensation status, and grievances relevant to their role—without opacity or redundant phone calls."
            />

            <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Role List */}
              <div className="lg:col-span-4 flex flex-col divide-y divide-white/10 border-t border-b border-white/10">
                {(['admin', 'state_admin', 'officer', 'citizen', 'agency'] as UserRole[]).map((roleKey) => {
                  const prof = ROLE_PROFILES[roleKey];
                  const active = selectedRole === roleKey;
                  return (
                    <button
                      key={roleKey}
                      type="button"
                      onClick={() => setSelectedRole(roleKey)}
                      className={`py-4 px-2 text-left transition-colors flex items-center justify-between gap-4 ${
                        active ? 'text-[#F8F8F6]' : 'text-[#94A3B8] hover:text-[#F8F8F6]'
                      }`}
                    >
                      <div>
                        <p className="font-display text-[15.5px] font-semibold">{prof.label}</p>
                        <p className="text-[12.5px] text-[#94A3B8] mt-0.5">{prof.jurisdiction}</p>
                      </div>
                      <ArrowRight
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          active ? 'text-[#3AB7A1] translate-x-0.5' : 'text-[#475569] dark:text-[#9DA9B9]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Role Visibility Panel */}
              <div className="lg:col-span-8">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedRole}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="bg-[#142238] border border-white/10 rounded-[6px] p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-white/10">
                      <div>
                        <p className="text-[12px] font-medium text-[#7DD3C4]">
                          {TRANSPARENCY_ACCESS[selectedRole].sampleScope}
                        </p>
                        <h3 className="font-display text-[21px] font-semibold text-[#F8F8F6] mt-1">
                          {ROLE_PROFILES[selectedRole].label}
                        </h3>
                        <p className="text-[14px] text-[#CBD5E1] mt-1.5 max-w-xl">
                          {ROLE_PROFILES[selectedRole].description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => enterWorkspaceAs(selectedRole)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-[13.5px] font-semibold bg-[#0F6B5C] text-white rounded-[6px] hover:bg-[#14806E] transition-colors whitespace-nowrap shrink-0"
                      >
                        Enter Demo View
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6">
                      <div>
                        <p className="text-[12px] font-medium text-[#94A3B8] mb-3">What this role monitors</p>
                        <ul className="space-y-2.5">
                          {TRANSPARENCY_ACCESS[selectedRole].visibility.map((item) => (
                            <li key={item} className="text-[13.5px] text-[#E2E8F0] leading-snug flex gap-2.5">
                              <span className="text-[#3AB7A1] shrink-0">·</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="text-[12px] font-medium text-[#94A3B8] mb-3">Available workspace actions</p>
                        <ul className="space-y-2.5">
                          {TRANSPARENCY_ACCESS[selectedRole].actions.map((act) => (
                            <li key={act} className="text-[13.5px] text-[#E2E8F0] flex items-center gap-2.5">
                              <Check className="w-3.5 h-3.5 text-[#3AB7A1] shrink-0" />
                              <span>{act}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </section>

        {/* G. Contact Section */}
        <section id="contact" className="bg-[#F8F8F6] dark:bg-[#0C1219] py-16 lg:py-20 border-t border-[#0B1524]/8 dark:border-slate-200/9">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <SectionHeading
                label="Contact & Pilot Inquiries"
                title="Built for national scale. Ready for district evaluation."
                description="This Smart India Hackathon prototype demonstrates how authorized land-record systems and GIS layers can unify acquisition governance. Share feedback or request a walkthrough."
              />
              <div className="mt-8 space-y-3 text-[14px] text-[#475569] dark:text-[#9DA9B9]">
                <p>
                  <span className="font-semibold text-[#0B1524] dark:text-[#EDF1F5]">Project Track:</span> Smart India Hackathon (SIH)
                </p>
                <p>
                  <span className="font-semibold text-[#0B1524] dark:text-[#EDF1F5]">Pilot Dataset:</span> Lucknow & Gorakhpur, Uttar Pradesh (Demo)
                </p>
                <p>
                  <span className="font-semibold text-[#0B1524] dark:text-[#EDF1F5]">Data Notice:</span> No live government database connections active
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[6px] p-5 sm:p-6">
              {contactSubmitted ? (
                <div className="py-10 text-center">
                  <div className="w-11 h-11 rounded-full bg-[#ECF5F3] dark:bg-[#132926] text-[#0F6B5C] dark:text-[#4CC4AE] flex items-center justify-center mx-auto">
                    <Check className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-4">Message recorded</h3>
                  <p className="text-[14px] text-[#5F6875] dark:text-[#8F9CAE] mt-2 max-w-md mx-auto">
                    Thank you, {contactForm.name}. Your inquiry has been noted in this demo session.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setContactSubmitted(false);
                      setContactForm({ name: '', email: '', organization: '', message: '' });
                    }}
                    className="mt-6 text-[13.5px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE] hover:text-[#0B5448] dark:hover:text-[#7DD3C4]"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4" noValidate>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="c-name" className="block text-[12.5px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1.5">
                        Full Name
                      </label>
                      <input
                        id="c-name"
                        type="text"
                        value={contactForm.name}
                        onChange={(e) => setContactForm((s) => ({ ...s, name: e.target.value }))}
                        placeholder="Dr. Ananya Sharma"
                        className="w-full px-3.5 py-2.5 text-[14px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[6px] focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F] focus:ring-2 focus:ring-[#0F6B5C]/15"
                      />
                    </div>
                    <div>
                      <label htmlFor="c-email" className="block text-[12.5px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1.5">
                        Work Email
                      </label>
                      <input
                        id="c-email"
                        type="email"
                        value={contactForm.email}
                        onChange={(e) => setContactForm((s) => ({ ...s, email: e.target.value }))}
                        placeholder="ananya@example.org"
                        className="w-full px-3.5 py-2.5 text-[14px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[6px] focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F] focus:ring-2 focus:ring-[#0F6B5C]/15"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="c-org" className="block text-[12.5px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1.5">
                      Department / Institution (optional)
                    </label>
                    <input
                      id="c-org"
                      type="text"
                      value={contactForm.organization}
                      onChange={(e) => setContactForm((s) => ({ ...s, organization: e.target.value }))}
                      placeholder="District Collectorate or SIH Evaluation Panel"
                      className="w-full px-3.5 py-2.5 text-[14px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[6px] focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F] focus:ring-2 focus:ring-[#0F6B5C]/15"
                    />
                  </div>
                  <div>
                    <label htmlFor="c-msg" className="block text-[12.5px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1.5">
                      Message
                    </label>
                    <textarea
                      id="c-msg"
                      rows={4}
                      value={contactForm.message}
                      onChange={(e) => setContactForm((s) => ({ ...s, message: e.target.value }))}
                      placeholder="Tell us what workflow or integration question you would like to discuss."
                      className="w-full px-3.5 py-2.5 text-[14px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[6px] focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F] focus:ring-2 focus:ring-[#0F6B5C]/15 resize-none"
                    />
                  </div>
                  {contactError && <p className="text-[13px] text-[#B91C1C] dark:text-[#F87171]">{contactError}</p>}
                  <div className="pt-1">
                    <button
                      type="submit"
                      className="px-5 py-2.5 text-[13.5px] font-medium bg-[#0B1524] dark:bg-[#2EA68F] text-[#F8F8F6] dark:text-[#071815] rounded-[4px] hover:bg-[#162336] transition-colors"
                    >
                      Send Inquiry
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="bg-white dark:bg-[#111A26] border-t border-[#0B1524]/8 dark:border-slate-200/9 py-14">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[#0B1524]/8 dark:border-slate-200/9">
            <div className="lg:col-span-2">
              <BrandMark />
              <p className="mt-4 text-[14px] leading-[1.65] text-[#5F6875] dark:text-[#8F9CAE] max-w-md">
                BhuSetu is a conceptual National Land Acquisition & Management System created for Smart India
                Hackathon. All records, names, valuations, and notices shown inside the platform are illustrative
                DEMO DATA.
              </p>
            </div>
            <div>
              <p className="text-[12.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mb-3.5">Platform</p>
              <ul className="space-y-2.5 text-[13.5px] text-[#5F6875] dark:text-[#8F9CAE]">
                <li><a href="#overview" className="hover:text-[#0B1524] dark:hover:text-[#EDF1F5]">Overview</a></li>
                <li><a href="#how-it-works" className="hover:text-[#0B1524] dark:hover:text-[#EDF1F5]">How It Works</a></li>
                <li><a href="#features" className="hover:text-[#0B1524] dark:hover:text-[#EDF1F5]">Features</a></li>
                <li><Link to="/app/map" className="hover:text-[#0B1524] dark:hover:text-[#EDF1F5]">GIS Land Map</Link></li>
                <li><Link to="/login" className="hover:text-[#0B1524] dark:hover:text-[#EDF1F5]">Stakeholder Login</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-[12.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mb-3.5">Information</p>
              <ul className="space-y-2.5 text-[13.5px] text-[#5F6875] dark:text-[#8F9CAE]">
                <li><a href="#contact" className="hover:text-[#0B1524] dark:hover:text-[#EDF1F5]">Contact</a></li>
                <li>
                  <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-[#0B1524] dark:hover:text-[#EDF1F5]">
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-[#0B1524] dark:hover:text-[#EDF1F5]">
                    Terms & Conditions
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setLegalModal('sih')} className="hover:text-[#0B1524] dark:hover:text-[#EDF1F5]">
                    SIH Project Information
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[12.5px] text-[#5F6875] dark:text-[#8F9CAE]">
            <p>© 2026 BhuSetu. Smart India Hackathon Prototype.</p>
            <p>Demo Dataset · Designed for future integration with authorized land-record systems</p>
          </div>
        </div>
      </footer>

      {/* Legal / Info Modal */}
      <Modal
        open={legalModal !== null}
        onClose={() => setLegalModal(null)}
        title={
          legalModal === 'privacy'
            ? 'Privacy Policy (Demo)'
            : legalModal === 'terms'
            ? 'Terms & Conditions (Demo)'
            : 'SIH Project Information'
        }
      >
        <div className="space-y-3 text-[14px] leading-[1.68] text-[#475569] dark:text-[#9DA9B9]">
          {legalModal === 'privacy' && (
            <>
              <p>
                BhuSetu operates entirely inside your browser as a Smart India Hackathon frontend prototype. Any
                edits you make—such as uploading document metadata, submitting demo grievances, or updating parcel
                statuses—are stored solely in local browser storage.
              </p>
              <p>
                No personal land records, Aadhaar numbers, bank credentials, or official citizen data are collected
                or transmitted to external servers.
              </p>
            </>
          )}
          {legalModal === 'terms' && (
            <>
              <p>
                All maps, Khasra/Khata numbers, ownership entries, legal notices, and compensation sums displayed
                throughout BhuSetu are fictional DEMO DATA created strictly for educational evaluation.
              </p>
              <p>
                This prototype does not represent an official Government of India portal, legal approval, or
                statutory compensation calculation.
              </p>
            </>
          )}
          {legalModal === 'sih' && (
            <>
              <p>
                <strong className="text-[#0B1524] dark:text-[#EDF1F5]">Project Name:</strong> BhuSetu – National Land Acquisition &
                Management System
              </p>
              <p>
                <strong className="text-[#0B1524] dark:text-[#EDF1F5]">Problem Statement:</strong> Development of a Web-based National
                Land Acquisition & Management System.
              </p>
              <p>
                <strong className="text-[#0B1524] dark:text-[#EDF1F5]">Architecture Readiness:</strong> Designed with clean modular
                adapters so authorized state Bhulekh portals, GIS cadastral services, DigiLocker, and treasury APIs
                can be integrated securely in production deployments.
              </p>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
};
