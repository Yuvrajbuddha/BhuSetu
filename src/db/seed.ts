import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  acquisitionApplications,
  acquisitionProjects,
  compensationRecords,
  districts,
  grievances,
  landOwners,
  landParcels,
  notifications,
  roles,
  states,
  tehsils,
  villages,
  workflowActivities,
} from './schema.ts';
import { ROLE_PERMISSIONS_MAP, type UserRole } from '../shared/types.ts';

async function seed() {
  console.log('Seeding BhuSetu PostgreSQL database...');

  // 1. Roles
  const roleSeeds: Array<{ code: UserRole; label: string; description: string }> = [
    {
      code: 'admin',
      label: 'National Administrator',
      description: 'All-India land acquisition oversight, policy governance, and user management.',
    },
    {
      code: 'state_admin',
      label: 'State Administrator',
      description: 'State-level multi-district monitoring, approvals, and escalation oversight.',
    },
    {
      code: 'officer',
      label: 'District Land Acquisition Officer',
      description: 'Verification, statutory notifications, award assessments, and hearings.',
    },
    {
      code: 'agency',
      label: 'Project Implementing Agency',
      description: 'Corridor proposal submissions, GIS monitoring, and handover readiness.',
    },
    {
      code: 'citizen',
      label: 'Citizen / Landowner',
      description: 'Personal land records, acquisition status, compensation, and grievances.',
    },
  ];

  for (const r of roleSeeds) {
    await db
      .insert(roles)
      .values({ ...r, permissions: ROLE_PERMISSIONS_MAP[r.code] })
      .onConflictDoNothing({ target: roles.code });
  }

  // 2. States
  const [upState] = await db
    .insert(states)
    .values({ code: 'UP', name: 'Uttar Pradesh', region: 'North' })
    .onConflictDoNothing({ target: states.code })
    .returning();
  const stateRow =
    upState ?? (await db.select().from(states).where(eq(states.code, 'UP')).limit(1))[0];

  // 3. Districts
  await db
    .insert(districts)
    .values([
      { stateId: stateRow.id, code: 'UP-LKO', name: 'Lucknow' },
      { stateId: stateRow.id, code: 'UP-GKP', name: 'Gorakhpur' },
    ])
    .onConflictDoNothing({ target: districts.code });

  const [lko] = await db.select().from(districts).where(eq(districts.code, 'UP-LKO')).limit(1);
  const [gkp] = await db.select().from(districts).where(eq(districts.code, 'UP-GKP')).limit(1);

  // 4. Tehsils
  await db
    .insert(tehsils)
    .values([
      { districtId: lko.id, code: 'UP-LKO-MLG', name: 'Mohanlalganj' },
      { districtId: gkp.id, code: 'UP-GKP-SDH', name: 'Sadar' },
    ])
    .onConflictDoNothing({ target: tehsils.code });

  const [mlg] = await db.select().from(tehsils).where(eq(tehsils.code, 'UP-LKO-MLG')).limit(1);
  const [sdh] = await db.select().from(tehsils).where(eq(tehsils.code, 'UP-GKP-SDH')).limit(1);

  // 5. Villages
  await db
    .insert(villages)
    .values([
      { tehsilId: mlg.id, code: 'UP-MLG-ATR', name: 'Atrauli', lgdCode: '142801' },
      { tehsilId: sdh.id, code: 'UP-SDH-BRG', name: 'Bargadwa', lgdCode: '188420' },
    ])
    .onConflictDoNothing({ target: villages.code });

  const [atrauli] = await db.select().from(villages).where(eq(villages.code, 'UP-MLG-ATR')).limit(1);

  // 6. Land Owners
  await db
    .insert(landOwners)
    .values({
      ownerCode: 'OWN-UP-0001',
      fullName: 'Ramesh Chandra Verma',
      guardianName: 'Late Hari Prasad Verma',
      phoneMasked: '+91 98XXX XXX42',
      ekycStatus: 'Demo Verified',
      villageId: atrauli.id,
      bankVerificationStatus: 'Verified',
    })
    .onConflictDoNothing({ target: landOwners.ownerCode });

  const [owner] = await db
    .select()
    .from(landOwners)
    .where(eq(landOwners.ownerCode, 'OWN-UP-0001'))
    .limit(1);

  // 7. Acquisition Project
  await db
    .insert(acquisitionProjects)
    .values({
      projectCode: 'NHAI-UP-2026-01',
      title: 'Lucknow–Gorakhpur Freight & Expressway Link',
      agency: 'UP Corridor Development Authority (Demo)',
      sector: 'Highway Corridor',
      stateId: stateRow.id,
      districtScope: ['Lucknow', 'Gorakhpur'],
      stage: 'Land Valuation',
      currentStageNumber: 7,
      totalParcelsTarget: 120,
      areaRequiredHa: '184.500',
      areaAcquiredHa: '112.400',
      budgetAllocatedCr: '640.00',
      budgetDisbursedCr: '286.50',
      targetCompletion: '2027-03-31',
      status: 'Active',
      summary: 'Sample multi-district corridor record for demonstrating BhuSetu PostgreSQL persistence.',
    })
    .onConflictDoNothing({ target: acquisitionProjects.projectCode });

  const [proj] = await db
    .select()
    .from(acquisitionProjects)
    .where(eq(acquisitionProjects.projectCode, 'NHAI-UP-2026-01'))
    .limit(1);

  // 8. Land Parcel
  await db
    .insert(landParcels)
    .values({
      parcelCode: 'UP-LKO-0101',
      projectId: proj.id,
      stateId: stateRow.id,
      districtId: lko.id,
      tehsilId: mlg.id,
      villageId: atrauli.id,
      primaryOwnerId: owner.id,
      surveyNo: 'SRV-241',
      khasraNo: '241/2',
      khataNo: '00148',
      coOwners: ['Sunita Devi'],
      areaHectares: '1.2400',
      classification: 'Agricultural',
      acquisitionStatus: 'Under Assessment',
      verificationStatus: 'Verified',
      compensationStatus: 'Approved',
      assessedAmountLakhs: '84.60',
      disbursedAmountLakhs: '42.30',
      circleRatePerHaLakhs: '32.00',
      workflowStep: 7,
      centerLat: '26.682100',
      centerLng: '80.985400',
      remarks: 'Demo seed parcel aligned with Lucknow–Gorakhpur pilot.',
    })
    .onConflictDoNothing({ target: landParcels.parcelCode });

  const [parcel] = await db
    .select()
    .from(landParcels)
    .where(eq(landParcels.parcelCode, 'UP-LKO-0101'))
    .limit(1);

  // 9. Acquisition Application
  await db
    .insert(acquisitionApplications)
    .values({
      applicationNo: 'APP-UP-2026-0001',
      projectId: proj.id,
      parcelId: parcel.id,
      currentStep: 7,
      status: 'Under Review',
      purpose: 'Four-lane expressway right-of-way expansion',
      consentSigned: true,
      notes: 'Initial verification complete; valuation draft pending final order.',
    })
    .onConflictDoNothing({ target: acquisitionApplications.applicationNo });

  // 10. Compensation Record
  await db
    .insert(compensationRecords)
    .values({
      recordCode: 'CMP-UP-2026-0001',
      parcelId: parcel.id,
      ownerId: owner.id,
      baseValueLakhs: '39.68',
      solatiumLakhs: '39.68',
      structureBonusLakhs: '5.24',
      totalAssessedLakhs: '84.60',
      approvedLakhs: '84.60',
      disbursedLakhs: '42.30',
      paymentStage: 'Payment Processing',
      transactionRef: 'DEMO-TXN-20260001',
      awardDate: '2026-08-14',
      valuationBasis: 'Illustrative demo formula: Circle rate x 1.25 + Solatium',
    })
    .onConflictDoNothing({ target: compensationRecords.recordCode });

  // 11. Grievance
  await db
    .insert(grievances)
    .values({
      ticketNo: 'GRV-2026-1001',
      parcelId: parcel.id,
      claimantName: 'Ramesh Chandra Verma',
      districtId: lko.id,
      category: 'Valuation Dispute',
      subject: 'Request review of tubewell structure valuation',
      description: 'Demo grievance asking district office to reassess irrigation structure bonus.',
      priority: 'Medium',
      status: 'In Review',
      timeline: [
        { date: '2026-09-02', actor: 'Ramesh Chandra Verma', text: 'Grievance submitted online (demo).' },
      ],
    })
    .onConflictDoNothing({ target: grievances.ticketNo });

  // 12. Notification
  const existingNotifs = await db.select({ id: notifications.id }).from(notifications).limit(1);
  if (existingNotifs.length === 0) {
    await db.insert(notifications).values({
      title: 'Section 19 Hearing Schedule Published (Demo)',
      category: 'Statutory Notice',
      message: 'Public hearing schedule for Village Atrauli parcels has been updated.',
      districtId: lko.id,
      parcelId: parcel.id,
      targetRoles: ['admin', 'state_admin', 'officer', 'citizen'],
    });
  }

  // 13. Workflow Activity
  const existingActs = await db.select({ id: workflowActivities.id }).from(workflowActivities).limit(1);
  if (existingActs.length === 0) {
    await db.insert(workflowActivities).values({
      projectId: proj.id,
      stageNumber: 7,
      action: 'stage_updated',
      summary: 'Seeded initial Land Valuation milestone for Lucknow–Gorakhpur corridor.',
      actorName: 'System Seed',
      actorRole: 'admin',
    });
  }

  console.log('BhuSetu seed completed successfully.');
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
