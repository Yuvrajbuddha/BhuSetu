import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// 1. Roles
export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(), // 'admin' | 'state_admin' | 'officer' | 'agency' | 'citizen'
  label: text('label').notNull(),
  description: text('description').notNull().default(''),
  permissions: jsonb('permissions').$type<string[]>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 2. Users (linked to Firebase Auth UID via atomic upsert)
export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(), // Firebase Auth UID
    email: text('email').notNull(),
    name: text('name').notNull().default(''),
    roleId: integer('role_id')
      .references(() => roles.id, { onDelete: 'restrict' })
      .notNull(),
    designation: text('designation').notNull().default(''),
    department: text('department').notNull().default(''),
    jurisdiction: text('jurisdiction').notNull().default(''),
    phone: text('phone').notNull().default(''),
    status: text('status').notNull().default('Active'), // 'Active' | 'Invited' | 'Suspended'
    lastActiveAt: timestamp('last_active_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('users_email_idx').on(table.email),
    index('users_role_id_idx').on(table.roleId),
  ]
);

// 3. States
export const states = pgTable('states', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  region: text('region').notNull().default('North'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 4. Districts
export const districts = pgTable(
  'districts',
  {
    id: serial('id').primaryKey(),
    stateId: integer('state_id')
      .references(() => states.id, { onDelete: 'restrict' })
      .notNull(),
    code: text('code').notNull().unique(),
    name: text('name').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('districts_state_id_idx').on(table.stateId)]
);

// 5. Tehsils
export const tehsils = pgTable(
  'tehsils',
  {
    id: serial('id').primaryKey(),
    districtId: integer('district_id')
      .references(() => districts.id, { onDelete: 'restrict' })
      .notNull(),
    code: text('code').notNull().unique(),
    name: text('name').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('tehsils_district_id_idx').on(table.districtId)]
);

// 6. Villages
export const villages = pgTable(
  'villages',
  {
    id: serial('id').primaryKey(),
    tehsilId: integer('tehsil_id')
      .references(() => tehsils.id, { onDelete: 'restrict' })
      .notNull(),
    code: text('code').notNull().unique(),
    name: text('name').notNull(),
    lgdCode: text('lgd_code'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('villages_tehsil_id_idx').on(table.tehsilId)]
);

// 7. LandOwners
export const landOwners = pgTable(
  'land_owners',
  {
    id: serial('id').primaryKey(),
    ownerCode: text('owner_code').notNull().unique(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    fullName: text('full_name').notNull(),
    guardianName: text('guardian_name').notNull().default(''),
    phoneMasked: text('phone_masked').notNull().default(''),
    ekycStatus: text('ekyc_status').notNull().default('Pending'), // 'Demo Verified' | 'Pending' | 'Mismatch'
    villageId: integer('village_id').references(() => villages.id, { onDelete: 'set null' }),
    bankVerificationStatus: text('bank_verification_status').notNull().default('Pending'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('land_owners_user_id_idx').on(table.userId),
    index('land_owners_village_id_idx').on(table.villageId),
  ]
);

// 8. AcquisitionProjects
export const acquisitionProjects = pgTable(
  'acquisition_projects',
  {
    id: serial('id').primaryKey(),
    projectCode: text('project_code').notNull().unique(),
    title: text('title').notNull(),
    agency: text('agency').notNull(),
    sector: text('sector').notNull(), // 'Highway Corridor' | 'Industrial Park' | etc.
    stateId: integer('state_id')
      .references(() => states.id, { onDelete: 'restrict' })
      .notNull(),
    districtScope: jsonb('district_scope').$type<string[]>().notNull().default([]),
    stage: text('stage').notNull().default('Project Proposal'),
    currentStageNumber: integer('current_stage_number').notNull().default(1),
    totalParcelsTarget: integer('total_parcels_target').notNull().default(0),
    areaRequiredHa: numeric('area_required_ha', { precision: 12, scale: 3 }).notNull().default('0'),
    areaAcquiredHa: numeric('area_acquired_ha', { precision: 12, scale: 3 }).notNull().default('0'),
    budgetAllocatedCr: numeric('budget_allocated_cr', { precision: 12, scale: 2 }).notNull().default('0'),
    budgetDisbursedCr: numeric('budget_disbursed_cr', { precision: 12, scale: 2 }).notNull().default('0'),
    targetCompletion: text('target_completion').notNull().default(''),
    status: text('status').notNull().default('Planning'), // 'Active' | 'Assessment' | 'Handover' | 'Planning'
    summary: text('summary').notNull().default(''),
    createdByUserId: integer('created_by_user_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('projects_state_id_idx').on(table.stateId),
    index('projects_status_idx').on(table.status),
  ]
);

// 9. LandParcels
export const landParcels = pgTable(
  'land_parcels',
  {
    id: serial('id').primaryKey(),
    parcelCode: text('parcel_code').notNull().unique(),
    projectId: integer('project_id').references(() => acquisitionProjects.id, { onDelete: 'set null' }),
    stateId: integer('state_id')
      .references(() => states.id, { onDelete: 'restrict' })
      .notNull(),
    districtId: integer('district_id')
      .references(() => districts.id, { onDelete: 'restrict' })
      .notNull(),
    tehsilId: integer('tehsil_id')
      .references(() => tehsils.id, { onDelete: 'restrict' })
      .notNull(),
    villageId: integer('village_id')
      .references(() => villages.id, { onDelete: 'restrict' })
      .notNull(),
    primaryOwnerId: integer('primary_owner_id').references(() => landOwners.id, {
      onDelete: 'set null',
    }),
    surveyNo: text('survey_no').notNull().default(''),
    khasraNo: text('khasra_no').notNull(),
    khataNo: text('khata_no').notNull(),
    coOwners: jsonb('co_owners').$type<string[]>().notNull().default([]),
    areaHectares: numeric('area_hectares', { precision: 10, scale: 4 }).notNull(),
    classification: text('classification').notNull().default('Agricultural'),
    acquisitionStatus: text('acquisition_status').notNull().default('Identified'),
    verificationStatus: text('verification_status').notNull().default('Pending'),
    compensationStatus: text('compensation_status').notNull().default('Not Assessed'),
    assessedAmountLakhs: numeric('assessed_amount_lakhs', { precision: 12, scale: 2 })
      .notNull()
      .default('0'),
    disbursedAmountLakhs: numeric('disbursed_amount_lakhs', { precision: 12, scale: 2 })
      .notNull()
      .default('0'),
    circleRatePerHaLakhs: numeric('circle_rate_per_ha_lakhs', { precision: 12, scale: 2 })
      .notNull()
      .default('0'),
    workflowStep: integer('workflow_step').notNull().default(1),
    geometryGeoJson: jsonb('geometry_geo_json').$type<Record<string, unknown> | null>().default(null),
    centerLat: numeric('center_lat', { precision: 10, scale: 6 }),
    centerLng: numeric('center_lng', { precision: 10, scale: 6 }),
    remarks: text('remarks').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('parcels_project_id_idx').on(table.projectId),
    index('parcels_district_id_idx').on(table.districtId),
    index('parcels_village_id_idx').on(table.villageId),
    index('parcels_status_idx').on(table.acquisitionStatus),
    index('parcels_khasra_idx').on(table.khasraNo),
  ]
);

// 10. AcquisitionApplications
export const acquisitionApplications = pgTable(
  'acquisition_applications',
  {
    id: serial('id').primaryKey(),
    applicationNo: text('application_no').notNull().unique(),
    projectId: integer('project_id')
      .references(() => acquisitionProjects.id, { onDelete: 'cascade' })
      .notNull(),
    parcelId: integer('parcel_id').references(() => landParcels.id, { onDelete: 'set null' }),
    applicantUserId: integer('applicant_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    assignedOfficerId: integer('assigned_officer_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    currentStep: integer('current_step').notNull().default(1),
    status: text('status').notNull().default('Submitted'), // 'Submitted' | 'Under Review' | 'Approved' | 'Returned' | 'Closed'
    purpose: text('purpose').notNull().default(''),
    consentSigned: boolean('consent_signed').notNull().default(false),
    notes: text('notes').notNull().default(''),
    submittedAt: timestamp('submitted_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('applications_project_id_idx').on(table.projectId),
    index('applications_parcel_id_idx').on(table.parcelId),
    index('applications_status_idx').on(table.status),
  ]
);

// 11. Notifications
export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    title: text('title').notNull(),
    category: text('category').notNull(), // 'Statutory Notice' | 'Compensation' | etc.
    message: text('message').notNull(),
    districtId: integer('district_id').references(() => districts.id, { onDelete: 'set null' }),
    parcelId: integer('parcel_id').references(() => landParcels.id, { onDelete: 'set null' }),
    targetRoles: jsonb('target_roles').$type<string[]>().notNull().default([]),
    isRead: boolean('is_read').notNull().default(false),
    createdByUserId: integer('created_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    publishedAt: timestamp('published_at').defaultNow().notNull(),
  },
  (table) => [
    index('notifications_district_id_idx').on(table.districtId),
    index('notifications_parcel_id_idx').on(table.parcelId),
  ]
);

// 12. CompensationRecords
export const compensationRecords = pgTable(
  'compensation_records',
  {
    id: serial('id').primaryKey(),
    recordCode: text('record_code').notNull().unique(),
    parcelId: integer('parcel_id')
      .references(() => landParcels.id, { onDelete: 'restrict' })
      .notNull(),
    ownerId: integer('owner_id').references(() => landOwners.id, { onDelete: 'set null' }),
    baseValueLakhs: numeric('base_value_lakhs', { precision: 12, scale: 2 }).notNull().default('0'),
    solatiumLakhs: numeric('solatium_lakhs', { precision: 12, scale: 2 }).notNull().default('0'),
    structureBonusLakhs: numeric('structure_bonus_lakhs', { precision: 12, scale: 2 })
      .notNull()
      .default('0'),
    totalAssessedLakhs: numeric('total_assessed_lakhs', { precision: 12, scale: 2 })
      .notNull()
      .default('0'),
    approvedLakhs: numeric('approved_lakhs', { precision: 12, scale: 2 }).notNull().default('0'),
    disbursedLakhs: numeric('disbursed_lakhs', { precision: 12, scale: 2 }).notNull().default('0'),
    paymentStage: text('payment_stage').notNull().default('Assessment Pending'),
    transactionRef: text('transaction_ref').notNull().default(''),
    awardDate: text('award_date').notNull().default(''),
    paymentDate: text('payment_date'),
    valuationBasis: text('valuation_basis').notNull().default(''),
    approvedByUserId: integer('approved_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    transactionsLog: jsonb('transactions_log')
      .$type<Array<{ date: string; amountLakhs: number; referenceNo: string; status: string; note: string; recordedBy: string }>>()
      .notNull()
      .default([]),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('comp_parcel_id_idx').on(table.parcelId),
    index('comp_owner_id_idx').on(table.ownerId),
    index('comp_stage_idx').on(table.paymentStage),
  ]
);

// 13. Documents
export const documents = pgTable(
  'documents',
  {
    id: serial('id').primaryKey(),
    documentCode: text('document_code').notNull().unique(),
    title: text('title').notNull(),
    fileName: text('file_name').notNull(),
    storageKey: text('storage_key').notNull(), // UUID filename on disk (outside dist/)
    mimeType: text('mime_type').notNull(),
    fileSizeBytes: integer('file_size_bytes').notNull().default(0),
    category: text('category').notNull(),
    parcelId: integer('parcel_id').references(() => landParcels.id, { onDelete: 'set null' }),
    projectId: integer('project_id').references(() => acquisitionProjects.id, {
      onDelete: 'set null',
    }),
    uploadedByUserId: integer('uploaded_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    status: text('status').notNull().default('Pending Review'), // 'Pending Review' | 'Verified' | 'Rejected'
    notes: text('notes').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('docs_parcel_id_idx').on(table.parcelId),
    index('docs_project_id_idx').on(table.projectId),
    index('docs_status_idx').on(table.status),
  ]
);

// 14. Grievances
export const grievances = pgTable(
  'grievances',
  {
    id: serial('id').primaryKey(),
    ticketNo: text('ticket_no').notNull().unique(),
    parcelId: integer('parcel_id').references(() => landParcels.id, { onDelete: 'set null' }),
    claimantUserId: integer('claimant_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    claimantName: text('claimant_name').notNull(),
    districtId: integer('district_id').references(() => districts.id, { onDelete: 'set null' }),
    category: text('category').notNull(),
    subject: text('subject').notNull(),
    description: text('description').notNull(),
    priority: text('priority').notNull().default('Standard'), // 'High' | 'Medium' | 'Standard'
    status: text('status').notNull().default('Open'), // 'Open' | 'In Review' | 'Hearing Scheduled' | 'Resolved'
    assignedOfficerId: integer('assigned_officer_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    resolutionNote: text('resolution_note').notNull().default(''),
    timeline: jsonb('timeline')
      .$type<Array<{ date: string; actor: string; text: string }>>()
      .notNull()
      .default([]),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('grievances_parcel_id_idx').on(table.parcelId),
    index('grievances_status_idx').on(table.status),
    index('grievances_district_id_idx').on(table.districtId),
  ]
);

// 15. WorkflowActivities
export const workflowActivities = pgTable(
  'workflow_activities',
  {
    id: serial('id').primaryKey(),
    projectId: integer('project_id')
      .references(() => acquisitionProjects.id, { onDelete: 'cascade' })
      .notNull(),
    stageNumber: integer('stage_number').notNull(),
    action: text('action').notNull(),
    summary: text('summary').notNull(),
    actorUserId: integer('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    actorName: text('actor_name').notNull().default(''),
    actorRole: text('actor_role').notNull().default(''),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('workflow_activities_project_id_idx').on(table.projectId)]
);

// 16. AuditLogs (Append-only immutable server-generated audit trail)
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    actorUserId: integer('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    actorUid: text('actor_uid').notNull().default(''),
    actorName: text('actor_name').notNull().default(''),
    actorEmail: text('actor_email').notNull().default(''),
    actorRole: text('actor_role').notNull().default(''),
    action: text('action').notNull(), // e.g., 'parcel.status_updated', 'document.verified'
    category: text('category').notNull().default('status_change'), // 'status_change' | 'document_update' | 'compensation' | 'verification' | 'grievance' | 'project_workflow' | 'access_control'
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull(),
    recordLabel: text('record_label').notNull().default(''),
    projectId: integer('project_id').references(() => acquisitionProjects.id, {
      onDelete: 'set null',
    }),
    previousValue: jsonb('previous_value').$type<Record<string, unknown> | null>().default(null),
    updatedValue: jsonb('updated_value').$type<Record<string, unknown> | null>().default(null),
    visibility: text('visibility').notNull().default('internal'), // 'public_summary' | 'citizen_own' | 'internal'
    summary: text('summary').notNull().default(''),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('audit_logs_entity_idx').on(table.entityType, table.entityId),
    index('audit_logs_actor_idx').on(table.actorUserId),
    index('audit_logs_project_idx').on(table.projectId),
    index('audit_logs_category_idx').on(table.category),
    index('audit_logs_visibility_idx').on(table.visibility),
  ]
);

// --- Drizzle Relations ---

export const rolesRelations = relations(roles, ({ many }) => ({
  users: many(users),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  role: one(roles, { fields: [users.roleId], references: [roles.id] }),
  ownedProfiles: many(landOwners),
  createdProjects: many(acquisitionProjects),
  uploadedDocuments: many(documents),
  filedGrievances: many(grievances, { relationName: 'claimant' }),
  assignedGrievances: many(grievances, { relationName: 'assignedOfficer' }),
  workflowActivities: many(workflowActivities),
  auditLogs: many(auditLogs),
}));

export const statesRelations = relations(states, ({ many }) => ({
  districts: many(districts),
  projects: many(acquisitionProjects),
  parcels: many(landParcels),
}));

export const districtsRelations = relations(districts, ({ one, many }) => ({
  state: one(states, { fields: [districts.stateId], references: [states.id] }),
  tehsils: many(tehsils),
  parcels: many(landParcels),
  notifications: many(notifications),
  grievances: many(grievances),
}));

export const tehsilsRelations = relations(tehsils, ({ one, many }) => ({
  district: one(districts, { fields: [tehsils.districtId], references: [districts.id] }),
  villages: many(villages),
  parcels: many(landParcels),
}));

export const villagesRelations = relations(villages, ({ one, many }) => ({
  tehsil: one(tehsils, { fields: [villages.tehsilId], references: [tehsils.id] }),
  parcels: many(landParcels),
  owners: many(landOwners),
}));

export const landOwnersRelations = relations(landOwners, ({ one, many }) => ({
  user: one(users, { fields: [landOwners.userId], references: [users.id] }),
  village: one(villages, { fields: [landOwners.villageId], references: [villages.id] }),
  parcels: many(landParcels),
  compensations: many(compensationRecords),
}));

export const acquisitionProjectsRelations = relations(acquisitionProjects, ({ one, many }) => ({
  state: one(states, { fields: [acquisitionProjects.stateId], references: [states.id] }),
  createdBy: one(users, { fields: [acquisitionProjects.createdByUserId], references: [users.id] }),
  parcels: many(landParcels),
  applications: many(acquisitionApplications),
  documents: many(documents),
  activities: many(workflowActivities),
}));

export const landParcelsRelations = relations(landParcels, ({ one, many }) => ({
  project: one(acquisitionProjects, {
    fields: [landParcels.projectId],
    references: [acquisitionProjects.id],
  }),
  state: one(states, { fields: [landParcels.stateId], references: [states.id] }),
  district: one(districts, { fields: [landParcels.districtId], references: [districts.id] }),
  tehsil: one(tehsils, { fields: [landParcels.tehsilId], references: [tehsils.id] }),
  village: one(villages, { fields: [landParcels.villageId], references: [villages.id] }),
  primaryOwner: one(landOwners, {
    fields: [landParcels.primaryOwnerId],
    references: [landOwners.id],
  }),
  applications: many(acquisitionApplications),
  compensations: many(compensationRecords),
  documents: many(documents),
  grievances: many(grievances),
  notifications: many(notifications),
}));

export const acquisitionApplicationsRelations = relations(acquisitionApplications, ({ one }) => ({
  project: one(acquisitionProjects, {
    fields: [acquisitionApplications.projectId],
    references: [acquisitionProjects.id],
  }),
  parcel: one(landParcels, {
    fields: [acquisitionApplications.parcelId],
    references: [landParcels.id],
  }),
  applicant: one(users, {
    fields: [acquisitionApplications.applicantUserId],
    references: [users.id],
  }),
  assignedOfficer: one(users, {
    fields: [acquisitionApplications.assignedOfficerId],
    references: [users.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  district: one(districts, { fields: [notifications.districtId], references: [districts.id] }),
  parcel: one(landParcels, { fields: [notifications.parcelId], references: [landParcels.id] }),
  createdBy: one(users, { fields: [notifications.createdByUserId], references: [users.id] }),
}));

export const compensationRecordsRelations = relations(compensationRecords, ({ one }) => ({
  parcel: one(landParcels, { fields: [compensationRecords.parcelId], references: [landParcels.id] }),
  owner: one(landOwners, { fields: [compensationRecords.ownerId], references: [landOwners.id] }),
  approvedBy: one(users, {
    fields: [compensationRecords.approvedByUserId],
    references: [users.id],
  }),
}));

export const documentsRelations = relations(documents, ({ one }) => ({
  parcel: one(landParcels, { fields: [documents.parcelId], references: [landParcels.id] }),
  project: one(acquisitionProjects, {
    fields: [documents.projectId],
    references: [acquisitionProjects.id],
  }),
  uploadedBy: one(users, { fields: [documents.uploadedByUserId], references: [users.id] }),
}));

export const grievancesRelations = relations(grievances, ({ one }) => ({
  parcel: one(landParcels, { fields: [grievances.parcelId], references: [landParcels.id] }),
  district: one(districts, { fields: [grievances.districtId], references: [districts.id] }),
  claimant: one(users, {
    fields: [grievances.claimantUserId],
    references: [users.id],
    relationName: 'claimant',
  }),
  assignedOfficer: one(users, {
    fields: [grievances.assignedOfficerId],
    references: [users.id],
    relationName: 'assignedOfficer',
  }),
}));

export const workflowActivitiesRelations = relations(workflowActivities, ({ one }) => ({
  project: one(acquisitionProjects, {
    fields: [workflowActivities.projectId],
    references: [acquisitionProjects.id],
  }),
  actor: one(users, { fields: [workflowActivities.actorUserId], references: [users.id] }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  actor: one(users, { fields: [auditLogs.actorUserId], references: [users.id] }),
}));
