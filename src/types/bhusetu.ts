export type UserRole = 'admin' | 'state_admin' | 'officer' | 'citizen' | 'agency';

export type AcquisitionStatus =
  | 'Identified'
  | 'Under Verification'
  | 'Notified'
  | 'Under Assessment'
  | 'Compensation Approved'
  | 'Disbursed'
  | 'Acquired'
  | 'Disputed';

export type LandClassification =
  | 'Agricultural'
  | 'Commercial'
  | 'Residential'
  | 'Industrial'
  | 'Gram Sabha';

export type VerificationStatus = 'Pending' | 'Verified' | 'Clarification Needed' | 'Disputed';

export type CompensationStatus = 'Not Assessed' | 'Under Assessment' | 'Approved' | 'Partially Disbursed' | 'Disbursed';

export type GrievanceStatus = 'Open' | 'In Review' | 'Hearing Scheduled' | 'Resolved';

export type DocumentCategory =
  | 'Khatauni Extract'
  | 'Survey Map'
  | 'Section 11 Notice'
  | 'Section 19 Notice'
  | 'Consent Form'
  | 'Award Order'
  | 'Bank Mandate';

export interface RoleProfile {
  id: UserRole;
  label: string;
  shortLabel: string;
  name: string;
  designation: string;
  department: string;
  jurisdiction: string;
  email: string;
  description: string;
  avatarUrl?: string;
}

export interface LandParcel {
  id: string;
  parcelCode: string;
  projectId: string;
  state: string;
  district: string;
  tehsil: string;
  village: string;
  surveyNo: string;
  khasraNo: string;
  khataNo: string;
  ownerName: string;
  coOwners: string[];
  ownerPhoneMasked: string;
  areaHectares: number;
  classification: LandClassification;
  acquisitionStatus: AcquisitionStatus;
  verificationStatus: VerificationStatus;
  compensationStatus: CompensationStatus;
  assessedAmountLakhs: number;
  disbursedAmountLakhs: number;
  circleRatePerHaLakhs: number;
  lastUpdated: string;
  coordinates: [number, number][]; // [lat, lng] ring for Leaflet polygon
  center: [number, number];
  remarks: string;
  workflowStep: number; // 1 to 8
}

export interface AcquisitionProject {
  id: string;
  code: string;
  title: string;
  agency: string;
  state: string;
  districts: string[];
  sector: 'Highway Corridor' | 'Industrial Park' | 'Rail Expansion' | 'Multi-Modal Hub';
  stage: string;
  totalParcelsTarget: number;
  areaRequiredHa: number;
  areaAcquiredHa: number;
  budgetAllocatedCr: number;
  budgetDisbursedCr: number;
  targetCompletion: string;
  status: 'Active' | 'Assessment' | 'Handover' | 'Planning';
  summary: string;
}

export interface VerificationItem {
  id: string;
  parcelId: string;
  parcelCode: string;
  ownerName: string;
  district: string;
  village: string;
  khasraNo: string;
  submittedDate: string;
  mutationStatus: 'Updated' | 'Pending Mutation' | 'Mismatch Flagged';
  ekycStatus: 'Demo Verified' | 'Pending' | 'Mismatch';
  consentSigned: boolean;
  status: VerificationStatus;
  assignedOfficer: string;
  note: string;
}

export type PaymentStageStatus =
  | 'Assessment Pending'
  | 'Under Review'
  | 'Approved'
  | 'Payment Processing'
  | 'Disbursed'
  | 'On Hold';

export interface CompensationTransaction {
  id: string;
  date: string;
  amountLakhs: number;
  referenceNo: string;
  status: PaymentStageStatus;
  note: string;
  recordedBy: string;
}

export interface CompensationRecord {
  id: string;
  parcelId: string;
  parcelCode: string;
  ownerName: string;
  district: string;
  village: string;
  baseValueLakhs: number;
  solatiumLakhs: number;
  structureBonusLakhs: number;
  totalAssessedLakhs: number;
  approvedLakhs?: number;
  disbursedLakhs: number;
  status: CompensationStatus;
  paymentStage?: PaymentStageStatus;
  awardDate: string;
  paymentDate?: string;
  paymentRef: string;
  valuationBasis?: string;
  circleRatePerHaLakhs?: number;
  transactions?: CompensationTransaction[];
}

export interface DocumentItem {
  id: string;
  title: string;
  fileName: string;
  category: DocumentCategory;
  parcelCode: string;
  district: string;
  uploadedBy: string;
  uploadedDate: string;
  fileSize: string;
  status: 'Pending Review' | 'Verified' | 'Rejected';
  notes: string;
}

export interface GrievanceAttachment {
  name: string;
  size: string;
  type: string;
  addedDate: string;
}

export interface GrievanceItem {
  id: string;
  ticketNo: string;
  parcelId: string;
  parcelCode: string;
  claimantName: string;
  district: string;
  category: 'Valuation Dispute' | 'Boundary Mismatch' | 'Ownership Claim' | 'Payment Delay' | 'Documentation';
  subject: string;
  description: string;
  submittedDate: string;
  priority: 'High' | 'Medium' | 'Standard';
  status: GrievanceStatus;
  assignedTo: string;
  resolutionNote?: string;
  attachments?: GrievanceAttachment[];
  timeline: { date: string; actor: string; text: string }[];
}

export interface NotificationItem {
  id: string;
  title: string;
  category: 'Statutory Notice' | 'Compensation' | 'Verification' | 'Grievance' | 'Project Update';
  message: string;
  district: string;
  date: string;
  read: boolean;
  targetRoles: UserRole[];
  relatedParcelCode?: string;
}

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  district: string;
  status: 'Active' | 'Invited' | 'Suspended';
  lastActive: string;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  actor: string;
  roleLabel: string;
  action: string;
  detail: string;
  parcelCode?: string;
  district: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

export type WorkflowStageStatus =
  | 'completed'
  | 'in_progress'
  | 'pending_approval'
  | 'revision_needed'
  | 'pending';

export interface WorkflowDocumentRef {
  id: string;
  title: string;
  fileName: string;
  category: DocumentCategory;
  uploadedBy: string;
  uploadedDate: string;
  fileSize: string;
}

export interface WorkflowRemark {
  id: string;
  author: string;
  roleLabel: string;
  timestamp: string;
  text: string;
}

export interface WorkflowActivityItem {
  id: string;
  timestamp: string;
  actor: string;
  roleLabel: string;
  summary: string;
  stageNumber?: number;
}

export interface WorkflowStageInstance {
  stageNumber: number; // 1 to 12
  title: string;
  shortTitle: string;
  description: string;
  status: WorkflowStageStatus;
  responsibleOfficer: string;
  department: string;
  dueDate: string;
  completedDate?: string;
  mandatory: boolean;
  approvalRequired: boolean;
  approvedBy?: string;
  approvedDate?: string;
  notes: string;
  documents: WorkflowDocumentRef[];
  remarks: WorkflowRemark[];
}

export interface ProjectStakeholder {
  id: string;
  name: string;
  role: string;
  organization: string;
  contactMasked: string;
}

export interface ProjectWorkflowRecord {
  projectId: string;
  acquisitionPurpose: string;
  complianceProfile: string;
  currentStage: number; // 1 to 12
  stakeholders: ProjectStakeholder[];
  stages: WorkflowStageInstance[];
  history: WorkflowActivityItem[];
}

