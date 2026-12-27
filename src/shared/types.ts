import type { UserRole } from '../types/bhusetu';

export type { UserRole };

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

export interface ApiErrorResponse {
  error: string;
  code?: string;
  details?: Record<string, string[]>;
}

export interface ListQueryParams {
  page?: number;
  pageSize?: number;
  q?: string;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  status?: string;
  stateId?: number;
  districtId?: number;
  tehsilId?: number;
  villageId?: number;
  projectId?: number;
  category?: string;
  role?: UserRole;
}

export interface AuthenticatedActor {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  provider: 'firebase' | 'demo_token';
  permissions: string[];
  dbUserId?: number;
}

export const ROLE_PERMISSIONS_MAP: Record<UserRole, string[]> = {
  admin: [
    'dashboard:view',
    'map:view',
    'records:view',
    'records:edit',
    'projects:view',
    'projects:manage',
    'verification:view',
    'verification:manage',
    'compensation:view',
    'compensation:manage',
    'documents:view',
    'documents:manage',
    'grievances:view',
    'grievances:manage',
    'notifications:view',
    'notifications:publish',
    'reports:view',
    'users:manage',
    'audit:view',
    'settings:view',
    'citizen_portal:view',
  ],
  state_admin: [
    'dashboard:view',
    'map:view',
    'records:view',
    'records:edit',
    'projects:view',
    'projects:manage',
    'verification:view',
    'verification:manage',
    'compensation:view',
    'compensation:manage',
    'documents:view',
    'documents:manage',
    'grievances:view',
    'grievances:manage',
    'notifications:view',
    'notifications:publish',
    'reports:view',
    'audit:view',
    'settings:view',
    'citizen_portal:view',
  ],
  officer: [
    'dashboard:view',
    'map:view',
    'records:view',
    'records:edit',
    'projects:view',
    'projects:manage',
    'verification:view',
    'verification:manage',
    'compensation:view',
    'compensation:manage',
    'documents:view',
    'documents:manage',
    'grievances:view',
    'grievances:manage',
    'notifications:view',
    'notifications:publish',
    'reports:view',
    'settings:view',
    'citizen_portal:view',
  ],
  agency: [
    'dashboard:view',
    'map:view',
    'records:view',
    'projects:view',
    'projects:manage',
    'documents:view',
    'notifications:view',
    'reports:view',
    'settings:view',
  ],
  citizen: [
    'dashboard:view',
    'map:view',
    'records:view',
    'compensation:view',
    'documents:view',
    'grievances:view',
    'notifications:view',
    'settings:view',
    'citizen_portal:view',
  ],
};

export interface StateDto {
  id: number;
  code: string;
  name: string;
  region: string;
}

export interface DistrictDto {
  id: number;
  stateId: number;
  code: string;
  name: string;
}

export interface TehsilDto {
  id: number;
  districtId: number;
  code: string;
  name: string;
}

export interface VillageDto {
  id: number;
  tehsilId: number;
  code: string;
  name: string;
  lgdCode?: string | null;
}

export interface DocumentDto {
  id: number;
  documentCode: string;
  title: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  category: string;
  status: string;
  notes: string;
  parcelId: number | null;
  projectId: number | null;
  uploadedByUserId: number | null;
  createdAt: string;
}

export type AuditCategory =
  | 'status_change'
  | 'document_update'
  | 'compensation'
  | 'verification'
  | 'grievance'
  | 'project_workflow'
  | 'access_control';

export type AuditVisibility = 'public_summary' | 'citizen_own' | 'internal';

export interface AuditLogDto {
  id: number;
  actorUserId: number | null;
  actorUid: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  category: AuditCategory;
  entityType: string;
  entityId: string;
  recordLabel: string;
  projectId: number | null;
  previousValue: Record<string, unknown> | null;
  updatedValue: Record<string, unknown> | null;
  visibility: AuditVisibility;
  summary: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}
