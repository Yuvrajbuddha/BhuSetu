import { firebaseAuth } from '../lib/firebase';
import type {
  ApiErrorResponse,
  AuditLogDto,
  DistrictDto,
  DocumentDto,
  ListQueryParams,
  PaginatedResponse,
  StateDto,
  TehsilDto,
  VillageDto,
} from '../shared/types';

export class ApiClientError extends Error {
  status: number;
  code?: string;
  details?: Record<string, string[]>;

  constructor(status: number, message: string, code?: string, details?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const API_BASE = '/api/v1';

function buildQueryString(params?: ListQueryParams): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

async function getBearerHeaders(extra?: HeadersInit): Promise<Headers> {
  const headers = new Headers(extra);
  await firebaseAuth.authStateReady();
  const currentUser = firebaseAuth.currentUser;
  if (currentUser) {
    const idToken = await currentUser.getIdToken();
    headers.set('Authorization', `Bearer ${idToken}`);
  }
  return headers;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
  const headers = await getBearerHeaders(init.headers);
  if (!isFormData && typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = payload as ApiErrorResponse;
    throw new ApiClientError(
      res.status,
      err.error || `Request failed with status ${res.status}`,
      err.code,
      err.details
    );
  }
  return payload as T;
}

export const bhuSetuApi = {
  health: () => request<{ status: string; service: string; timestamp: string }>('/health'),

  geography: {
    listStates: (params?: ListQueryParams) =>
      request<PaginatedResponse<StateDto>>(`/states${buildQueryString(params)}`),
    listDistricts: (params?: ListQueryParams) =>
      request<PaginatedResponse<DistrictDto>>(`/districts${buildQueryString(params)}`),
    listTehsils: (params?: ListQueryParams) =>
      request<PaginatedResponse<TehsilDto>>(`/tehsils${buildQueryString(params)}`),
    listVillages: (params?: ListQueryParams) =>
      request<PaginatedResponse<VillageDto>>(`/villages${buildQueryString(params)}`),
  },

  parcels: {
    list: (params?: ListQueryParams) =>
      request<PaginatedResponse<Record<string, unknown>>>(`/parcels${buildQueryString(params)}`),
    listOwners: (params?: ListQueryParams) =>
      request<PaginatedResponse<Record<string, unknown>>>(
        `/parcels/owners${buildQueryString(params)}`
      ),
    getById: (id: number) => request<{ data: Record<string, unknown> }>(`/parcels/${id}`),
    create: (body: Record<string, unknown>) =>
      request<{ data: Record<string, unknown> }>('/parcels', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    update: (id: number, body: Record<string, unknown>) =>
      request<{ data: Record<string, unknown> }>(`/parcels/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
  },

  projects: {
    list: (params?: ListQueryParams) =>
      request<PaginatedResponse<Record<string, unknown>>>(`/projects${buildQueryString(params)}`),
    getById: (id: number) => request<{ data: Record<string, unknown> }>(`/projects/${id}`),
    create: (body: Record<string, unknown>) =>
      request<{ data: Record<string, unknown> }>('/projects', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    listApplications: (params?: ListQueryParams) =>
      request<PaginatedResponse<Record<string, unknown>>>(
        `/projects/applications${buildQueryString(params)}`
      ),
    listActivities: (projectId: number, params?: ListQueryParams) =>
      request<PaginatedResponse<Record<string, unknown>>>(
        `/projects/${projectId}/activities${buildQueryString(params)}`
      ),
    addActivity: (
      projectId: number,
      body: { stageNumber: number; action: string; summary: string }
    ) =>
      request<{ data: Record<string, unknown> }>(`/projects/${projectId}/activities`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
  },

  compensation: {
    list: (params?: ListQueryParams) =>
      request<PaginatedResponse<Record<string, unknown>>>(
        `/compensation${buildQueryString(params)}`
      ),
    updateStage: (
      id: number,
      body: {
        paymentStage: string;
        disbursedLakhs?: number;
        transactionRef?: string;
        note?: string;
      }
    ) =>
      request<{ data: Record<string, unknown> }>(`/compensation/${id}/stage`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
  },

  documents: {
    list: (params?: ListQueryParams) =>
      request<PaginatedResponse<DocumentDto>>(`/documents${buildQueryString(params)}`),
    upload: (input: {
      file: File;
      title: string;
      category: string;
      notes?: string;
      parcelId?: number;
      projectId?: number;
    }) => {
      const form = new FormData();
      form.append('file', input.file);
      form.append('title', input.title);
      form.append('category', input.category);
      if (input.notes) form.append('notes', input.notes);
      if (input.parcelId) form.append('parcelId', String(input.parcelId));
      if (input.projectId) form.append('projectId', String(input.projectId));
      return request<{ data: DocumentDto }>('/documents/upload', {
        method: 'POST',
        body: form,
      });
    },
    review: (id: number, body: { status: 'Pending Review' | 'Verified' | 'Rejected'; notes?: string }) =>
      request<{ data: Partial<DocumentDto> }>(`/documents/${id}/review`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    downloadUrl: (id: number) => `${API_BASE}/documents/${id}/download`,
  },

  grievances: {
    list: (params?: ListQueryParams) =>
      request<PaginatedResponse<Record<string, unknown>>>(`/grievances${buildQueryString(params)}`),
    create: (body: {
      parcelId?: number;
      districtId?: number;
      category: string;
      subject: string;
      description: string;
      priority?: 'High' | 'Medium' | 'Standard';
    }) =>
      request<{ data: Record<string, unknown> }>('/grievances', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    update: (id: number, body: { status: string; resolutionNote?: string }) =>
      request<{ data: Record<string, unknown> }>(`/grievances/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
  },

  notifications: {
    list: (params?: ListQueryParams) =>
      request<PaginatedResponse<Record<string, unknown>>>(
        `/notifications${buildQueryString(params)}`
      ),
    publish: (body: {
      title: string;
      category: string;
      message: string;
      districtId?: number;
      parcelId?: number;
      targetRoles: string[];
    }) =>
      request<{ data: Record<string, unknown> }>('/notifications', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    markRead: (id: number) =>
      request<{ data: Record<string, unknown> }>(`/notifications/${id}/read`, {
        method: 'PATCH',
      }),
  },

  admin: {
    listRoles: () => request<{ data: Record<string, unknown>[] }>('/users/roles'),
    listUsers: (params?: ListQueryParams) =>
      request<PaginatedResponse<Record<string, unknown>>>(`/users${buildQueryString(params)}`),
    updateUserAccess: (id: number, body: { role?: string; status?: string }) =>
      request<{ data: Record<string, unknown> }>(`/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    listAuditLogs: (params?: ListQueryParams) =>
      request<PaginatedResponse<AuditLogDto>>(`/users/audit-logs${buildQueryString(params)}`),
  },

  audit: {
    list: (
      params?: ListQueryParams & {
        actor?: string;
        entityType?: string;
        dateFrom?: string;
        dateTo?: string;
      }
    ) => request<PaginatedResponse<AuditLogDto>>(`/audit${buildQueryString(params)}`),
    summary: () =>
      request<{
        total: number;
        byCategory: Record<string, number>;
        scope: 'authorized_public' | 'agency_project' | 'full_authorized';
      }>('/audit/summary'),
  },
};
