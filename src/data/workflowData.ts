import {
  AcquisitionProject,
  ProjectWorkflowRecord,
  WorkflowStageInstance,
  WorkflowStageStatus,
} from '../types/bhusetu';

export interface WorkflowStageTemplate {
  stageNumber: number;
  title: string;
  shortTitle: string;
  description: string;
  defaultDepartment: string;
  defaultOfficer: string;
  mandatory: boolean;
  approvalRequired: boolean;
}

export const WORKFLOW_STAGE_TEMPLATES: WorkflowStageTemplate[] = [
  {
    stageNumber: 1,
    title: 'Project Proposal',
    shortTitle: 'Proposal',
    description: 'Scope definition, corridor alignment rationale, and administrative submission.',
    defaultDepartment: 'Implementing Agency Cell',
    defaultOfficer: 'Vikramaditya Singh',
    mandatory: true,
    approvalRequired: true,
  },
  {
    stageNumber: 2,
    title: 'Land Identification',
    shortTitle: 'Identification',
    description: 'GIS boundary mapping of affected Khasra/Khata parcels and corridor extent.',
    defaultDepartment: 'District Survey & GIS Unit',
    defaultOfficer: 'Alok Kumar Verma',
    mandatory: true,
    approvalRequired: false,
  },
  {
    stageNumber: 3,
    title: 'Land Ownership Verification',
    shortTitle: 'Verification',
    description: 'Reconciliation of Khatauni extracts, mutation logs, co-owner shares, and title status.',
    defaultDepartment: 'Tehsil Revenue Desk',
    defaultOfficer: 'Dinesh Kumar Rawat',
    mandatory: true,
    approvalRequired: true,
  },
  {
    stageNumber: 4,
    title: 'Preliminary Investigation',
    shortTitle: 'Investigation',
    description: 'Joint field measurement, social/environmental screening, and feasibility review.',
    defaultDepartment: 'District Collectorate',
    defaultOfficer: 'Meenakshi Srivastava',
    mandatory: true,
    approvalRequired: false,
  },
  {
    stageNumber: 5,
    title: 'Statutory Notification',
    shortTitle: 'Notification',
    description: 'Publication of preliminary notification to affected stakeholders and local bodies.',
    defaultDepartment: 'Special Land Acquisition Office',
    defaultOfficer: 'Meenakshi Srivastava',
    mandatory: true,
    approvalRequired: true,
  },
  {
    stageNumber: 6,
    title: 'Objection and Hearing Management',
    shortTitle: 'Hearings',
    description: 'Receipt of objections, scheduled hearings, and recorded disposal orders.',
    defaultDepartment: 'Hearing & Redressal Desk',
    defaultOfficer: 'Rajeshwar Kulkarni',
    mandatory: true,
    approvalRequired: true,
  },
  {
    stageNumber: 7,
    title: 'Land Valuation',
    shortTitle: 'Valuation',
    description: 'Market/circle rate review, structure & asset assessment, and valuation dossier.',
    defaultDepartment: 'Valuation Committee',
    defaultOfficer: 'Anjali Deshmukh',
    mandatory: true,
    approvalRequired: false,
  },
  {
    stageNumber: 8,
    title: 'Compensation Assessment',
    shortTitle: 'Assessment',
    description: 'Preparation of draft award schedules including applicable entitlements (configurable).',
    defaultDepartment: 'Award Assessment Unit',
    defaultOfficer: 'Meenakshi Srivastava',
    mandatory: true,
    approvalRequired: false,
  },
  {
    stageNumber: 9,
    title: 'Compensation Approval',
    shortTitle: 'Approval',
    description: 'Formal administrative sanction and budget verification prior to fund release.',
    defaultDepartment: 'State Oversight & Finance',
    defaultOfficer: 'Rajeshwar Kulkarni',
    mandatory: true,
    approvalRequired: true,
  },
  {
    stageNumber: 10,
    title: 'Compensation Disbursement',
    shortTitle: 'Disbursement',
    description: 'Beneficiary bank mandate checks, tranche release, and payment reference logging.',
    defaultDepartment: 'District Treasury & LAO',
    defaultOfficer: 'Prakash Chandra',
    mandatory: true,
    approvalRequired: false,
  },
  {
    stageNumber: 11,
    title: 'Possession and Handover',
    shortTitle: 'Handover',
    description: 'Signed possession memoranda and transfer of cleared parcels to implementing agency.',
    defaultDepartment: 'District LAO & Agency',
    defaultOfficer: 'Meenakshi Srivastava',
    mandatory: true,
    approvalRequired: true,
  },
  {
    stageNumber: 12,
    title: 'Acquisition Closure',
    shortTitle: 'Closure',
    description: 'Final revenue record update, archive lock, audit pack, and post-handover sign-off.',
    defaultDepartment: 'State Land Governance Archive',
    defaultOfficer: 'Rajeshwar Kulkarni',
    mandatory: true,
    approvalRequired: true,
  },
];

export const STAGE_STATUS_META: Record<
  WorkflowStageStatus,
  { label: string; color: string; bgSoft: string; borderSoft: string }
> = {
  completed: {
    label: 'Completed',
    color: '#0F6B5C',
    bgSoft: '#ECF5F3',
    borderSoft: 'rgba(15, 107, 92, 0.3)',
  },
  in_progress: {
    label: 'In Progress',
    color: '#2563EB',
    bgSoft: '#EFF6FF',
    borderSoft: 'rgba(37, 99, 235, 0.3)',
  },
  pending_approval: {
    label: 'Pending Approval',
    color: '#B45309',
    bgSoft: '#FFFBEB',
    borderSoft: 'rgba(180, 83, 9, 0.32)',
  },
  revision_needed: {
    label: 'Revision Needed',
    color: '#B91C1C',
    bgSoft: '#FEF2F2',
    borderSoft: 'rgba(185, 28, 28, 0.3)',
  },
  pending: {
    label: 'Upcoming',
    color: '#64748B',
    bgSoft: '#F8FAFC',
    borderSoft: 'rgba(100, 116, 139, 0.2)',
  },
};

const addDays = (baseIso: string, days: number): string => {
  const d = new Date(`${baseIso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

export const buildStagesForProject = (
  currentStage: number,
  currentStatus: WorkflowStageStatus,
  startDate: string,
  overrides?: Partial<Record<number, Partial<WorkflowStageInstance>>>
): WorkflowStageInstance[] => {
  return WORKFLOW_STAGE_TEMPLATES.map((tpl, idx) => {
    const dueDate = addDays(startDate, (idx + 1) * 28);
    let status: WorkflowStageStatus = 'pending';
    let completedDate: string | undefined;
    let approvedBy: string | undefined;
    let approvedDate: string | undefined;

    if (tpl.stageNumber < currentStage) {
      status = 'completed';
      completedDate = addDays(startDate, (idx + 1) * 24);
      if (tpl.approvalRequired) {
        approvedBy = 'Rajeshwar Kulkarni (Demo)';
        approvedDate = completedDate;
      }
    } else if (tpl.stageNumber === currentStage) {
      status = currentStatus;
    }

    const base: WorkflowStageInstance = {
      stageNumber: tpl.stageNumber,
      title: tpl.title,
      shortTitle: tpl.shortTitle,
      description: tpl.description,
      status,
      responsibleOfficer: tpl.defaultOfficer,
      department: tpl.defaultDepartment,
      dueDate,
      completedDate,
      mandatory: tpl.mandatory,
      approvalRequired: tpl.approvalRequired,
      approvedBy,
      approvedDate,
      notes:
        status === 'completed'
          ? 'Stage completed and recorded in the demo lifecycle log.'
          : status === 'pending_approval'
          ? 'Submitted for authorized administrative review and sign-off.'
          : status === 'in_progress'
          ? 'Active stage currently being processed by the assigned officer.'
          : 'Queued pending completion of prior mandatory stages.',
      documents: [],
      remarks: [],
    };

    return overrides?.[tpl.stageNumber] ? { ...base, ...overrides[tpl.stageNumber] } : base;
  });
};

export const createInitialWorkflowForProject = (
  project: AcquisitionProject
): ProjectWorkflowRecord => {
  const start = new Date().toISOString().slice(0, 10);
  return {
    projectId: project.id,
    acquisitionPurpose: project.summary,
    complianceProfile: 'Configurable Demo Framework — Subject to applicable statutory laws & approval',
    currentStage: 1,
    stakeholders: [
      {
        id: `STK-${project.id}-1`,
        name: 'Vikramaditya Singh',
        role: 'Implementing Agency Lead',
        organization: project.agency,
        contactMasked: '+91 ••••• •7104',
      },
      {
        id: `STK-${project.id}-2`,
        name: 'Meenakshi Srivastava',
        role: 'Special Land Acquisition Officer',
        organization: `District Collectorate, ${project.districts[0] || 'Lucknow'}`,
        contactMasked: '+91 ••••• •4820',
      },
      {
        id: `STK-${project.id}-3`,
        name: 'Rajeshwar Kulkarni',
        role: 'Oversight Administrator',
        organization: 'State Land Governance Cell (Demo)',
        contactMasked: '+91 ••••• •1182',
      },
    ],
    stages: buildStagesForProject(1, 'in_progress', start),
    history: [
      {
        id: `WH-${Date.now()}-1`,
        timestamp: `${start} 09:30`,
        actor: 'Vikramaditya Singh',
        roleLabel: 'Agency',
        summary: `Initiated project proposal "${project.title}" with 12 mandatory workflow gates.`,
        stageNumber: 1,
      },
    ],
  };
};

export const INITIAL_PROJECT_WORKFLOWS: ProjectWorkflowRecord[] = [
  {
    projectId: 'PRJ-LKO-01',
    acquisitionPurpose:
      'Construct a six-lane eastern bypass connecting Mohanlalganj and Gosainganj to decongest arterial urban freight corridors and strengthen regional logistics connectivity.',
    complianceProfile:
      'Configurable Demo Framework — Subject to applicable state & central land acquisition statutes',
    currentStage: 10,
    stakeholders: [
      {
        id: 'STK-LKO-1',
        name: 'Vikramaditya Singh',
        role: 'Chief Project Director',
        organization: 'UP Corridor Development Authority (Demo)',
        contactMasked: '+91 ••••• •7104',
      },
      {
        id: 'STK-LKO-2',
        name: 'Meenakshi Srivastava',
        role: 'Special LAO',
        organization: 'District Collectorate, Lucknow',
        contactMasked: '+91 ••••• •4820',
      },
      {
        id: 'STK-LKO-3',
        name: 'Prakash Chandra',
        role: 'Treasury Officer',
        organization: 'Lucknow District Treasury (Demo)',
        contactMasked: '+91 ••••• •6290',
      },
      {
        id: 'STK-LKO-4',
        name: 'Ramesh Chandra Verma',
        role: 'Affected Landowner Rep.',
        organization: 'Village Atrauli Committee',
        contactMasked: '+91 ••••• •4821',
      },
    ],
    stages: buildStagesForProject(10, 'in_progress', '2026-03-10', {
      1: {
        documents: [
          {
            id: 'WD-LKO-1',
            title: 'Lucknow Outer Ring Phase II Concept Note',
            fileName: 'lko_ring_phase2_proposal.pdf',
            category: 'Survey Map',
            uploadedBy: 'Vikramaditya Singh',
            uploadedDate: '2026-03-22',
            fileSize: '2.4 MB',
          },
        ],
      },
      5: {
        documents: [
          {
            id: 'WD-LKO-5',
            title: 'Preliminary Notification Gazette Extract (Demo)',
            fileName: 'sec11_notification_lko01.pdf',
            category: 'Section 11 Notice',
            uploadedBy: 'Meenakshi Srivastava',
            uploadedDate: '2026-07-12',
            fileSize: '1.1 MB',
          },
        ],
      },
      9: {
        documents: [
          {
            id: 'WD-LKO-9',
            title: 'Administrative Sanction & Budget Release Order',
            fileName: 'award_sanction_order_lko01.pdf',
            category: 'Award Order',
            uploadedBy: 'Rajeshwar Kulkarni',
            uploadedDate: '2026-11-04',
            fileSize: '980 KB',
          },
        ],
      },
      10: {
        dueDate: '2027-01-05',
        notes: 'Batch disbursement active across verified Mohanlalganj parcels. 64% of demo budget released.',
        documents: [
          {
            id: 'WD-LKO-10',
            title: 'Verified Beneficiary Bank Mandate Bundle',
            fileName: 'bank_mandates_batch_04.pdf',
            category: 'Bank Mandate',
            uploadedBy: 'Prakash Chandra',
            uploadedDate: '2026-12-12',
            fileSize: '1.7 MB',
          },
        ],
        remarks: [
          {
            id: 'WR-LKO-10-1',
            author: 'Prakash Chandra',
            roleLabel: 'District LAO',
            timestamp: '2026-12-19 14:20',
            text: 'Batch 04 treasury release processed; remaining 3 mandates queued after KYC check.',
          },
        ],
      },
    }),
    history: [
      {
        id: 'WH-LKO-1',
        timestamp: '2026-12-19 14:20',
        actor: 'Prakash Chandra',
        roleLabel: 'District LAO',
        summary: 'Logged batch 04 compensation disbursement update.',
        stageNumber: 10,
      },
      {
        id: 'WH-LKO-2',
        timestamp: '2026-11-04 17:05',
        actor: 'Rajeshwar Kulkarni',
        roleLabel: 'Admin',
        summary: 'Approved Stage 09 (Compensation Approval) after budget reconciliation.',
        stageNumber: 9,
      },
      {
        id: 'WH-LKO-3',
        timestamp: '2026-10-15 11:40',
        actor: 'Meenakshi Srivastava',
        roleLabel: 'District LAO',
        summary: 'Completed Stage 08 (Compensation Assessment) draft award schedules.',
        stageNumber: 8,
      },
    ],
  },
  {
    projectId: 'PRJ-GKP-02',
    acquisitionPurpose:
      'Establish an integrated warehousing, cold-chain, and rail-linked industrial logistics park along the Sahjanwa–Sadar belt to support regional manufacturing.',
    complianceProfile:
      'Configurable Demo Framework — Subject to applicable state & central land acquisition statutes',
    currentStage: 5,
    stakeholders: [
      {
        id: 'STK-GKP-1',
        name: 'Vikramaditya Singh',
        role: 'Implementing Agency Lead',
        organization: 'Eastern UP Industrial Board (Demo)',
        contactMasked: '+91 ••••• •7104',
      },
      {
        id: 'STK-GKP-2',
        name: 'Meenakshi Srivastava',
        role: 'Special LAO',
        organization: 'Gorakhpur Division Collectorate',
        contactMasked: '+91 ••••• •4820',
      },
      {
        id: 'STK-GKP-3',
        name: 'Dinesh Kumar Rawat',
        role: 'Revenue Inspector',
        organization: 'Tehsil Sahjanwa',
        contactMasked: '+91 ••••• •5508',
      },
    ],
    stages: buildStagesForProject(5, 'pending_approval', '2026-07-05', {
      3: {
        documents: [
          {
            id: 'WD-GKP-3',
            title: 'Consolidated Khatauni Reconciliation Sheet',
            fileName: 'khatauni_sahjanwa_v2.pdf',
            category: 'Khatauni Extract',
            uploadedBy: 'Dinesh Kumar Rawat',
            uploadedDate: '2026-09-19',
            fileSize: '3.2 MB',
          },
        ],
      },
      5: {
        dueDate: '2026-12-20', // Deliberately overdue to demonstrate due-date alerting
        notes: 'Draft statutory notification uploaded and awaiting administrator sign-off before publication.',
        documents: [
          {
            id: 'WD-GKP-5',
            title: 'Draft Preliminary Notification — Sahjanwa Block',
            fileName: 'draft_notification_gkp02.pdf',
            category: 'Section 11 Notice',
            uploadedBy: 'Meenakshi Srivastava',
            uploadedDate: '2026-12-16',
            fileSize: '1.4 MB',
          },
        ],
        remarks: [
          {
            id: 'WR-GKP-5-1',
            author: 'Meenakshi Srivastava',
            roleLabel: 'District LAO',
            timestamp: '2026-12-18 16:10',
            text: 'All verified Khasra schedules attached. Requesting Admin approval to publish notification.',
          },
        ],
      },
    }),
    history: [
      {
        id: 'WH-GKP-1',
        timestamp: '2026-12-18 16:10',
        actor: 'Meenakshi Srivastava',
        roleLabel: 'District LAO',
        summary: 'Submitted Stage 05 (Statutory Notification) for administrative approval.',
        stageNumber: 5,
      },
      {
        id: 'WH-GKP-2',
        timestamp: '2026-11-28 12:15',
        actor: 'Meenakshi Srivastava',
        roleLabel: 'District LAO',
        summary: 'Completed Stage 04 (Preliminary Investigation) joint field measurement.',
        stageNumber: 4,
      },
    ],
  },
  {
    projectId: 'PRJ-LKO-03',
    acquisitionPurpose:
      'Build a multi-modal transit interchange integrating regional bus rapid transit, metro feeder spur, and parcel logistics terminals near Amausi.',
    complianceProfile:
      'Configurable Demo Framework — Subject to applicable state & central land acquisition statutes',
    currentStage: 8,
    stakeholders: [
      {
        id: 'STK-MMH-1',
        name: 'Anjali Deshmukh',
        role: 'Valuation Chair',
        organization: 'District Valuation Committee (Demo)',
        contactMasked: '+91 ••••• •3012',
      },
      {
        id: 'STK-MMH-2',
        name: 'Meenakshi Srivastava',
        role: 'Special LAO',
        organization: 'District Collectorate, Lucknow',
        contactMasked: '+91 ••••• •4820',
      },
      {
        id: 'STK-MMH-3',
        name: 'Vikramaditya Singh',
        role: 'Agency Representative',
        organization: 'Lucknow Urban Mobility Cell (Demo)',
        contactMasked: '+91 ••••• •7104',
      },
    ],
    stages: buildStagesForProject(8, 'in_progress', '2026-04-20', {
      8: {
        dueDate: '2027-01-02', // Due soon indicator
        notes: 'Draft commercial parcel award sheets under calculation following finalized circle rate review.',
        remarks: [
          {
            id: 'WR-MMH-8-1',
            author: 'Anjali Deshmukh',
            roleLabel: 'District LAO',
            timestamp: '2026-12-21 10:05',
            text: 'Bijnor commercial frontage multipliers reconciled against submitted structure inventories.',
          },
        ],
      },
    }),
    history: [
      {
        id: 'WH-MMH-1',
        timestamp: '2026-12-21 10:05',
        actor: 'Anjali Deshmukh',
        roleLabel: 'District LAO',
        summary: 'Updated valuation multiplier notes in Stage 08 (Compensation Assessment).',
        stageNumber: 8,
      },
      {
        id: 'WH-MMH-2',
        timestamp: '2026-12-02 15:45',
        actor: 'Anjali Deshmukh',
        roleLabel: 'District LAO',
        summary: 'Completed Stage 07 (Land Valuation) dossier for 62 parcels.',
        stageNumber: 7,
      },
    ],
  },
  {
    projectId: 'PRJ-GKP-04',
    acquisitionPurpose:
      'Linear strip acquisition to enable railway track doubling, grade-separated crossings, and signalling yards between Gorakhpur and Chauri Chaura.',
    complianceProfile:
      'Configurable Demo Framework — Subject to applicable railway & land acquisition rules',
    currentStage: 2,
    stakeholders: [
      {
        id: 'STK-RAL-1',
        name: 'Alok Kumar Verma',
        role: 'Lead GIS Surveyor',
        organization: 'District Survey & GIS Unit',
        contactMasked: '+91 ••••• •8845',
      },
      {
        id: 'STK-RAL-2',
        name: 'Vikramaditya Singh',
        role: 'Agency Coordinator',
        organization: 'North-Eastern Rail Corridor Unit (Demo)',
        contactMasked: '+91 ••••• •7104',
      },
    ],
    stages: buildStagesForProject(2, 'in_progress', '2026-11-12', {
      2: {
        dueDate: '2027-01-14',
        notes: 'Preliminary drone corridor overlay complete; verifying final strip width near Mundera Bazar.',
        documents: [
          {
            id: 'WD-RAL-2',
            title: 'Chauri Chaura Strip Alignment GeoJSON (Demo)',
            fileName: 'gkp_rail_strip_v1.geojson',
            category: 'Survey Map',
            uploadedBy: 'Alok Kumar Verma',
            uploadedDate: '2026-12-10',
            fileSize: '640 KB',
          },
        ],
      },
    }),
    history: [
      {
        id: 'WH-RAL-1',
        timestamp: '2026-12-10 11:20',
        actor: 'Alok Kumar Verma',
        roleLabel: 'District LAO',
        summary: 'Uploaded strip alignment map to Stage 02 (Land Identification).',
        stageNumber: 2,
      },
      {
        id: 'WH-RAL-2',
        timestamp: '2026-11-29 09:50',
        actor: 'Rajeshwar Kulkarni',
        roleLabel: 'Admin',
        summary: 'Approved Stage 01 (Project Proposal).',
        stageNumber: 1,
      },
    ],
  },
];

export const getDueStatus = (
  dueDate: string,
  status: WorkflowStageStatus
): { label: string; tone: 'overdue' | 'due_soon' | 'on_track' | 'done' } => {
  if (status === 'completed') {
    return { label: 'Completed', tone: 'done' };
  }
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const due = new Date(`${dueDate}T00:00:00`);
  const diffDays = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return { label: `Overdue ${Math.abs(diffDays)}d`, tone: 'overdue' };
  }
  if (diffDays <= 7) {
    return { label: `Due in ${diffDays}d`, tone: 'due_soon' };
  }
  return { label: `Due ${dueDate}`, tone: 'on_track' };
};

export const mapStageToProjectStatus = (
  stageNumber: number
): AcquisitionProject['status'] => {
  if (stageNumber <= 2) return 'Planning';
  if (stageNumber <= 8) return 'Assessment';
  if (stageNumber <= 10) return 'Active';
  return 'Handover';
};
