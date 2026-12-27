import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { auditLogs, roles, users } from './schema.ts';
import { ROLE_PERMISSIONS_MAP, type UserRole } from '../shared/types.ts';

const ROLE_LABELS: Record<UserRole, { label: string; description: string }> = {
  admin: {
    label: 'National Administrator',
    description: 'All-India land acquisition oversight, policy governance, and user management.',
  },
  state_admin: {
    label: 'State Administrator',
    description: 'State-level multi-district monitoring, approvals, and escalation oversight.',
  },
  officer: {
    label: 'District Land Acquisition Officer',
    description: 'Verification, statutory notifications, award assessments, and hearings.',
  },
  agency: {
    label: 'Project Implementing Agency',
    description: 'Corridor proposal submissions, GIS monitoring, and handover readiness.',
  },
  citizen: {
    label: 'Citizen / Landowner',
    description: 'Personal land records, acquisition status, compensation, and grievances.',
  },
};

export async function ensureRoleId(roleCode: UserRole): Promise<number> {
  try {
    const meta = ROLE_LABELS[roleCode];
    const [row] = await db
      .insert(roles)
      .values({
        code: roleCode,
        label: meta.label,
        description: meta.description,
        permissions: ROLE_PERMISSIONS_MAP[roleCode],
      })
      .onConflictDoUpdate({
        target: roles.code,
        set: {
          label: meta.label,
          permissions: ROLE_PERMISSIONS_MAP[roleCode],
        },
      })
      .returning({ id: roles.id });
    return row.id;
  } catch (error) {
    console.error('Role upsert failed:', error);
    throw new Error('Database operation failed. Please try again later.', { cause: error });
  }
}

export async function getOrCreateUser(input: {
  uid: string;
  email: string;
  name?: string;
  roleCode?: UserRole;
}) {
  try {
    const existing = await db
      .select({ id: users.id, roleCode: roles.code })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.uid, input.uid))
      .limit(1);

    if (existing.length > 0) {
      const [updated] = await db
        .update(users)
        .set({
          email: input.email,
          ...(input.name ? { name: input.name } : {}),
          lastActiveAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(users.id, existing[0].id))
        .returning();
      return { ...updated, roleCode: existing[0].roleCode as UserRole };
    }

    const defaultRole: UserRole = input.roleCode ?? 'citizen';
    const roleId = await ensureRoleId(defaultRole);
    const [inserted] = await db
      .insert(users)
      .values({
        uid: input.uid,
        email: input.email,
        name: input.name || input.email.split('@')[0] || 'User',
        roleId,
        lastActiveAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: input.email,
          lastActiveAt: new Date(),
          updatedAt: new Date(),
        },
      })
      .returning();

    return { ...inserted, roleCode: defaultRole };
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database operation failed. Please try again later.', { cause: error });
  }
}

export async function writeAuditLog(entry: {
  actorUserId?: number | null;
  actorUid?: string;
  actorName?: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  category?:
    | 'status_change'
    | 'document_update'
    | 'compensation'
    | 'verification'
    | 'grievance'
    | 'project_workflow'
    | 'access_control';
  entityType: string;
  entityId: string;
  recordLabel?: string;
  projectId?: number | null;
  previousValue?: Record<string, unknown> | null;
  updatedValue?: Record<string, unknown> | null;
  visibility?: 'public_summary' | 'citizen_own' | 'internal';
  summary: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      actorUserId: entry.actorUserId ?? null,
      actorUid: entry.actorUid ?? '',
      actorName: entry.actorName ?? '',
      actorEmail: entry.actorEmail,
      actorRole: entry.actorRole,
      action: entry.action,
      category: entry.category ?? 'status_change',
      entityType: entry.entityType,
      entityId: entry.entityId,
      recordLabel: entry.recordLabel ?? '',
      projectId: entry.projectId ?? null,
      previousValue: entry.previousValue ?? null,
      updatedValue: entry.updatedValue ?? null,
      visibility: entry.visibility ?? 'internal',
      summary: entry.summary,
      metadata: entry.metadata ?? {},
    });
  } catch (error) {
    console.error('Failed to write audit log:', error);
  }
}
