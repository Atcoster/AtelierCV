import type { Context, Hono } from 'hono';
import * as account from '@/server/api/account/route';
import * as analyses from '@/server/api/analyses/route';
import * as analyzeOpportunity from '@/server/api/analyze/opportunity/route';
import * as applications from '@/server/api/applications/route';
import * as applicationsColumns from '@/server/api/applications/columns/route';
import * as applicationsExtractUrl from '@/server/api/applications/extract-url/route';
import * as applicationById from '@/server/api/applications/[id]/route';
import * as avatarAsset from '@/server/api/assets/avatar/route';
import * as authDemo from '@/server/api/auth/demo/route';
import * as authLogin from '@/server/api/auth/login/route';
import * as authLogout from '@/server/api/auth/logout/route';
import * as authMe from '@/server/api/auth/me/route';
import * as authRegister from '@/server/api/auth/register/route';
import * as coverLetters from '@/server/api/cover-letters/route';
import * as coverLettersGenerate from '@/server/api/cover-letters/generate/route';
import * as coverLetterTemplates from '@/server/api/cover-letters/templates/route';
import * as coverLetterTemplateById from '@/server/api/cover-letters/templates/[id]/route';
import * as coverLetterById from '@/server/api/cover-letters/[id]/route';
import * as coverLetterAssist from '@/server/api/cover-letters/[id]/assist/route';
import * as coverLetterExport from '@/server/api/cover-letters/[id]/export/route';
import * as cvs from '@/server/api/cvs/route';
import * as cvsGenerate from '@/server/api/cvs/generate/route';
import * as cvById from '@/server/api/cvs/[id]/route';
import * as cvAiAssist from '@/server/api/cvs/[id]/ai-assist/route';
import * as cvAts from '@/server/api/cvs/[id]/ats/route';
import * as cvDuplicate from '@/server/api/cvs/[id]/duplicate/route';
import * as cvExport from '@/server/api/cvs/[id]/export/route';
import * as cvSync from '@/server/api/cvs/[id]/sync/route';
import * as cvTranslate from '@/server/api/cvs/[id]/translate/route';
import * as cvVersions from '@/server/api/cvs/[id]/versions/route';
import * as cvVersionRestore from '@/server/api/cvs/[id]/versions/[versionId]/restore/route';
import * as health from '@/server/api/health/route';
import * as importCv from '@/server/api/import/cv/route';
import * as importLinkedin from '@/server/api/import/linkedin/route';
import * as locale from '@/server/api/locale/route';
import * as profile from '@/server/api/profile/route';
import * as profileCoach from '@/server/api/profile/coach/route';
import * as profiles from '@/server/api/profiles/route';
import * as profileById from '@/server/api/profiles/[id]/route';
import * as profileActivate from '@/server/api/profiles/[id]/activate/route';
import * as settings from '@/server/api/settings/route';
import * as settingsExportAll from '@/server/api/settings/export-all/route';
import * as settingsLocalModels from '@/server/api/settings/local-models/route';
import * as settingsTestAi from '@/server/api/settings/test-ai/route';
import * as customTemplates from '@/server/api/templates/custom/route';
import * as customTemplatePolish from '@/server/api/templates/custom/polish/route';
import * as customTemplateById from '@/server/api/templates/custom/[id]/route';
import * as templateFavorites from '@/server/api/templates/favorites/route';
import * as toolsBio from '@/server/api/tools/bio/route';
import * as toolsInterviewPrep from '@/server/api/tools/interview-prep/route';
import * as toolsLinkedin from '@/server/api/tools/linkedin/route';
import * as toolsOutreach from '@/server/api/tools/outreach/route';
import * as toolsQualityCheck from '@/server/api/tools/quality-check/route';
import * as toolsQualityFix from '@/server/api/tools/quality-fix/route';
import * as toolsSkillsGap from '@/server/api/tools/skills-gap/route';
import { getPrintTemplatePreviewData } from '@/server/routes/clone-preview-store';
import { getPrintCoverLetterData, getPrintCvData } from '@/server/routes/print-data';

type PlainHandler = (req: Request) => Promise<Response> | Response;
type ParamHandler<P extends Record<string, string>> = (
  req: Request,
  context: { params: Promise<P> },
) => Promise<Response> | Response;

function adapt(fn: PlainHandler) {
  return (c: Context) => fn(c.req.raw);
}

function adaptParams<P extends Record<string, string>>(fn: ParamHandler<P>) {
  return (c: Context) => fn(c.req.raw, { params: Promise.resolve(c.req.param() as P) });
}

/** Mounts all migrated API route handlers and internal print-data endpoints onto Hono. */
export function mountApiRoutes(app: Hono): void {
  app.get('/api/health', adapt(health.GET));
  app.post('/api/locale', adapt(locale.POST));
  app.delete('/api/account', adapt(account.DELETE));

  app.post('/api/auth/demo', adapt(authDemo.POST));
  app.post('/api/auth/login', adapt(authLogin.POST));
  app.post('/api/auth/logout', adapt(authLogout.POST));
  app.get('/api/auth/me', adapt(authMe.GET));
  app.post('/api/auth/register', adapt(authRegister.POST));

  app.get('/api/profile', adapt(profile.GET));
  app.put('/api/profile', adapt(profile.PUT));
  app.patch('/api/profile', adapt(profile.PATCH));
  app.post('/api/profile/coach', adapt(profileCoach.POST));

  app.get('/api/profiles', adapt(profiles.GET));
  app.post('/api/profiles', adapt(profiles.POST));
  app.patch('/api/profiles/:id', adaptParams(profileById.PATCH));
  app.delete('/api/profiles/:id', adaptParams(profileById.DELETE));
  app.post('/api/profiles/:id/activate', adaptParams(profileActivate.POST));

  app.get('/api/settings', adapt(settings.GET));
  app.put('/api/settings', adapt(settings.PUT));
  app.patch('/api/settings', adapt(settings.PATCH));
  app.get('/api/settings/export-all', adapt(settingsExportAll.GET));
  app.post('/api/settings/local-models', adapt(settingsLocalModels.POST));
  app.post('/api/settings/test-ai', adapt(settingsTestAi.POST));

  app.get('/api/assets/avatar', adapt(avatarAsset.GET));
  app.post('/api/assets/avatar', adapt(avatarAsset.POST));
  app.delete('/api/assets/avatar', adapt(avatarAsset.DELETE));

  app.get('/api/analyses', adapt(analyses.GET));
  app.post('/api/analyze/opportunity', adapt(analyzeOpportunity.POST));

  app.get('/api/applications', adapt(applications.GET));
  app.post('/api/applications', adapt(applications.POST));
  app.get('/api/applications/columns', adapt(applicationsColumns.GET));
  app.put('/api/applications/columns', adapt(applicationsColumns.PUT));
  app.delete('/api/applications/columns', adapt(applicationsColumns.DELETE));
  app.post('/api/applications/extract-url', adapt(applicationsExtractUrl.POST));
  app.get('/api/applications/:id', adaptParams(applicationById.GET));
  app.patch('/api/applications/:id', adaptParams(applicationById.PATCH));
  app.delete('/api/applications/:id', adaptParams(applicationById.DELETE));

  app.get('/api/cover-letters', adapt(coverLetters.GET));
  app.post('/api/cover-letters', adapt(coverLetters.POST));
  app.post('/api/cover-letters/generate', adapt(coverLettersGenerate.POST));
  app.get('/api/cover-letters/templates', adapt(coverLetterTemplates.GET));
  app.post('/api/cover-letters/templates', adapt(coverLetterTemplates.POST));
  app.delete('/api/cover-letters/templates/:id', adaptParams(coverLetterTemplateById.DELETE));
  app.get('/api/cover-letters/:id', adaptParams(coverLetterById.GET));
  app.patch('/api/cover-letters/:id', adaptParams(coverLetterById.PATCH));
  app.delete('/api/cover-letters/:id', adaptParams(coverLetterById.DELETE));
  app.post('/api/cover-letters/:id/assist', adaptParams(coverLetterAssist.POST));
  app.post('/api/cover-letters/:id/export', adaptParams(coverLetterExport.POST));

  app.get('/api/cvs', adapt(cvs.GET));
  app.post('/api/cvs', adapt(cvs.POST));
  app.post('/api/cvs/generate', adapt(cvsGenerate.POST));
  app.get('/api/cvs/:id', adaptParams(cvById.GET));
  app.patch('/api/cvs/:id', adaptParams(cvById.PATCH));
  app.delete('/api/cvs/:id', adaptParams(cvById.DELETE));
  app.post('/api/cvs/:id/ai-assist', adaptParams(cvAiAssist.POST));
  app.post('/api/cvs/:id/ats', adaptParams(cvAts.POST));
  app.post('/api/cvs/:id/duplicate', adaptParams(cvDuplicate.POST));
  app.post('/api/cvs/:id/export', adaptParams(cvExport.POST));
  app.post('/api/cvs/:id/sync', adaptParams(cvSync.POST));
  app.post('/api/cvs/:id/translate', adaptParams(cvTranslate.POST));
  app.get('/api/cvs/:id/versions', adaptParams(cvVersions.GET));
  app.post('/api/cvs/:id/versions', adaptParams(cvVersions.POST));
  app.post('/api/cvs/:id/versions/:versionId/restore', adaptParams(cvVersionRestore.POST));

  app.post('/api/import/cv', adapt(importCv.POST));
  app.post('/api/import/linkedin', adapt(importLinkedin.POST));

  app.get('/api/templates/custom', adapt(customTemplates.GET));
  app.post('/api/templates/custom', adapt(customTemplates.POST));
  app.post('/api/templates/custom/polish', adapt(customTemplatePolish.POST));
  app.delete('/api/templates/custom/:id', adaptParams(customTemplateById.DELETE));
  app.get('/api/templates/favorites', adapt(templateFavorites.GET));
  app.post('/api/templates/favorites', adapt(templateFavorites.POST));

  app.post('/api/tools/bio', adapt(toolsBio.POST));
  app.post('/api/tools/interview-prep', adapt(toolsInterviewPrep.POST));
  app.post('/api/tools/linkedin', adapt(toolsLinkedin.POST));
  app.post('/api/tools/outreach', adapt(toolsOutreach.POST));
  app.post('/api/tools/quality-check', adapt(toolsQualityCheck.POST));
  app.post('/api/tools/quality-fix', adapt(toolsQualityFix.POST));
  app.post('/api/tools/skills-gap', adapt(toolsSkillsGap.POST));

  app.get('/api/print/cv/:id', (c) => getPrintCvData(c.req.raw, c.req.param('id')));
  app.get('/api/print/cover-letter/:id', (c) =>
    getPrintCoverLetterData(c.req.raw, c.req.param('id')),
  );
  app.get('/api/print/template-preview/:token', (c) =>
    getPrintTemplatePreviewData(c.req.param('token')),
  );
}
