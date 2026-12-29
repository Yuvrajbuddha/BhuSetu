import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { asyncHandler, HttpError } from '../../middleware/errors.ts';
import {
  GEMINI_MODEL,
  extractGeminiErrorInfo,
  isGeminiConfigured,
  runStructuredInteraction,
} from '../lib/gemini.ts';

const router = Router();

const ALLOWED_OCR_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
  'text/plain',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_OCR_MIMES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new HttpError(400, 'Unsupported file type. Upload PNG, JPG, WEBP, PDF, or TXT.', 'INVALID_FILE_TYPE'));
    }
  },
});

const PREVIEW_DISCLAIMER =
  'AI service is not configured in this environment. Showing a structured preview derived from your workspace records — suggestions only; authorized human review is required.';

const LIVE_DISCLAIMER =
  'AI-generated suggestions only. Authorized human officer review is required before approving ownership, legal entitlement, compensation, or statutory actions.';

// Helper to verify non-empty safe caller metadata (without blocking active workspace demo mode)
const contextArrayLimit = 60;

// -----------------------------------------------------------------------------
// GET /api/v1/intelligence/status
// -----------------------------------------------------------------------------
router.get(
  '/status',
  asyncHandler(async (_req, res) => {
    const configured = isGeminiConfigured();
    res.json({
      configured,
      model: GEMINI_MODEL,
      mode: configured ? 'live' : 'preview',
      notice: configured ? LIVE_DISCLAIMER : PREVIEW_DISCLAIMER,
    });
  })
);

// -----------------------------------------------------------------------------
// 1. POST /api/v1/intelligence/analyze-document (OCR & Field Extraction)
// -----------------------------------------------------------------------------
const documentAnalyzeSchema = z.object({
  documentName: z.string().trim().min(1).max(200),
  documentCategory: z.string().trim().min(1).max(100),
  rawText: z.string().max(40000).optional().default(''),
  referenceParcel: z
    .object({
      parcelCode: z.string().max(80).optional(),
      khasraNumber: z.string().max(80).optional(),
      ownerName: z.string().max(160).optional(),
      village: z.string().max(120).optional(),
      district: z.string().max(120).optional(),
      areaHectares: z.number().optional(),
    })
    .optional(),
});

interface DocumentAnalysisOutput {
  extractedText: string;
  fields: Array<{
    key: string;
    value: string;
    confidence: 'high' | 'medium' | 'low';
    status: 'matched' | 'missing' | 'needs_review';
  }>;
  missingFields: string[];
  discrepancies: Array<{
    field: string;
    severity: 'high' | 'medium' | 'low';
    finding: string;
    suggestedCheck: string;
  }>;
  summary: string;
  reviewChecklist: string[];
}

function parseJsonSafe<T>(val: unknown, fallback: T): T {
  if (typeof val !== 'string') return fallback;
  try {
    return JSON.parse(val) as T;
  } catch {
    return fallback;
  }
}

router.post(
  '/analyze-document',
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const rawRef = parseJsonSafe<Record<string, unknown> | undefined>(
      req.body?.referenceParcel,
      undefined
    );

    const parsed = documentAnalyzeSchema.parse({
      documentName: req.body?.documentName || req.file?.originalname || 'Uploaded Document',
      documentCategory: req.body?.documentCategory || 'Khatauni Extract',
      rawText: typeof req.body?.rawText === 'string' ? req.body.rawText : '',
      referenceParcel: rawRef,
    });

    const uploadedFile = req.file;
    let inlineText = parsed.rawText.trim();
    if (uploadedFile && uploadedFile.mimetype === 'text/plain') {
      inlineText = `${inlineText}\n${uploadedFile.buffer.toString('utf8')}`.trim();
    }

    if (!uploadedFile && inlineText.length < 10) {
      throw new HttpError(
        400,
        'Upload a land document file (PNG, JPG, PDF, or TXT) or paste document text to analyze.',
        'MISSING_DOCUMENT_CONTENT'
      );
    }

    if (!isGeminiConfigured()) {
      const ref = parsed.referenceParcel;
      const previewText =
        inlineText ||
        `[Preview OCR Transcript — ${parsed.documentName}]\nCategory: ${parsed.documentCategory}\nKhasra No.: ${ref?.khasraNumber ?? 'Not detected'}\nVillage / District: ${ref?.village ?? '—'}, ${ref?.district ?? '—'}\nRecorded Owner: ${ref?.ownerName ?? 'Pending verification'}\nArea: ${ref?.areaHectares ? `${ref.areaHectares} ha` : 'Missing'}\nNote: Configure GEMINI_API_KEY on the server to run real multimodal OCR extraction on uploaded scans and PDFs.`;

      const missing: string[] = [];
      if (!ref?.khasraNumber && !/khasra|survey/i.test(previewText)) missing.push('Khasra / Survey Number');
      if (!/aadhaar|kyc|id/i.test(previewText)) missing.push('Owner Identity Reference');
      if (!/stamp|sign|seal|patwari|tehsildar/i.test(previewText)) missing.push('Issuing Officer Signature / Seal');
      if (!/mutation|khata/i.test(previewText)) missing.push('Khata / Mutation Entry Number');

      const preview: DocumentAnalysisOutput = {
        extractedText: previewText,
        fields: [
          {
            key: 'Document Title',
            value: parsed.documentName,
            confidence: 'high',
            status: 'matched',
          },
          {
            key: 'Document Type',
            value: parsed.documentCategory,
            confidence: 'high',
            status: 'matched',
          },
          {
            key: 'Owner Name',
            value: ref?.ownerName || 'Not detected in text',
            confidence: ref?.ownerName ? 'medium' : 'low',
            status: ref?.ownerName ? 'needs_review' : 'missing',
          },
          {
            key: 'Khasra / Plot Number',
            value: ref?.khasraNumber || 'Not detected',
            confidence: ref?.khasraNumber ? 'medium' : 'low',
            status: ref?.khasraNumber ? 'needs_review' : 'missing',
          },
          {
            key: 'Village & District',
            value: ref?.village && ref?.district ? `${ref.village}, ${ref.district}` : 'Not confirmed',
            confidence: ref?.village ? 'medium' : 'low',
            status: ref?.village ? 'needs_review' : 'missing',
          },
          {
            key: 'Recorded Area',
            value: ref?.areaHectares ? `${ref.areaHectares} ha` : 'Not detected',
            confidence: ref?.areaHectares ? 'medium' : 'low',
            status: ref?.areaHectares ? 'needs_review' : 'missing',
          },
          {
            key: 'Officer Seal / Signature',
            value: 'Pending manual check',
            confidence: 'low',
            status: 'missing',
          },
        ],
        missingFields: missing.length > 0 ? missing : ['Issuing Officer Signature / Seal'],
        discrepancies: ref?.parcelCode
          ? [
              {
                field: 'Area & Boundary Cross-Check',
                severity: 'medium',
                finding: `Document area must be reconciled against GIS parcel ${ref.parcelCode} (${ref.areaHectares ?? '—'} ha) before Stage verification.`,
                suggestedCheck: 'Compare uploaded Khatauni/map area against cadastral polygon measurement.',
              },
            ]
          : [
              {
                field: 'Parcel Linkage',
                severity: 'medium',
                finding: 'No reference land parcel selected for automated cross-field comparison.',
                suggestedCheck: 'Link a parcel record and re-run extraction to flag mismatches.',
              },
            ],
        summary: `Preview review generated for "${parsed.documentName}" (${parsed.documentCategory}). ${missing.length || 1} key evidentiary field(s) should be verified manually by an authorized officer.`,
        reviewChecklist: [
          'Verify owner name spelling against government identity record (Aadhaar / PAN / Voter ID).',
          'Cross-check Khasra number and recorded area with the Tehsil Bhulekh register.',
          'Confirm wet signature, official stamp, and issue date before changing verification status.',
        ],
      };

      res.json({
        ...preview,
        mode: 'preview',
        disclaimer: PREVIEW_DISCLAIMER,
        sourceRefs: [parsed.documentName, ...(ref?.parcelCode ? [ref.parcelCode] : [])],
      });
      return;
    }

    try {
      const promptText = [
        `Perform OCR (if an image/PDF is attached) and structured evidentiary review on this Indian land acquisition document.`,
        `Document name: ${parsed.documentName}`,
        `Document category: ${parsed.documentCategory}`,
        parsed.referenceParcel
          ? `Reference BhuSetu parcel record for cross-checking: ${JSON.stringify(parsed.referenceParcel)}`
          : 'No reference parcel provided for cross-checking.',
        inlineText ? `Submitted text content:\n${inlineText.slice(0, 20000)}` : '',
        'Extract visible text cleanly, identify key fields (owner name, father/spouse name, khasra/survey number, khata number, village, tehsil, district, area, valuation/amount, issue date, issuing authority, signature/seal presence), flag missing mandatory fields, and highlight any discrepancies against the reference parcel.',
      ]
        .filter(Boolean)
        .join('\n\n');

      const inputBlocks: Array<
        | { type: 'text'; text: string }
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'document'; mime_type: string; data: string }
      > = [];

      if (uploadedFile && uploadedFile.mimetype !== 'text/plain') {
        const base64Data = uploadedFile.buffer.toString('base64');
        if (uploadedFile.mimetype === 'application/pdf') {
          inputBlocks.push({
            type: 'document',
            mime_type: 'application/pdf',
            data: base64Data,
          });
        } else {
          inputBlocks.push({
            type: 'image',
            mime_type: uploadedFile.mimetype,
            data: base64Data,
          });
        }
      }
      inputBlocks.push({ type: 'text', text: promptText });

      const result = await runStructuredInteraction<DocumentAnalysisOutput>({
        input: inputBlocks,
        systemInstruction:
          'You specialize in OCR and document review for Indian land records (Khatauni, Khasra, Section 11/19 notices, consent forms, award orders, bank mandates). Never certify authenticity or approve ownership; only surface extracted fields, missing information, and suggested officer checks.',
        schema: {
          type: 'object',
          properties: {
            extractedText: { type: 'string' },
            fields: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  key: { type: 'string' },
                  value: { type: 'string' },
                  confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
                  status: { type: 'string', enum: ['matched', 'missing', 'needs_review'] },
                },
                required: ['key', 'value', 'confidence', 'status'],
              },
            },
            missingFields: { type: 'array', items: { type: 'string' } },
            discrepancies: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string' },
                  severity: { type: 'string', enum: ['high', 'medium', 'low'] },
                  finding: { type: 'string' },
                  suggestedCheck: { type: 'string' },
                },
                required: ['field', 'severity', 'finding', 'suggestedCheck'],
              },
            },
            summary: { type: 'string' },
            reviewChecklist: { type: 'array', items: { type: 'string' } },
          },
          required: ['extractedText', 'fields', 'missingFields', 'discrepancies', 'summary', 'reviewChecklist'],
        },
      });

      res.json({
        ...result,
        mode: 'live',
        disclaimer: LIVE_DISCLAIMER,
        sourceRefs: [parsed.documentName, ...(parsed.referenceParcel?.parcelCode ? [parsed.referenceParcel.parcelCode] : [])],
      });
    } catch (err) {
      const info = extractGeminiErrorInfo(err);
      res.status(info.status).json({ error: info.message, code: info.code });
    }
  })
);

// -----------------------------------------------------------------------------
// 2. POST /api/v1/intelligence/risk-analysis
// -----------------------------------------------------------------------------
const riskRequestSchema = z.object({
  projects: z
    .array(
      z.object({
        id: z.string().max(80),
        code: z.string().max(60),
        title: z.string().max(220),
        district: z.string().max(120),
        status: z.string().max(80),
        stage: z.string().max(120),
        progressPct: z.number(),
        delayedStages: z.number(),
        pendingApprovals: z.number(),
        pendingVerifications: z.number(),
        openGrievances: z.number(),
        disputedParcels: z.number(),
        pendingCompensationLakhs: z.number(),
        targetCompletion: z.string().max(60).optional(),
      })
    )
    .max(contextArrayLimit),
});

interface RiskItem {
  projectId: string;
  projectCode: string;
  title: string;
  district: string;
  riskLevel: 'critical' | 'high' | 'moderate' | 'low';
  score: number;
  bottlenecks: string[];
  explanation: string;
  recommendedReviewAction: string;
  sourceRefs: string[];
}

interface RiskAnalysisResponse {
  overview: string;
  items: RiskItem[];
}

router.post(
  '/risk-analysis',
  asyncHandler(async (req, res) => {
    const { projects } = riskRequestSchema.parse(req.body);

    if (!isGeminiConfigured()) {
      const items: RiskItem[] = projects
        .map((p) => {
          const score = Math.min(
            100,
            p.delayedStages * 22 +
              p.disputedParcels * 16 +
              p.pendingVerifications * 10 +
              p.openGrievances * 8 +
              p.pendingApprovals * 10 +
              (p.pendingCompensationLakhs > 50 ? 12 : p.pendingCompensationLakhs > 0 ? 5 : 0)
          );
          const riskLevel: RiskItem['riskLevel'] =
            score >= 70 ? 'critical' : score >= 45 ? 'high' : score >= 20 ? 'moderate' : 'low';

          const bottlenecks: string[] = [];
          if (p.delayedStages > 0) bottlenecks.push(`${p.delayedStages} overdue workflow stage(s)`);
          if (p.pendingApprovals > 0) bottlenecks.push(`${p.pendingApprovals} stage approval(s) awaiting officer sign-off`);
          if (p.pendingVerifications > 0) bottlenecks.push(`${p.pendingVerifications} pending ownership verification(s)`);
          if (p.disputedParcels > 0) bottlenecks.push(`${p.disputedParcels} disputed parcel(s) requiring legal hearing`);
          if (p.openGrievances > 0) bottlenecks.push(`${p.openGrievances} unresolved citizen grievance(s)`);
          if (p.pendingCompensationLakhs > 0) {
            bottlenecks.push(`₹${p.pendingCompensationLakhs.toFixed(1)} L pending compensation settlement`);
          }
          if (bottlenecks.length === 0) bottlenecks.push('No major bottlenecks detected in current snapshot');

          return {
            projectId: p.id,
            projectCode: p.code,
            title: p.title,
            district: p.district,
            riskLevel,
            score,
            bottlenecks,
            explanation: `Risk signal derived from ${p.delayedStages} delayed stage(s), ${p.pendingVerifications} verification task(s), and ${p.openGrievances} open grievance(s) in ${p.district} (stage: ${p.stage}).`,
            recommendedReviewAction:
              p.disputedParcels > 0
                ? 'Schedule officer review of disputed parcels and legal notice dossier before advancing stage.'
                : p.pendingApprovals > 0
                ? 'Route pending stage approval packet to the authorized District/State officer.'
                : p.pendingVerifications > 0
                ? 'Prioritize Tehsil verification queue to clear ownership bottlenecks.'
                : 'Continue routine milestone monitoring and disbursement tracking.',
            sourceRefs: [p.code, p.district, p.stage],
          };
        })
        .sort((a, b) => b.score - a.score);

      const elevated = items.filter((i) => i.riskLevel === 'critical' || i.riskLevel === 'high').length;
      res.json({
        overview: `Evaluated ${items.length} acquisition project(s): ${elevated} flagged for elevated officer attention based on delayed stages, verification queues, disputes, and pending payouts.`,
        items,
        mode: 'preview',
        disclaimer: PREVIEW_DISCLAIMER,
      });
      return;
    }

    try {
      const result = await runStructuredInteraction<RiskAnalysisResponse>({
        input: `Analyze these acquisition projects and produce explainable risk indicators (0-100 operational attention score, not legal ruling), identifying delayed stages, verification backlogs, and bottlenecks.\n\nProjects JSON:\n${JSON.stringify(projects)}`,
        systemInstruction:
          'Generate transparent, explainable operational risk indicators ranked highest risk first. Explain each factor clearly using exact counts from the provided records.',
        schema: {
          type: 'object',
          properties: {
            overview: { type: 'string' },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  projectId: { type: 'string' },
                  projectCode: { type: 'string' },
                  title: { type: 'string' },
                  district: { type: 'string' },
                  riskLevel: { type: 'string', enum: ['critical', 'high', 'moderate', 'low'] },
                  score: { type: 'number' },
                  bottlenecks: { type: 'array', items: { type: 'string' } },
                  explanation: { type: 'string' },
                  recommendedReviewAction: { type: 'string' },
                  sourceRefs: { type: 'array', items: { type: 'string' } },
                },
                required: [
                  'projectId',
                  'projectCode',
                  'title',
                  'district',
                  'riskLevel',
                  'score',
                  'bottlenecks',
                  'explanation',
                  'recommendedReviewAction',
                  'sourceRefs',
                ],
              },
            },
          },
          required: ['overview', 'items'],
        },
      });

      res.json({
        ...result,
        mode: 'live',
        disclaimer: LIVE_DISCLAIMER,
      });
    } catch (err) {
      const info = extractGeminiErrorInfo(err);
      res.status(info.status).json({ error: info.message, code: info.code });
    }
  })
);

// -----------------------------------------------------------------------------
// 3. POST /api/v1/intelligence/classify-grievance
// -----------------------------------------------------------------------------
const classifySchema = z.object({
  subject: z.string().trim().min(3).max(200),
  description: z.string().trim().min(5).max(4000),
  parcelCode: z.string().max(80).optional(),
  existingGrievances: z
    .array(
      z.object({
        id: z.string().max(60),
        category: z.string().max(80),
        priority: z.string().max(40),
        status: z.string().max(40),
        subject: z.string().max(200),
      })
    )
    .max(50)
    .optional()
    .default([]),
});

interface GrievanceClassificationOutput {
  suggestedCategory: string;
  urgency: 'Critical' | 'High' | 'Medium' | 'Low';
  suggestedDepartment: string;
  reasoning: string;
  suggestedResponseDraft: string;
  patternInsights: Array<{
    theme: string;
    countEstimate: number;
    note: string;
  }>;
}

router.post(
  '/classify-grievance',
  asyncHandler(async (req, res) => {
    const body = classifySchema.parse(req.body);

    if (!isGeminiConfigured()) {
      const text = `${body.subject} ${body.description}`.toLowerCase();
      let suggestedCategory = 'General Inquiry';
      let suggestedDepartment = 'District Land Acquisition Office';
      let urgency: GrievanceClassificationOutput['urgency'] = 'Medium';

      if (/compen|pay|amount|bank|treasury|disburs|delay|rtgs|neft|rupee|fund/.test(text)) {
        suggestedCategory = 'Compensation Dispute';
        suggestedDepartment = 'Treasury & Compensation Cell';
        urgency = /urgent|overdue|months|stop|block|hardship|critical/.test(text) ? 'High' : 'Medium';
      } else if (/boundary|survey|demarc|map|area|khasra|overlap|hectare|gps/.test(text)) {
        suggestedCategory = 'Survey / Boundary Error';
        suggestedDepartment = 'Survey & Cadastral GIS Unit';
        urgency = 'High';
      } else if (/owner|title|inherit|heir|mutation|khata|name|mismatch/.test(text)) {
        suggestedCategory = 'Ownership Verification';
        suggestedDepartment = 'Tehsil Revenue & Mutation Branch';
        urgency = 'High';
      } else if (/court|stay|legal|notice|section 11|section 19|objection|force/.test(text)) {
        suggestedCategory = 'Legal / Statutory Objection';
        suggestedDepartment = 'District Legal & Collectorate Cell';
        urgency = 'Critical';
      } else if (/rehab|resettl|house|livelihood|displacement/.test(text)) {
        suggestedCategory = 'Rehabilitation & Resettlement';
        suggestedDepartment = 'R&R Welfare Directorate';
        urgency = 'High';
      }

      const counts = new Map<string, number>();
      for (const g of body.existingGrievances) {
        counts.set(g.category, (counts.get(g.category) ?? 0) + 1);
      }
      const patternInsights = Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([theme, countEstimate]) => ({
          theme,
          countEstimate,
          note: `${countEstimate} recorded grievance(s) currently tracked in this category.`,
        }));

      res.json({
        suggestedCategory,
        urgency,
        suggestedDepartment,
        reasoning: `Keyword-based preview matched "${suggestedCategory}" and routed to ${suggestedDepartment}. Officer confirmation is required before updating official routing.`,
        suggestedResponseDraft: `Thank you for submitting your grievance regarding "${body.subject}". Your concern${body.parcelCode ? ` for parcel ${body.parcelCode}` : ''} is suggested for review by the ${suggestedDepartment}. An authorized officer will verify supporting records and communicate the official next step.`,
        patternInsights,
        mode: 'preview',
        disclaimer: PREVIEW_DISCLAIMER,
        sourceRefs: [
          ...(body.parcelCode ? [body.parcelCode] : []),
          ...body.existingGrievances.slice(0, 3).map((g) => g.id),
        ],
      });
      return;
    }

    try {
      const result = await runStructuredInteraction<GrievanceClassificationOutput>({
        input: `Classify this citizen land acquisition grievance, suggest urgency and target department, draft a polite acknowledgment (non-binding, no legal promise), and identify recurring patterns across the existing grievance log.\n\nSubject: ${body.subject}\nDescription: ${body.description}\nParcel: ${body.parcelCode || 'Not specified'}\nExisting grievances summary: ${JSON.stringify(body.existingGrievances)}`,
        systemInstruction:
          'Categorize citizen land acquisition grievances neutrally for triage. Never dismiss a claim or make legal/entitlement promises in the draft response.',
        schema: {
          type: 'object',
          properties: {
            suggestedCategory: { type: 'string' },
            urgency: { type: 'string', enum: ['Critical', 'High', 'Medium', 'Low'] },
            suggestedDepartment: { type: 'string' },
            reasoning: { type: 'string' },
            suggestedResponseDraft: { type: 'string' },
            patternInsights: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  theme: { type: 'string' },
                  countEstimate: { type: 'number' },
                  note: { type: 'string' },
                },
                required: ['theme', 'countEstimate', 'note'],
              },
            },
          },
          required: [
            'suggestedCategory',
            'urgency',
            'suggestedDepartment',
            'reasoning',
            'suggestedResponseDraft',
            'patternInsights',
          ],
        },
      });

      res.json({
        ...result,
        mode: 'live',
        disclaimer: LIVE_DISCLAIMER,
        sourceRefs: [
          ...(body.parcelCode ? [body.parcelCode] : []),
          ...body.existingGrievances.slice(0, 4).map((g) => g.id),
        ],
      });
    } catch (err) {
      const info = extractGeminiErrorInfo(err);
      res.status(info.status).json({ error: info.message, code: info.code });
    }
  })
);

// -----------------------------------------------------------------------------
// 4. POST /api/v1/intelligence/search (Natural Language Search)
// -----------------------------------------------------------------------------
const searchRequestSchema = z.object({
  query: z.string().trim().min(2).max(500),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(1500),
      })
    )
    .max(10)
    .optional()
    .default([]),
  context: z.object({
    projects: z.array(z.record(z.string(), z.unknown())).max(40).default([]),
    parcels: z.array(z.record(z.string(), z.unknown())).max(80).default([]),
    compensations: z.array(z.record(z.string(), z.unknown())).max(60).default([]),
    grievances: z.array(z.record(z.string(), z.unknown())).max(50).default([]),
    verifications: z.array(z.record(z.string(), z.unknown())).max(50).default([]),
    documents: z.array(z.record(z.string(), z.unknown())).max(50).default([]),
  }),
});

interface NLSearchResultItem {
  entityType: 'project' | 'parcel' | 'compensation' | 'grievance' | 'verification' | 'document';
  id: string;
  title: string;
  subtitle: string;
  status: string;
  district: string;
  link: string;
}

interface NLSearchOutput {
  answer: string;
  matchedFilters: string[];
  results: NLSearchResultItem[];
  followUpSuggestions: string[];
  sourceRefs: string[];
}

router.post(
  '/search',
  asyncHandler(async (req, res) => {
    const { query, history, context } = searchRequestSchema.parse(req.body);

    if (!isGeminiConfigured()) {
      const q = query.toLowerCase();
      const matchedFilters: string[] = [];
      const results: NLSearchResultItem[] = [];

      const districts = ['lucknow', 'varanasi', 'kanpur', 'agra', 'prayagraj', 'noida', 'pune', 'nagpur'];
      const targetDistrict = districts.find((d) => q.includes(d));
      if (targetDistrict) matchedFilters.push(`District: ${targetDistrict[0].toUpperCase()}${targetDistrict.slice(1)}`);

      const wantsComp = /compen|pay|disburs|payout|pending amount/.test(q);
      const wantsGriev = /griev|complaint|objection|resolution|dispute/.test(q);
      const wantsProject = /project|corridor|acquisition|pending|delay|highway/.test(q);
      const wantsParcel = /parcel|khasra|land|plot|village/.test(q);
      const wantsVer = /verif|kyc|owner/.test(q);

      if (wantsProject || (!wantsComp && !wantsGriev && !wantsParcel && !wantsVer)) {
        for (const p of context.projects) {
          const dist = String(p.district ?? p.districts ?? '');
          const status = String(p.status ?? '');
          const hay = JSON.stringify(p).toLowerCase();
          if (targetDistrict && !hay.includes(targetDistrict)) continue;
          if (/pending|active|delay/.test(q) && /completed|closed/i.test(status)) continue;
          results.push({
            entityType: 'project',
            id: String(p.code ?? p.id),
            title: String(p.title ?? p.code),
            subtitle: `${String(p.stage ?? 'Active stage')} · ${String(p.progressPct ?? 0)}% complete`,
            status: status || 'Active',
            district: dist || 'Multi-district',
            link: `/app/projects/${String(p.id)}`,
          });
        }
      }

      if (wantsComp) {
        matchedFilters.push('Focus: Compensation');
        for (const c of context.compensations) {
          const st = String(c.paymentStatus ?? '');
          const hay = JSON.stringify(c).toLowerCase();
          if (targetDistrict && !hay.includes(targetDistrict)) continue;
          if (/pending|unpaid|await/.test(q) && /disbursed|paid/i.test(st)) continue;
          results.push({
            entityType: 'compensation',
            id: String(c.parcelCode ?? c.id),
            title: `${String(c.ownerName ?? 'Beneficiary')} (${String(c.parcelCode ?? '')})`,
            subtitle: `Approved ₹${String(c.approvedLakhs ?? 0)} L · Outstanding ₹${String(c.outstandingLakhs ?? 0)} L`,
            status: st || 'Pending',
            district: String(c.district ?? '—'),
            link: '/app/compensation',
          });
        }
      }

      if (wantsGriev) {
        matchedFilters.push('Focus: Grievances');
        for (const g of context.grievances) {
          const st = String(g.status ?? '');
          const hay = JSON.stringify(g).toLowerCase();
          if (targetDistrict && !hay.includes(targetDistrict)) continue;
          if (/await|open|pending|unresolved/.test(q) && /resolved|closed/i.test(st)) continue;
          results.push({
            entityType: 'grievance',
            id: String(g.id),
            title: String(g.subject ?? g.id),
            subtitle: `${String(g.category ?? 'Grievance')} · Priority: ${String(g.priority ?? 'Medium')}`,
            status: st || 'Open',
            district: String(g.district ?? '—'),
            link: '/app/grievances',
          });
        }
      }

      if (wantsVer) {
        matchedFilters.push('Focus: Verification');
        for (const v of context.verifications) {
          const st = String(v.status ?? '');
          const hay = JSON.stringify(v).toLowerCase();
          if (targetDistrict && !hay.includes(targetDistrict)) continue;
          if (/pending/.test(q) && /verified/i.test(st)) continue;
          results.push({
            entityType: 'verification',
            id: String(v.parcelCode ?? v.id),
            title: `${String(v.ownerName ?? 'Owner')} — ${String(v.parcelCode ?? '')}`,
            subtitle: `Queue status: ${st}`,
            status: st || 'Pending',
            district: String(v.district ?? '—'),
            link: '/app/verification',
          });
        }
      }

      if (wantsParcel) {
        matchedFilters.push('Focus: Land Parcels');
        for (const lp of context.parcels.slice(0, 10)) {
          const hay = JSON.stringify(lp).toLowerCase();
          if (targetDistrict && !hay.includes(targetDistrict)) continue;
          results.push({
            entityType: 'parcel',
            id: String(lp.parcelCode ?? lp.id),
            title: `${String(lp.parcelCode ?? lp.id)} · ${String(lp.village ?? '')}`,
            subtitle: `Owner: ${String(lp.ownerName ?? '—')} · ${String(lp.areaHectares ?? '—')} ha`,
            status: String(lp.acquisitionStatus ?? 'Identified'),
            district: String(lp.district ?? '—'),
            link: `/app/map?parcel=${String(lp.id)}`,
          });
        }
      }

      const trimmed = results.slice(0, 12);
      res.json({
        answer:
          trimmed.length > 0
            ? `Found ${trimmed.length} matching record(s) for "${query}" across your active BhuSetu workspace snapshot. Review the linked records directly before taking action.`
            : `No exact matches found for "${query}" in the current workspace snapshot. Try broadening your district or status filter.`,
        matchedFilters: matchedFilters.length > 0 ? matchedFilters : ['Keyword match'],
        results: trimmed,
        followUpSuggestions: [
          'Show acquisition projects pending in Lucknow district.',
          'Which projects have pending compensation?',
          'Show grievances awaiting resolution.',
        ],
        sourceRefs: trimmed.slice(0, 6).map((r) => r.id),
        mode: 'preview',
        disclaimer: PREVIEW_DISCLAIMER,
      });
      return;
    }

    try {
      const result = await runStructuredInteraction<NLSearchOutput>({
        input: `Answer the administrator's natural language query using ONLY the provided BhuSetu workspace snapshot. Return matching records with valid internal links (/app/projects/<id>, /app/compensation, /app/grievances, /app/verification, /app/documents, /app/map?parcel=<id>).\n\nConversation history: ${JSON.stringify(history)}\nCurrent question: ${query}\n\nWorkspace snapshot:\n${JSON.stringify(context)}`,
        systemInstruction:
          'Never invent parcel codes, amounts, or names outside the provided snapshot. Return accurate counts, sourceRefs matching real IDs/codes, and clearly state when no matching records exist.',
        schema: {
          type: 'object',
          properties: {
            answer: { type: 'string' },
            matchedFilters: { type: 'array', items: { type: 'string' } },
            results: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  entityType: {
                    type: 'string',
                    enum: ['project', 'parcel', 'compensation', 'grievance', 'verification', 'document'],
                  },
                  id: { type: 'string' },
                  title: { type: 'string' },
                  subtitle: { type: 'string' },
                  status: { type: 'string' },
                  district: { type: 'string' },
                  link: { type: 'string' },
                },
                required: ['entityType', 'id', 'title', 'subtitle', 'status', 'district', 'link'],
              },
            },
            followUpSuggestions: { type: 'array', items: { type: 'string' } },
            sourceRefs: { type: 'array', items: { type: 'string' } },
          },
          required: ['answer', 'matchedFilters', 'results', 'followUpSuggestions', 'sourceRefs'],
        },
      });

      res.json({
        ...result,
        mode: 'live',
        disclaimer: LIVE_DISCLAIMER,
      });
    } catch (err) {
      const info = extractGeminiErrorInfo(err);
      res.status(info.status).json({ error: info.message, code: info.code });
    }
  })
);

// -----------------------------------------------------------------------------
// 5. POST /api/v1/intelligence/summarize (Project, Document, District summaries)
// -----------------------------------------------------------------------------
const summarizeSchema = z.object({
  scope: z.enum(['project', 'document', 'district']),
  targetLabel: z.string().trim().min(1).max(200),
  data: z.record(z.string(), z.unknown()),
});

interface SummaryOutput {
  headline: string;
  executiveSummary: string;
  keyFindings: string[];
  actionItemsForReview: string[];
  sourceRefs: string[];
}

router.post(
  '/summarize',
  asyncHandler(async (req, res) => {
    const { scope, targetLabel, data } = summarizeSchema.parse(req.body);

    if (!isGeminiConfigured()) {
      const keys = Object.keys(data).slice(0, 6);
      const previewFindings: string[] = [];
      if (scope === 'project') {
        previewFindings.push(
          `Current stage: ${String(data.stage ?? 'In progress')} (${String(data.progressPct ?? 0)}% complete).`
        );
        previewFindings.push(
          `Budget allocated: ${String(data.budgetAllocatedCr ?? '—')} Cr; area target: ${String(data.areaRequiredHa ?? '—')} ha.`
        );
        previewFindings.push(
          `Linked parcels flagged: ${String(data.parcelCount ?? 0)}, open grievances: ${String(data.openGrievances ?? 0)}.`
        );
      } else if (scope === 'document') {
        previewFindings.push(`Document category: ${String(data.category ?? 'Land Record')}.`);
        previewFindings.push(`Current verification status: ${String(data.status ?? 'Pending')}.`);
        previewFindings.push(`Linked parcel: ${String(data.parcelCode ?? 'Unlinked')} in ${String(data.district ?? '—')}.`);
      } else {
        previewFindings.push(`Total parcels tracked in district: ${String(data.parcelCount ?? 0)}.`);
        previewFindings.push(`Active acquisition projects: ${String(data.projectCount ?? 0)}.`);
        previewFindings.push(`Pending compensation: ₹${String(data.pendingCompLakhs ?? 0)} L; unresolved grievances: ${String(data.openGrievances ?? 0)}.`);
      }

      res.json({
        headline: `${scope[0].toUpperCase()}${scope.slice(1)} Briefing — ${targetLabel}`,
        executiveSummary: `Structured briefing prepared from active BhuSetu ${scope} metadata (${keys.join(', ')}). This preview highlights operational facts only; configure GEMINI_API_KEY for full narrative synthesis.`,
        keyFindings: previewFindings,
        actionItemsForReview: [
          'Verify all cited figures against official district registers before external circulation.',
          'Escalate unresolved grievances or missing document fields to the authorized nodal officer.',
        ],
        sourceRefs: [targetLabel, ...(data.code ? [String(data.code)] : []), ...(data.parcelCode ? [String(data.parcelCode)] : [])],
        mode: 'preview',
        disclaimer: PREVIEW_DISCLAIMER,
      });
      return;
    }

    try {
      const result = await runStructuredInteraction<SummaryOutput>({
        input: `Generate a concise, factual executive ${scope} summary for "${targetLabel}" using only the data below. Highlight progress, risks, pending tasks, and recommended items for authorized human review.\n\nData:\n${JSON.stringify(data)}`,
        systemInstruction:
          'Write in clear, restrained administrative prose appropriate for District Collectors and State Land Acquisition Directors. Label conclusions neutrally as suggested briefings.',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            executiveSummary: { type: 'string' },
            keyFindings: { type: 'array', items: { type: 'string' } },
            actionItemsForReview: { type: 'array', items: { type: 'string' } },
            sourceRefs: { type: 'array', items: { type: 'string' } },
          },
          required: [
            'headline',
            'executiveSummary',
            'keyFindings',
            'actionItemsForReview',
            'sourceRefs',
          ],
        },
      });

      res.json({
        ...result,
        mode: 'live',
        disclaimer: LIVE_DISCLAIMER,
      });
    } catch (err) {
      const info = extractGeminiErrorInfo(err);
      res.status(info.status).json({ error: info.message, code: info.code });
    }
  })
);

export default router;
