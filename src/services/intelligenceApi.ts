export interface IntelligenceStatus {
  configured: boolean;
  model: string;
  mode: 'live' | 'preview';
  notice: string;
}

export interface DocumentField {
  key: string;
  value: string;
  confidence: 'high' | 'medium' | 'low';
  status: 'matched' | 'missing' | 'needs_review';
}

export interface DocumentDiscrepancy {
  field: string;
  severity: 'high' | 'medium' | 'low';
  finding: string;
  suggestedCheck: string;
}

export interface DocumentAnalysisResult {
  extractedText: string;
  fields: DocumentField[];
  missingFields: string[];
  discrepancies: DocumentDiscrepancy[];
  summary: string;
  reviewChecklist: string[];
  sourceRefs: string[];
  mode: 'live' | 'preview';
  disclaimer: string;
}

export interface RiskItem {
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

export interface RiskAnalysisResult {
  overview: string;
  items: RiskItem[];
  mode: 'live' | 'preview';
  disclaimer: string;
}

export interface GrievanceClassificationResult {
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
  sourceRefs: string[];
  mode: 'live' | 'preview';
  disclaimer: string;
}

export interface NLSearchResultItem {
  entityType: 'project' | 'parcel' | 'compensation' | 'grievance' | 'verification' | 'document';
  id: string;
  title: string;
  subtitle: string;
  status: string;
  district: string;
  link: string;
}

export interface NLSearchResult {
  answer: string;
  matchedFilters: string[];
  results: NLSearchResultItem[];
  followUpSuggestions: string[];
  sourceRefs: string[];
  mode: 'live' | 'preview';
  disclaimer: string;
}

export interface SummaryResult {
  headline: string;
  executiveSummary: string;
  keyFindings: string[];
  actionItemsForReview: string[];
  sourceRefs: string[];
  mode: 'live' | 'preview';
  disclaimer: string;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}.`);
  }
  return data as T;
}

export async function fetchIntelligenceStatus(): Promise<IntelligenceStatus> {
  const res = await fetch('/api/v1/intelligence/status');
  return parseJsonOrThrow<IntelligenceStatus>(res);
}

export async function analyzeDocumentIntelligence(payload: {
  file?: File | null;
  documentName: string;
  documentCategory: string;
  rawText?: string;
  referenceParcel?: {
    parcelCode?: string;
    khasraNumber?: string;
    ownerName?: string;
    village?: string;
    district?: string;
    areaHectares?: number;
  };
}): Promise<DocumentAnalysisResult> {
  const form = new FormData();
  form.append('documentName', payload.documentName);
  form.append('documentCategory', payload.documentCategory);
  if (payload.rawText) form.append('rawText', payload.rawText);
  if (payload.referenceParcel) {
    form.append('referenceParcel', JSON.stringify(payload.referenceParcel));
  }
  if (payload.file) {
    form.append('file', payload.file);
  }

  const res = await fetch('/api/v1/intelligence/analyze-document', {
    method: 'POST',
    body: form,
  });
  return parseJsonOrThrow<DocumentAnalysisResult>(res);
}

export async function runRiskAnalysis(projects: Array<Record<string, unknown>>): Promise<RiskAnalysisResult> {
  const res = await fetch('/api/v1/intelligence/risk-analysis', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projects }),
  });
  return parseJsonOrThrow<RiskAnalysisResult>(res);
}

export async function classifyGrievance(payload: {
  subject: string;
  description: string;
  parcelCode?: string;
  existingGrievances: Array<{
    id: string;
    category: string;
    priority: string;
    status: string;
    subject: string;
  }>;
}): Promise<GrievanceClassificationResult> {
  const res = await fetch('/api/v1/intelligence/classify-grievance', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<GrievanceClassificationResult>(res);
}

export async function runNaturalLanguageSearch(payload: {
  query: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  context: Record<string, Array<Record<string, unknown>>>;
}): Promise<NLSearchResult> {
  const res = await fetch('/api/v1/intelligence/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<NLSearchResult>(res);
}

export async function generateSummary(payload: {
  scope: 'project' | 'document' | 'district';
  targetLabel: string;
  data: Record<string, unknown>;
}): Promise<SummaryResult> {
  const res = await fetch('/api/v1/intelligence/summarize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<SummaryResult>(res);
}
