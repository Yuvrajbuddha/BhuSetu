import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AcquisitionProject,
  AcquisitionStatus,
  ActivityEvent,
  CompensationRecord,
  DocumentCategory,
  DocumentItem,
  GrievanceAttachment,
  GrievanceItem,
  GrievanceStatus,
  LandClassification,
  LandParcel,
  ManagedUser,
  NotificationItem,
  PaymentStageStatus,
  CompensationTransaction,
  ProjectWorkflowRecord,
  ToastMessage,
  UserRole,
  VerificationItem,
  VerificationStatus,
  WorkflowDocumentRef,
} from '../types/bhusetu';
import {
  INITIAL_ACTIVITIES,
  INITIAL_COMPENSATION,
  INITIAL_DOCUMENTS,
  INITIAL_GRIEVANCES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PARCELS,
  INITIAL_PROJECTS,
  INITIAL_USERS,
  INITIAL_VERIFICATIONS,
  ROLE_PROFILES,
} from '../data/demoData';
import {
  INITIAL_PROJECT_WORKFLOWS,
  createInitialWorkflowForProject,
  mapStageToProjectStatus,
} from '../data/workflowData';
import {
  getApprovedAmountLakhs,
  getNormalizedPaymentStage,
  mapPaymentStageToLegacyStatus,
} from '../utils/compensation';

const STORAGE_KEY = 'bhusetu_demo_state_v1';

interface PersistedState {
  role: UserRole;
  parcels: LandParcel[];
  projects: AcquisitionProject[];
  verifications: VerificationItem[];
  compensations: CompensationRecord[];
  documents: DocumentItem[];
  grievances: GrievanceItem[];
  notifications: NotificationItem[];
  users: ManagedUser[];
  activities: ActivityEvent[];
  workflows: ProjectWorkflowRecord[];
  preferredBasemap: 'editorial' | 'satellite';
}

const defaultState: PersistedState = {
  role: 'admin',
  parcels: INITIAL_PARCELS,
  projects: INITIAL_PROJECTS,
  verifications: INITIAL_VERIFICATIONS,
  compensations: INITIAL_COMPENSATION,
  documents: INITIAL_DOCUMENTS,
  grievances: INITIAL_GRIEVANCES,
  notifications: INITIAL_NOTIFICATIONS,
  users: INITIAL_USERS,
  activities: INITIAL_ACTIVITIES,
  workflows: INITIAL_PROJECT_WORKFLOWS,
  preferredBasemap: 'editorial',
};

const loadState = (): PersistedState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const existingParcels = Array.isArray(parsed.parcels) ? parsed.parcels : INITIAL_PARCELS;
    const existingIds = new Set(existingParcels.map((p) => p.id));
    const missingSeeds = INITIAL_PARCELS.filter((p) => !existingIds.has(p.id));

    const existingWorkflows = Array.isArray(parsed.workflows)
      ? parsed.workflows
      : INITIAL_PROJECT_WORKFLOWS;
    const existingWfIds = new Set(existingWorkflows.map((w) => w.projectId));
    const missingWorkflows = INITIAL_PROJECT_WORKFLOWS.filter((w) => !existingWfIds.has(w.projectId));

    const seedCompMap = new Map(INITIAL_COMPENSATION.map((c) => [c.id, c]));
    const existingComps = Array.isArray(parsed.compensations)
      ? parsed.compensations
      : INITIAL_COMPENSATION;
    const mergedComps = existingComps.map((c) => {
      const seed = seedCompMap.get(c.id);
      if (!seed) return c;
      return {
        ...c,
        approvedLakhs: typeof c.approvedLakhs === 'number' ? c.approvedLakhs : seed.approvedLakhs,
        paymentStage: c.paymentStage ?? seed.paymentStage,
        paymentDate: c.paymentDate ?? seed.paymentDate,
        valuationBasis: c.valuationBasis ?? seed.valuationBasis,
        circleRatePerHaLakhs:
          typeof c.circleRatePerHaLakhs === 'number'
            ? c.circleRatePerHaLakhs
            : seed.circleRatePerHaLakhs,
        transactions:
          Array.isArray(c.transactions) && c.transactions.length > 0
            ? c.transactions
            : seed.transactions,
      };
    });
    const existingCompIds = new Set(mergedComps.map((c) => c.id));
    const missingComps = INITIAL_COMPENSATION.filter((c) => !existingCompIds.has(c.id));

    return {
      ...defaultState,
      ...parsed,
      parcels: missingSeeds.length > 0 ? [...existingParcels, ...missingSeeds] : existingParcels,
      workflows:
        missingWorkflows.length > 0
          ? [...existingWorkflows, ...missingWorkflows]
          : existingWorkflows,
      compensations:
        missingComps.length > 0 ? [...mergedComps, ...missingComps] : mergedComps,
    };
  } catch {
    return defaultState;
  }
};

interface AddParcelInput {
  district: string;
  tehsil: string;
  village: string;
  surveyNo: string;
  khasraNo: string;
  khataNo: string;
  ownerName: string;
  areaHectares: number;
  classification: LandClassification;
  projectId: string;
}

interface AddGrievanceInput {
  parcelCode: string;
  claimantName: string;
  district: string;
  category: GrievanceItem['category'];
  subject: string;
  description: string;
  priority: GrievanceItem['priority'];
  attachments?: GrievanceAttachment[];
}

interface AddProjectInput {
  title: string;
  agency: string;
  district: string;
  sector: AcquisitionProject['sector'];
  totalParcelsTarget: number;
  areaRequiredHa: number;
  budgetAllocatedCr: number;
  targetCompletion: string;
  summary: string;
}

interface BhuSetuContextValue extends PersistedState {
  currentProfile: typeof ROLE_PROFILES[string];
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (title: string, description?: string, tone?: ToastMessage['tone']) => void;
  setRole: (role: UserRole, announce?: boolean) => void;
  setPreferredBasemap: (mode: 'editorial' | 'satellite') => void;
  updateParcelStatus: (parcelId: string, status: AcquisitionStatus, note?: string) => void;
  addParcel: (input: AddParcelInput) => void;
  updateVerification: (id: string, status: VerificationStatus, note?: string) => void;
  recordDisbursement: (compId: string, amountLakhs: number, paymentRef: string, note?: string) => void;
  updateCompensationStage: (compId: string, stage: PaymentStageStatus, note?: string) => void;
  addDocument: (doc: {
    title: string;
    fileName: string;
    category: DocumentCategory;
    parcelCode: string;
    district: string;
    fileSize: string;
    notes: string;
  }) => void;
  updateDocumentStatus: (docId: string, status: DocumentItem['status']) => void;
  addGrievance: (input: AddGrievanceInput) => string;
  updateGrievanceStatus: (id: string, status: GrievanceStatus, note?: string) => void;
  addProject: (input: AddProjectInput) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  composeNotification: (n: {
    title: string;
    category: NotificationItem['category'];
    message: string;
    district: string;
    relatedParcelCode?: string;
  }) => void;
  toggleUserStatus: (userId: string) => void;
  inviteUser: (u: { name: string; email: string; role: UserRole; department: string; district: string }) => void;
  advanceProjectStage: (
    projectId: string,
    targetStageNumber: number,
    remark?: string
  ) => { ok: boolean; error?: string };
  requestStageApproval: (projectId: string, stageNumber: number, note?: string) => void;
  approveProjectStage: (projectId: string, stageNumber: number, note?: string) => void;
  returnStageForRevision: (projectId: string, stageNumber: number, reason: string) => void;
  addWorkflowRemark: (projectId: string, stageNumber: number, text: string) => void;
  addWorkflowDocument: (
    projectId: string,
    stageNumber: number,
    doc: Omit<WorkflowDocumentRef, 'id' | 'uploadedBy' | 'uploadedDate'>
  ) => void;
  updateWorkflowStageMeta: (
    projectId: string,
    stageNumber: number,
    responsibleOfficer: string,
    dueDate: string
  ) => void;
  resetDemoData: () => void;
}

const BhuSetuContext = createContext<BhuSetuContextValue | undefined>(undefined);

const todayStr = () => new Date().toISOString().slice(0, 10);
const nowStamp = () => {
  const d = new Date();
  return `${d.toISOString().slice(0, 10)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export const BhuSetuProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota failures in restricted sandboxes
    }
  }, [state]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const appendActivity = (
    prev: PersistedState,
    action: string,
    detail: string,
    district: string,
    parcelCode?: string
  ): ActivityEvent[] => {
    const profile = ROLE_PROFILES[prev.role];
    return [
      {
        id: `ACT-${Date.now()}`,
        timestamp: nowStamp(),
        actor: profile.name,
        roleLabel: profile.shortLabel,
        action,
        detail,
        parcelCode,
        district,
      },
      ...prev.activities.slice(0, 24),
    ];
  };

  const setRole = useCallback(
    (role: UserRole, announce = true) => {
      setState((prev) => ({ ...prev, role }));
      if (announce) {
        const profile = ROLE_PROFILES[role];
        pushToast(`Switched to ${profile.label}`, `Viewing workspace as ${profile.name} (demo mode).`, 'info');
      }
    },
    [pushToast]
  );

  const setPreferredBasemap = useCallback((preferredBasemap: 'editorial' | 'satellite') => {
    setState((prev) => ({ ...prev, preferredBasemap }));
  }, []);

  const updateParcelStatus = useCallback(
    (parcelId: string, status: AcquisitionStatus, note?: string) => {
      const stepMap: Record<AcquisitionStatus, number> = {
        Identified: 1,
        'Under Verification': 2,
        Notified: 4,
        'Under Assessment': 5,
        'Compensation Approved': 6,
        Disbursed: 7,
        Acquired: 8,
        Disputed: 5,
      };
      setState((prev) => {
        const target = prev.parcels.find((p) => p.id === parcelId);
        if (!target) return prev;
        const parcels = prev.parcels.map((p) =>
          p.id === parcelId
            ? {
                ...p,
                acquisitionStatus: status,
                workflowStep: stepMap[status],
                lastUpdated: todayStr(),
                remarks: note?.trim() ? note.trim() : p.remarks,
              }
            : p
        );
        return {
          ...prev,
          parcels,
          activities: appendActivity(
            prev,
            `Updated parcel status to ${status}`,
            note || `Stage progressed for Khasra ${target.khasraNo}.`,
            target.district,
            target.parcelCode
          ),
        };
      });
      pushToast('Parcel status updated', `Record moved to "${status}".`, 'success');
    },
    [pushToast]
  );

  const addParcel = useCallback(
    (input: AddParcelInput) => {
      setState((prev) => {
        const isGkp = input.district === 'Gorakhpur';
        const baseLat = isGkp ? 26.72 + Math.random() * 0.012 : 26.748 + Math.random() * 0.012;
        const baseLng = isGkp ? 83.315 + Math.random() * 0.012 : 80.945 + Math.random() * 0.014;
        const coords: [number, number][] = [
          [baseLat, baseLng],
          [baseLat + 0.007, baseLng + 0.001],
          [baseLat + 0.0065, baseLng + 0.0105],
          [baseLat - 0.0005, baseLng + 0.0095],
        ];
        const center: [number, number] = [baseLat + 0.0033, baseLng + 0.0052];
        const codePrefix = isGkp ? 'UP-GKP-NEW' : 'UP-LKO-NEW';
        const num = 600 + prev.parcels.length;
        const parcelCode = `${codePrefix}-${num}`;
        const newParcel: LandParcel = {
          id: `UP-DEMO-${Date.now()}`,
          parcelCode,
          projectId: input.projectId,
          state: 'Uttar Pradesh',
          district: input.district,
          tehsil: input.tehsil,
          village: input.village,
          surveyNo: input.surveyNo,
          khasraNo: input.khasraNo,
          khataNo: input.khataNo,
          ownerName: input.ownerName,
          coOwners: [],
          ownerPhoneMasked: '+91 ••••• •0192',
          areaHectares: input.areaHectares,
          classification: input.classification,
          acquisitionStatus: 'Identified',
          verificationStatus: 'Pending',
          compensationStatus: 'Not Assessed',
          assessedAmountLakhs: 0,
          disbursedAmountLakhs: 0,
          circleRatePerHaLakhs: isGkp ? 24 : 28,
          lastUpdated: todayStr(),
          coordinates: coords,
          center,
          remarks: 'Added via BhuSetu demo registry.',
          workflowStep: 1,
        };
        return {
          ...prev,
          parcels: [newParcel, ...prev.parcels],
          activities: appendActivity(
            prev,
            'Registered new demo parcel',
            `${input.village}, ${input.district} · Khasra ${input.khasraNo}`,
            input.district,
            parcelCode
          ),
        };
      });
      pushToast('Demo parcel registered', `${input.village}, ${input.district} added to the registry and GIS map.`, 'success');
    },
    [pushToast]
  );

  const updateVerification = useCallback(
    (id: string, status: VerificationStatus, note?: string) => {
      setState((prev) => {
        const item = prev.verifications.find((v) => v.id === id);
        if (!item) return prev;
        const verifications = prev.verifications.map((v) =>
          v.id === id ? { ...v, status, note: note?.trim() ? note.trim() : v.note } : v
        );
        const parcels = prev.parcels.map((p) => {
          if (p.id !== item.parcelId) return p;
          return {
            ...p,
            verificationStatus: status,
            acquisitionStatus:
              status === 'Verified' && p.acquisitionStatus === 'Under Verification'
                ? 'Notified'
                : status === 'Disputed'
                ? 'Disputed'
                : p.acquisitionStatus,
            workflowStep: status === 'Verified' ? Math.max(p.workflowStep, 3) : p.workflowStep,
            lastUpdated: todayStr(),
          };
        });
        return {
          ...prev,
          verifications,
          parcels,
          activities: appendActivity(
            prev,
            `Ownership ${status.toLowerCase()}`,
            `Khasra ${item.khasraNo} (${item.ownerName}) marked ${status}.`,
            item.district,
            item.parcelCode
          ),
        };
      });
      pushToast('Verification updated', `Record marked as "${status}".`, status === 'Disputed' ? 'warning' : 'success');
    },
    [pushToast]
  );

  const recordDisbursement = useCallback(
    (compId: string, amountLakhs: number, paymentRef: string, note?: string) => {
      const today = todayStr();
      setState((prev) => {
        const target = prev.compensations.find((c) => c.id === compId);
        if (!target) return prev;
        const profile = ROLE_PROFILES[prev.role];
        const nextDisbursed = Number(
          Math.min(target.totalAssessedLakhs, target.disbursedLakhs + amountLakhs).toFixed(1)
        );
        const nextPaymentStage: PaymentStageStatus =
          nextDisbursed >= target.totalAssessedLakhs - 0.01 ? 'Disbursed' : 'Payment Processing';
        const nextLegacyStatus = mapPaymentStageToLegacyStatus(
          nextPaymentStage,
          nextDisbursed,
          target.totalAssessedLakhs
        );
        const approvedLakhs = Math.max(getApprovedAmountLakhs(target), target.totalAssessedLakhs);
        const newTx: CompensationTransaction = {
          id: `TX-${target.id}-${Date.now().toString().slice(-5)}`,
          date: today,
          amountLakhs: Number(amountLakhs.toFixed(1)),
          referenceNo: paymentRef,
          status: nextPaymentStage,
          note:
            note?.trim() ||
            (nextPaymentStage === 'Disbursed'
              ? 'Final mock tranche recorded; illustrative settlement complete.'
              : 'Partial mock tranche recorded in demo compensation ledger.'),
          recordedBy: `${profile.name} (Demo)`,
        };
        const compensations = prev.compensations.map((c) =>
          c.id === compId
            ? {
                ...c,
                disbursedLakhs: nextDisbursed,
                approvedLakhs,
                status: nextLegacyStatus,
                paymentStage: nextPaymentStage,
                paymentRef,
                paymentDate: today,
                transactions: [newTx, ...(c.transactions || [])],
              }
            : c
        );
        const parcels = prev.parcels.map((p) =>
          p.id === target.parcelId
            ? {
                ...p,
                disbursedAmountLakhs: nextDisbursed,
                compensationStatus: nextLegacyStatus,
                acquisitionStatus:
                  nextPaymentStage === 'Disbursed'
                    ? ('Disbursed' as AcquisitionStatus)
                    : p.acquisitionStatus,
                workflowStep: nextPaymentStage === 'Disbursed' ? 7 : p.workflowStep,
                lastUpdated: today,
              }
            : p
        );
        return {
          ...prev,
          compensations,
          parcels,
          notifications: [
            {
              id: `NTF-${Date.now()}`,
              title: `Demo Disbursement Recorded — ${target.parcelCode}`,
              category: 'Compensation',
              message: `₹${amountLakhs.toFixed(1)} L mock entry recorded for ${target.ownerName} (Ref: ${paymentRef}). No real bank transfer occurred.`,
              district: target.district,
              date: today,
              read: false,
              targetRoles: ['admin', 'state_admin', 'officer', 'citizen'],
              relatedParcelCode: target.parcelCode,
            },
            ...prev.notifications,
          ],
          activities: appendActivity(
            prev,
            'Recorded demo disbursement',
            `₹${amountLakhs.toFixed(1)} L mock entry released under ref ${paymentRef}.`,
            target.district,
            target.parcelCode
          ),
        };
      });
      pushToast('Demo disbursement recorded', `Mock payment entry saved (${paymentRef}).`, 'success');
    },
    [pushToast]
  );

  const updateCompensationStage = useCallback(
    (compId: string, stage: PaymentStageStatus, note?: string) => {
      if (state.role !== 'admin' && state.role !== 'state_admin' && state.role !== 'officer') {
        pushToast(
          'Permission required',
          'Only Government Admin or District LAO demo roles can update payment stages.',
          'warning'
        );
        return;
      }
      const today = todayStr();
      setState((prev) => {
        const target = prev.compensations.find((c) => c.id === compId);
        if (!target) return prev;
        const profile = ROLE_PROFILES[prev.role];
        const prevStage = getNormalizedPaymentStage(target);
        const approvedLakhs =
          stage === 'Approved' || stage === 'Payment Processing' || stage === 'Disbursed'
            ? target.totalAssessedLakhs
            : stage === 'Assessment Pending'
            ? 0
            : getApprovedAmountLakhs(target);
        const nextLegacyStatus = mapPaymentStageToLegacyStatus(
          stage,
          target.disbursedLakhs,
          target.totalAssessedLakhs
        );
        const prefix =
          stage === 'Approved'
            ? 'AWD'
            : stage === 'On Hold'
            ? 'HOLD'
            : stage === 'Disbursed'
            ? 'MOCK-TXN'
            : 'REV';
        const refNo =
          stage === 'Disbursed' && target.paymentRef && !target.paymentRef.startsWith('Pending')
            ? target.paymentRef
            : `${prefix}-${target.id}-${Date.now().toString().slice(-4)}`;
        const newTx: CompensationTransaction = {
          id: `TX-${target.id}-${Date.now().toString().slice(-5)}`,
          date: today,
          amountLakhs:
            stage === 'Approved'
              ? approvedLakhs
              : stage === 'Disbursed'
              ? target.disbursedLakhs
              : 0,
          referenceNo: refNo,
          status: stage,
          note: note?.trim() || `Payment status updated from ${prevStage} to ${stage} (demo).`,
          recordedBy: `${profile.name} (Demo)`,
        };
        const compensations = prev.compensations.map((c) =>
          c.id === compId
            ? {
                ...c,
                paymentStage: stage,
                approvedLakhs,
                status: nextLegacyStatus,
                awardDate:
                  stage === 'Approved' && c.awardDate === 'Pending Award' ? today : c.awardDate,
                paymentDate: stage === 'Disbursed' ? c.paymentDate || today : c.paymentDate,
                paymentRef: stage === 'On Hold' || stage === 'Approved' ? refNo : c.paymentRef,
                transactions: [newTx, ...(c.transactions || [])],
              }
            : c
        );
        const parcels = prev.parcels.map((p) =>
          p.id === target.parcelId
            ? {
                ...p,
                compensationStatus: nextLegacyStatus,
                lastUpdated: today,
              }
            : p
        );
        return {
          ...prev,
          compensations,
          parcels,
          activities: appendActivity(
            prev,
            `Compensation status → ${stage}`,
            `${target.parcelCode} (${target.ownerName})${note?.trim() ? `: ${note.trim()}` : ''}`,
            target.district,
            target.parcelCode
          ),
        };
      });
      pushToast('Payment stage updated', `Record moved to "${stage}" (demo).`, stage === 'On Hold' ? 'warning' : 'success');
    },
    [state.role, pushToast]
  );

  const addDocument = useCallback(
    (doc: {
      title: string;
      fileName: string;
      category: DocumentCategory;
      parcelCode: string;
      district: string;
      fileSize: string;
      notes: string;
    }) => {
      setState((prev) => {
        const profile = ROLE_PROFILES[prev.role];
        const newDoc: DocumentItem = {
          id: `DOC-${Date.now()}`,
          title: doc.title,
          fileName: doc.fileName,
          category: doc.category,
          parcelCode: doc.parcelCode,
          district: doc.district,
          uploadedBy: profile.name,
          uploadedDate: todayStr(),
          fileSize: doc.fileSize,
          status: 'Pending Review',
          notes: doc.notes || 'Uploaded locally in demo workspace.',
        };
        return {
          ...prev,
          documents: [newDoc, ...prev.documents],
          activities: appendActivity(
            prev,
            'Uploaded document record',
            `${doc.category}: ${doc.title}`,
            doc.district,
            doc.parcelCode
          ),
        };
      });
      pushToast('Document added', 'Metadata saved locally in the demo repository.', 'success');
    },
    [pushToast]
  );

  const updateDocumentStatus = useCallback(
    (docId: string, status: DocumentItem['status']) => {
      setState((prev) => {
        const target = prev.documents.find((d) => d.id === docId);
        if (!target) return prev;
        return {
          ...prev,
          documents: prev.documents.map((d) => (d.id === docId ? { ...d, status } : d)),
          activities: appendActivity(
            prev,
            `Document ${status.toLowerCase()}`,
            target.title,
            target.district,
            target.parcelCode
          ),
        };
      });
      pushToast('Document updated', `Marked as "${status}".`, status === 'Rejected' ? 'warning' : 'success');
    },
    [pushToast]
  );

  const addGrievance = useCallback(
    (input: AddGrievanceInput): string => {
      const nextNum = 43 + state.grievances.length;
      const ticketNo = `GRV-2026-${String(nextNum).padStart(3, '0')}`;
      setState((prev) => {
        const matchedParcel = prev.parcels.find((p) => p.parcelCode === input.parcelCode);
        const attachCount = input.attachments?.length || 0;
        const newItem: GrievanceItem = {
          id: `GRV-${Date.now()}`,
          ticketNo,
          parcelId: matchedParcel?.id || 'CUSTOM',
          parcelCode: input.parcelCode,
          claimantName: input.claimantName,
          district: input.district,
          category: input.category,
          subject: input.subject,
          description: input.description,
          submittedDate: todayStr(),
          priority: input.priority,
          status: 'Open',
          assignedTo: input.district === 'Gorakhpur' ? 'Alok Kumar Verma' : 'Meenakshi Srivastava',
          attachments: input.attachments && input.attachments.length > 0 ? input.attachments : undefined,
          timeline: [
            {
              date: todayStr(),
              actor: input.claimantName,
              text:
                attachCount > 0
                  ? `Grievance submitted through BhuSetu portal with ${attachCount} supporting ${attachCount === 1 ? 'file' : 'files'}.`
                  : 'Grievance submitted through BhuSetu portal.',
            },
          ],
        };
        return {
          ...prev,
          grievances: [newItem, ...prev.grievances],
          notifications: [
            {
              id: `NTF-${Date.now()}`,
              title: `New Grievance Filed — ${ticketNo}`,
              category: 'Grievance',
              message: `${input.subject} (${input.parcelCode}).`,
              district: input.district,
              date: todayStr(),
              read: false,
              targetRoles: ['admin', 'state_admin', 'officer'],
              relatedParcelCode: input.parcelCode,
            },
            ...prev.notifications,
          ],
          activities: appendActivity(
            prev,
            'Submitted grievance ticket',
            `${ticketNo}: ${input.subject}`,
            input.district,
            input.parcelCode
          ),
        };
      });
      pushToast('Grievance submitted', `Reference ${ticketNo} registered and assigned to the district officer.`, 'success');
      return ticketNo;
    },
    [state.grievances.length, pushToast]
  );

  const updateGrievanceStatus = useCallback(
    (id: string, status: GrievanceStatus, note?: string) => {
      setState((prev) => {
        const target = prev.grievances.find((g) => g.id === id);
        if (!target) return prev;
        const actor = ROLE_PROFILES[prev.role].name;
        return {
          ...prev,
          grievances: prev.grievances.map((g) =>
            g.id === id
              ? {
                  ...g,
                  status,
                  resolutionNote: status === 'Resolved' ? note || g.resolutionNote : g.resolutionNote,
                  timeline: [
                    ...g.timeline,
                    {
                      date: todayStr(),
                      actor,
                      text: note?.trim() ? note.trim() : `Status changed to ${status}.`,
                    },
                  ],
                }
              : g
          ),
          activities: appendActivity(
            prev,
            `Grievance marked ${status}`,
            `${target.ticketNo} — ${target.subject}`,
            target.district,
            target.parcelCode
          ),
        };
      });
      pushToast('Grievance updated', `Ticket moved to "${status}".`, 'success');
    },
    [pushToast]
  );

  const addProject = useCallback(
    (input: AddProjectInput) => {
      setState((prev) => {
        const code = `UP-REQ-2026-${12 + prev.projects.length}`;
        const newProj: AcquisitionProject = {
          id: `PRJ-${Date.now()}`,
          code,
          title: input.title,
          agency: input.agency,
          state: 'Uttar Pradesh',
          districts: [input.district],
          sector: input.sector,
          stage: 'Preliminary Identification',
          totalParcelsTarget: input.totalParcelsTarget,
          areaRequiredHa: input.areaRequiredHa,
          areaAcquiredHa: 0,
          budgetAllocatedCr: input.budgetAllocatedCr,
          budgetDisbursedCr: 0,
          targetCompletion: input.targetCompletion,
          status: 'Planning',
          summary: input.summary,
        };
        return {
          ...prev,
          projects: [newProj, ...prev.projects],
          workflows: [createInitialWorkflowForProject(newProj), ...prev.workflows],
          activities: appendActivity(
            prev,
            'Created land requirement proposal',
            `${input.title} (${input.areaRequiredHa} ha)`,
            input.district
          ),
        };
      });
      pushToast('Project requirement submitted', `"${input.title}" added with a 12-stage workflow.`, 'success');
    },
    [pushToast]
  );

  const advanceProjectStage = useCallback(
    (projectId: string, targetStageNumber: number, remark?: string): { ok: boolean; error?: string } => {
      if (state.role !== 'admin' && state.role !== 'state_admin' && state.role !== 'officer') {
        const error = 'Only Government Admin or District LAO demo roles can transition workflow stages.';
        pushToast('Permission required', error, 'warning');
        return { ok: false, error };
      }
      const wf = state.workflows.find((w) => w.projectId === projectId);
      const proj = state.projects.find((p) => p.id === projectId);
      if (!wf || !proj) {
        return { ok: false, error: 'Project workflow record not found.' };
      }
      if (targetStageNumber < 1 || targetStageNumber > 12) {
        return { ok: false, error: 'Invalid workflow stage number.' };
      }

      // Enforce mandatory stage sequencing: cannot skip incomplete mandatory stages
      const targetStage = wf.stages.find((s) => s.stageNumber === targetStageNumber);
      if (targetStageNumber > wf.currentStage) {
        const incompleteMandatory = wf.stages.filter(
          (s) => s.stageNumber < targetStageNumber && s.mandatory && s.status !== 'completed'
        );
        // Allow advancing by exactly 1 stage when the current stage is being completed right now
        const blocking = incompleteMandatory.filter((s) => s.stageNumber !== wf.currentStage);
        if (blocking.length > 0) {
          const names = blocking.map((s) => `${String(s.stageNumber).padStart(2, '0')}. ${s.shortTitle}`).join(', ');
          const error = `Cannot skip mandatory stages. Complete first: ${names}.`;
          pushToast('Mandatory stages incomplete', error, 'warning');
          return { ok: false, error };
        }
        const curr = wf.stages.find((s) => s.stageNumber === wf.currentStage);
        if (curr && curr.approvalRequired && curr.status !== 'completed' && !curr.approvedBy) {
          const error = `Stage ${String(curr.stageNumber).padStart(2, '0')} (${curr.title}) requires administrative approval before moving forward.`;
          pushToast('Approval required', error, 'warning');
          return { ok: false, error };
        }
      }

      const profile = ROLE_PROFILES[state.role];
      const stamp = nowStamp();
      const today = todayStr();

      setState((prev) => {
        const nextWorkflows = prev.workflows.map((w) => {
          if (w.projectId !== projectId) return w;
          const nextStages = w.stages.map((s) => {
            if (s.stageNumber < targetStageNumber) {
              return {
                ...s,
                status: 'completed' as const,
                completedDate: s.completedDate || today,
                approvedBy: s.approvalRequired ? s.approvedBy || `${profile.name} (Demo)` : s.approvedBy,
                approvedDate: s.approvalRequired ? s.approvedDate || today : s.approvedDate,
              };
            }
            if (s.stageNumber === targetStageNumber) {
              const nextRemarks = remark?.trim()
                ? [
                    {
                      id: `WR-${Date.now()}`,
                      author: profile.name,
                      roleLabel: profile.shortLabel,
                      timestamp: stamp,
                      text: remark.trim(),
                    },
                    ...s.remarks,
                  ]
                : s.remarks;
              return {
                ...s,
                status: s.status === 'completed' ? ('completed' as const) : ('in_progress' as const),
                remarks: nextRemarks,
              };
            }
            return s;
          });

          return {
            ...w,
            currentStage: targetStageNumber,
            stages: nextStages,
            history: [
              {
                id: `WH-${Date.now()}`,
                timestamp: stamp,
                actor: profile.name,
                roleLabel: profile.shortLabel,
                summary: `Moved project to Stage ${String(targetStageNumber).padStart(2, '0')}: ${targetStage?.title || ''}${remark?.trim() ? ` — "${remark.trim()}"` : ''}`,
                stageNumber: targetStageNumber,
              },
              ...w.history,
            ],
          };
        });

        const nextProjects = prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                stage: targetStage?.title || p.stage,
                status: mapStageToProjectStatus(targetStageNumber),
              }
            : p
        );

        return {
          ...prev,
          workflows: nextWorkflows,
          projects: nextProjects,
          activities: appendActivity(
            prev,
            'Advanced workflow stage',
            `${proj.code} → Stage ${String(targetStageNumber).padStart(2, '0')} (${targetStage?.title || ''})`,
            proj.districts[0] || 'Lucknow'
          ),
        };
      });

      pushToast(
        'Workflow stage updated',
        `${proj.code} moved to ${String(targetStageNumber).padStart(2, '0')}. ${targetStage?.title || ''}.`,
        'success'
      );
      return { ok: true };
    },
    [state.role, state.workflows, state.projects, pushToast]
  );

  const requestStageApproval = useCallback(
    (projectId: string, stageNumber: number, note?: string) => {
      if (state.role !== 'admin' && state.role !== 'state_admin' && state.role !== 'officer') {
        pushToast('Permission required', 'Only Admin or District LAO roles can request approval.', 'warning');
        return;
      }
      const profile = ROLE_PROFILES[state.role];
      const stamp = nowStamp();
      setState((prev) => {
        const proj = prev.projects.find((p) => p.id === projectId);
        return {
          ...prev,
          workflows: prev.workflows.map((w) => {
            if (w.projectId !== projectId) return w;
            const stageTitle = w.stages.find((s) => s.stageNumber === stageNumber)?.title || '';
            return {
              ...w,
              stages: w.stages.map((s) =>
                s.stageNumber === stageNumber
                  ? {
                      ...s,
                      status: 'pending_approval',
                      remarks: note?.trim()
                        ? [
                            {
                              id: `WR-${Date.now()}`,
                              author: profile.name,
                              roleLabel: profile.shortLabel,
                              timestamp: stamp,
                              text: note.trim(),
                            },
                            ...s.remarks,
                          ]
                        : s.remarks,
                    }
                  : s
              ),
              history: [
                {
                  id: `WH-${Date.now()}`,
                  timestamp: stamp,
                  actor: profile.name,
                  roleLabel: profile.shortLabel,
                  summary: `Submitted Stage ${String(stageNumber).padStart(2, '0')} (${stageTitle}) for approval.`,
                  stageNumber,
                },
                ...w.history,
              ],
            };
          }),
          activities: proj
            ? appendActivity(
                prev,
                'Requested stage approval',
                `${proj.code} Stage ${String(stageNumber).padStart(2, '0')}`,
                proj.districts[0] || 'Lucknow'
              )
            : prev.activities,
        };
      });
      pushToast('Approval requested', `Stage ${String(stageNumber).padStart(2, '0')} marked Pending Approval.`, 'info');
    },
    [state.role, pushToast]
  );

  const approveProjectStage = useCallback(
    (projectId: string, stageNumber: number, note?: string) => {
      if (state.role !== 'admin' && state.role !== 'state_admin' && state.role !== 'officer') {
        pushToast('Permission required', 'Only authorized Admin or District LAO roles can approve stages.', 'warning');
        return;
      }
      const profile = ROLE_PROFILES[state.role];
      const stamp = nowStamp();
      const today = todayStr();

      setState((prev) => {
        const proj = prev.projects.find((p) => p.id === projectId);
        const wf = prev.workflows.find((w) => w.projectId === projectId);
        if (!wf) return prev;
        const nextStageNum = Math.min(12, stageNumber + 1);
        const isFinalStage = stageNumber === 12;

        const nextWorkflows = prev.workflows.map((w) => {
          if (w.projectId !== projectId) return w;
          const stageTitle = w.stages.find((s) => s.stageNumber === stageNumber)?.title || '';
          const nextStages = w.stages.map((s) => {
            if (s.stageNumber === stageNumber) {
              return {
                ...s,
                status: 'completed' as const,
                completedDate: today,
                approvedBy: `${profile.name} (Demo)`,
                approvedDate: today,
                remarks: note?.trim()
                  ? [
                      {
                        id: `WR-${Date.now()}`,
                        author: profile.name,
                        roleLabel: profile.shortLabel,
                        timestamp: stamp,
                        text: note.trim(),
                      },
                      ...s.remarks,
                    ]
                  : s.remarks,
              };
            }
            if (!isFinalStage && s.stageNumber === nextStageNum && s.status === 'pending') {
              return { ...s, status: 'in_progress' as const };
            }
            return s;
          });
          return {
            ...w,
            currentStage: isFinalStage ? 12 : Math.max(w.currentStage, nextStageNum),
            stages: nextStages,
            history: [
              {
                id: `WH-${Date.now()}`,
                timestamp: stamp,
                actor: profile.name,
                roleLabel: profile.shortLabel,
                summary: `Approved & completed Stage ${String(stageNumber).padStart(2, '0')} (${stageTitle}).`,
                stageNumber,
              },
              ...w.history,
            ],
          };
        });

        const nextProjects = prev.projects.map((p) => {
          if (p.id !== projectId) return p;
          const updatedWf = nextWorkflows.find((w) => w.projectId === projectId);
          const curTitle = updatedWf?.stages.find((s) => s.stageNumber === (isFinalStage ? 12 : nextStageNum))?.title || p.stage;
          return {
            ...p,
            stage: isFinalStage ? 'Acquisition Closed' : curTitle,
            status: mapStageToProjectStatus(isFinalStage ? 12 : nextStageNum),
          };
        });

        return {
          ...prev,
          workflows: nextWorkflows,
          projects: nextProjects,
          activities: proj
            ? appendActivity(
                prev,
                'Approved workflow stage',
                `${proj.code} Stage ${String(stageNumber).padStart(2, '0')}`,
                proj.districts[0] || 'Lucknow'
              )
            : prev.activities,
        };
      });

      pushToast('Stage approved', `Stage ${String(stageNumber).padStart(2, '0')} signed off and recorded.`, 'success');
    },
    [state.role, pushToast]
  );

  const returnStageForRevision = useCallback(
    (projectId: string, stageNumber: number, reason: string) => {
      if (state.role !== 'admin' && state.role !== 'state_admin' && state.role !== 'officer') {
        pushToast('Permission required', 'Only Admin or District LAO roles can return stages.', 'warning');
        return;
      }
      const profile = ROLE_PROFILES[state.role];
      const stamp = nowStamp();
      setState((prev) => ({
        ...prev,
        workflows: prev.workflows.map((w) => {
          if (w.projectId !== projectId) return w;
          const stageTitle = w.stages.find((s) => s.stageNumber === stageNumber)?.title || '';
          return {
            ...w,
            stages: w.stages.map((s) =>
              s.stageNumber === stageNumber
                ? {
                    ...s,
                    status: 'revision_needed',
                    remarks: [
                      {
                        id: `WR-${Date.now()}`,
                        author: profile.name,
                        roleLabel: profile.shortLabel,
                        timestamp: stamp,
                        text: `Returned for revision: ${reason.trim() || 'Additional documentation requested.'}`,
                      },
                      ...s.remarks,
                    ],
                  }
                : s
            ),
            history: [
              {
                id: `WH-${Date.now()}`,
                timestamp: stamp,
                actor: profile.name,
                roleLabel: profile.shortLabel,
                summary: `Returned Stage ${String(stageNumber).padStart(2, '0')} (${stageTitle}) for revision.`,
                stageNumber,
              },
              ...w.history,
            ],
          };
        }),
      }));
      pushToast('Returned for revision', `Stage ${String(stageNumber).padStart(2, '0')} flagged for updates.`, 'warning');
    },
    [state.role, pushToast]
  );

  const addWorkflowRemark = useCallback(
    (projectId: string, stageNumber: number, text: string) => {
      if (!text.trim()) return;
      const profile = ROLE_PROFILES[state.role];
      const stamp = nowStamp();
      setState((prev) => ({
        ...prev,
        workflows: prev.workflows.map((w) => {
          if (w.projectId !== projectId) return w;
          return {
            ...w,
            stages: w.stages.map((s) =>
              s.stageNumber === stageNumber
                ? {
                    ...s,
                    remarks: [
                      {
                        id: `WR-${Date.now()}`,
                        author: profile.name,
                        roleLabel: profile.shortLabel,
                        timestamp: stamp,
                        text: text.trim(),
                      },
                      ...s.remarks,
                    ],
                  }
                : s
            ),
            history: [
              {
                id: `WH-${Date.now()}`,
                timestamp: stamp,
                actor: profile.name,
                roleLabel: profile.shortLabel,
                summary: `Added remark on Stage ${String(stageNumber).padStart(2, '0')}.`,
                stageNumber,
              },
              ...w.history,
            ],
          };
        }),
      }));
      pushToast('Remark posted', 'Comment saved to stage history.', 'success');
    },
    [state.role, pushToast]
  );

  const addWorkflowDocument = useCallback(
    (
      projectId: string,
      stageNumber: number,
      doc: Omit<WorkflowDocumentRef, 'id' | 'uploadedBy' | 'uploadedDate'>
    ) => {
      const profile = ROLE_PROFILES[state.role];
      const stamp = nowStamp();
      const today = todayStr();
      setState((prev) => ({
        ...prev,
        workflows: prev.workflows.map((w) => {
          if (w.projectId !== projectId) return w;
          return {
            ...w,
            stages: w.stages.map((s) =>
              s.stageNumber === stageNumber
                ? {
                    ...s,
                    documents: [
                      {
                        id: `WD-${Date.now()}`,
                        ...doc,
                        uploadedBy: profile.name,
                        uploadedDate: today,
                      },
                      ...s.documents,
                    ],
                  }
                : s
            ),
            history: [
              {
                id: `WH-${Date.now()}`,
                timestamp: stamp,
                actor: profile.name,
                roleLabel: profile.shortLabel,
                summary: `Attached "${doc.title}" to Stage ${String(stageNumber).padStart(2, '0')}.`,
                stageNumber,
              },
              ...w.history,
            ],
          };
        }),
      }));
      pushToast('Document attached', `"${doc.title}" linked to Stage ${String(stageNumber).padStart(2, '0')}.`, 'success');
    },
    [state.role, pushToast]
  );

  const updateWorkflowStageMeta = useCallback(
    (projectId: string, stageNumber: number, responsibleOfficer: string, dueDate: string) => {
      if (state.role !== 'admin' && state.role !== 'state_admin' && state.role !== 'officer') {
        pushToast('Permission required', 'Only Admin or District LAO roles can edit officer assignments.', 'warning');
        return;
      }
      const profile = ROLE_PROFILES[state.role];
      const stamp = nowStamp();
      setState((prev) => ({
        ...prev,
        workflows: prev.workflows.map((w) => {
          if (w.projectId !== projectId) return w;
          return {
            ...w,
            stages: w.stages.map((s) =>
              s.stageNumber === stageNumber
                ? {
                    ...s,
                    responsibleOfficer: responsibleOfficer.trim() || s.responsibleOfficer,
                    dueDate: dueDate || s.dueDate,
                  }
                : s
            ),
            history: [
              {
                id: `WH-${Date.now()}`,
                timestamp: stamp,
                actor: profile.name,
                roleLabel: profile.shortLabel,
                summary: `Updated Stage ${String(stageNumber).padStart(2, '0')} owner to ${responsibleOfficer.trim()} (due ${dueDate}).`,
                stageNumber,
              },
              ...w.history,
            ],
          };
        }),
      }));
      pushToast('Assignment updated', `Stage ${String(stageNumber).padStart(2, '0')} officer and due date saved.`, 'success');
    },
    [state.role, pushToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    pushToast('All caught up', 'All notifications marked as read.', 'info');
  }, [pushToast]);

  const composeNotification = useCallback(
    (n: {
      title: string;
      category: NotificationItem['category'];
      message: string;
      district: string;
      relatedParcelCode?: string;
    }) => {
      setState((prev) => ({
        ...prev,
        notifications: [
          {
            id: `NTF-${Date.now()}`,
            title: n.title,
            category: n.category,
            message: n.message,
            district: n.district,
            date: todayStr(),
            read: false,
            targetRoles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
            relatedParcelCode: n.relatedParcelCode,
          },
          ...prev.notifications,
        ],
        activities: appendActivity(prev, 'Published notification', n.title, n.district, n.relatedParcelCode),
      }));
      pushToast('Notice published', 'Stakeholders in the demo workspace can now view it.', 'success');
    },
    [pushToast]
  );

  const toggleUserStatus = useCallback(
    (userId: string) => {
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId ? { ...u, status: u.status === 'Active' ? 'Suspended' : 'Active' } : u
        ),
      }));
      pushToast('User access updated', 'Stakeholder account status saved.', 'info');
    },
    [pushToast]
  );

  const inviteUser = useCallback(
    (u: { name: string; email: string; role: UserRole; department: string; district: string }) => {
      setState((prev) => ({
        ...prev,
        users: [
          {
            id: `USR-${Date.now()}`,
            ...u,
            status: 'Invited',
            lastActive: 'Pending invite acceptance',
          },
          ...prev.users,
        ],
      }));
      pushToast('Invitation created', `${u.name} added to the demo directory.`, 'success');
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setState(defaultState);
    pushToast('Demo data restored', 'All parcels, grievances, and notices reset to baseline.', 'info');
  }, [pushToast]);

  const value = useMemo<BhuSetuContextValue>(
    () => ({
      ...state,
      currentProfile: ROLE_PROFILES[state.role],
      toasts,
      dismissToast,
      pushToast,
      setRole,
      setPreferredBasemap,
      updateParcelStatus,
      addParcel,
      updateVerification,
      recordDisbursement,
      updateCompensationStage,
      addDocument,
      updateDocumentStatus,
      addGrievance,
      updateGrievanceStatus,
      addProject,
      markNotificationRead,
      markAllNotificationsRead,
      composeNotification,
      toggleUserStatus,
      inviteUser,
      advanceProjectStage,
      requestStageApproval,
      approveProjectStage,
      returnStageForRevision,
      addWorkflowRemark,
      addWorkflowDocument,
      updateWorkflowStageMeta,
      resetDemoData,
    }),
    [
      state,
      toasts,
      dismissToast,
      pushToast,
      setRole,
      setPreferredBasemap,
      updateParcelStatus,
      addParcel,
      updateVerification,
      recordDisbursement,
      updateCompensationStage,
      addDocument,
      updateDocumentStatus,
      addGrievance,
      updateGrievanceStatus,
      addProject,
      markNotificationRead,
      markAllNotificationsRead,
      composeNotification,
      toggleUserStatus,
      inviteUser,
      advanceProjectStage,
      requestStageApproval,
      approveProjectStage,
      returnStageForRevision,
      addWorkflowRemark,
      addWorkflowDocument,
      updateWorkflowStageMeta,
      resetDemoData,
    ]
  );

  return <BhuSetuContext.Provider value={value}>{children}</BhuSetuContext.Provider>;
};

export const useBhuSetu = () => {
  const ctx = useContext(BhuSetuContext);
  if (!ctx) throw new Error('useBhuSetu must be used inside BhuSetuProvider');
  return ctx;
};
