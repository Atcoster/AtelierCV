import type { CareerProfile } from '@/types';
import type { CVStyleVariation } from '../types';

export const STYLE_LABEL_KEYS: Record<CVStyleVariation, { label: string; desc: string }> = {
  professional: { label: 'create.styleProfessionalLabel', desc: 'create.styleProfessionalDesc' },
  modern: { label: 'create.styleModernLabel', desc: 'create.styleModernDesc' },
  executive: { label: 'create.styleExecutiveLabel', desc: 'create.styleExecutiveDesc' },
  creative: { label: 'create.styleCreativeLabel', desc: 'create.styleCreativeDesc' },
  minimalist: { label: 'create.styleMinimalistLabel', desc: 'create.styleMinimalistDesc' },
};

export const TEMPLATE_CATEGORY_KEYS: Record<string, string> = {
  editorial: 'templates.categoryEditorial',
  executive: 'templates.categoryExecutive',
  technical: 'templates.categoryTechnical',
  creative: 'templates.categoryCreative',
  business: 'templates.categoryBusiness',
  healthcare: 'templates.categoryHealthcare',
  academic: 'templates.categoryAcademic',
  minimal: 'templates.categoryMinimal',
  premium: 'templates.categoryPremium',
};

export interface GenerateCvPayload {
  profile: CareerProfile;
  jobAnalysisId?: string;
  templateId: string;
  preserveCustomDesign?: boolean;
  style: CVStyleVariation;
  title: string;
  documentLocale: string;
  useCompanyDesign: boolean;
}

export async function generateCvApi(
  payload: GenerateCvPayload,
  fallbackError: string,
): Promise<string> {
  const res = await fetch('/api/cvs/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    cv?: { id: string };
  };
  if (!res.ok || !data.cv?.id) {
    throw new Error(data.error || fallbackError);
  }
  return data.cv.id;
}
