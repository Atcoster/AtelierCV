import type { CareerProfile } from '@/types';
import { createPrintToken, getCurrentUser, verifyPrintToken } from '@/lib/auth';
import { resolvePaperOverride } from '@/lib/export';
import {
  coverLettersRepo,
  customCoverLetterTemplatesRepo,
  cvsRepo,
  profilesRepo,
} from '@/lib/db/repositories';
import { getMessages, translateMessage } from '@/lib/i18n/messages';
import { AppLocaleSchema } from '@/lib/i18n/locales';
import { getServerLocale } from '@/lib/i18n/server';
import { getTemplateById } from '@/lib/templates';
import {
  buildDesignConfigForCoverLetterTemplate,
  resolveCoverLetterTemplate,
} from '@/lib/templates/cover-letter-templates';
import { applyQueuedCookies } from '@/server/request-context';
import { jsonError, jsonOk } from '@/server/route-helpers';

function extractAvatarAssetId(profile: CareerProfile): string | null {
  const photo = profile.personalDetails.photoConfig;
  if (photo.assetId) return photo.assetId;
  if (photo.dataUrl && photo.dataUrl.startsWith('/api/assets/avatar')) {
    try {
      const parsed = new URL(photo.dataUrl, 'http://127.0.0.1');
      return parsed.searchParams.get('id');
    } catch {
      return null;
    }
  }
  return null;
}

function buildUnauthorizedPrintResponse(title: string, error: string): Response {
  return applyQueuedCookies(
    Response.json(
      {
        error,
        title,
        code: 'UNAUTHORIZED',
      },
      { status: 401 },
    ),
  );
}

/** Resolves CV print payload, minting a short-lived signed avatar token when needed. */
export async function getPrintCvData(req: Request, id: string): Promise<Response> {
  const url = new URL(req.url);
  const rawToken = url.searchParams.get('token') ?? undefined;
  const locale = await getServerLocale();
  const { errors } = getMessages(locale);

  let ownerUserId: string | null = null;
  if (rawToken) {
    const verified = verifyPrintToken(rawToken, {
      resourceType: 'cv',
      resourceId: id,
    });
    if (!verified) {
      return buildUnauthorizedPrintResponse(errors.printAuthTitle, errors.printAuthBody);
    }
    ownerUserId = verified.userId;
  } else {
    const user = await getCurrentUser();
    if (!user) {
      return buildUnauthorizedPrintResponse(errors.printAuthTitle, errors.printAuthBody);
    }
    ownerUserId = user.id;
  }

  const cv = cvsRepo.getById(id, ownerUserId);
  if (!cv) {
    return jsonError('CV not found.', 'NOT_FOUND', 404);
  }

  const paperOverride = resolvePaperOverride(url.searchParams.get('paper') ?? '');
  const localeParam = AppLocaleSchema.safeParse((url.searchParams.get('locale') ?? '').toLowerCase());
  const effectiveCv = {
    ...cv,
    designConfig: {
      ...cv.designConfig,
      ...(paperOverride ? { paperSize: paperOverride } : {}),
      ...(localeParam.success ? { documentLocale: localeParam.data } : {}),
    },
  };

  let printableProfile: CareerProfile = effectiveCv.profileSnapshot;
  const avatarAssetId = extractAvatarAssetId(effectiveCv.profileSnapshot);
  if (avatarAssetId) {
    const avatarToken = createPrintToken({
      resourceType: 'avatar',
      resourceId: avatarAssetId,
      userId: effectiveCv.userId,
    });
    printableProfile = {
      ...effectiveCv.profileSnapshot,
      personalDetails: {
        ...effectiveCv.profileSnapshot.personalDetails,
        photoConfig: {
          ...effectiveCv.profileSnapshot.personalDetails.photoConfig,
          assetId: avatarAssetId,
          dataUrl: `/api/assets/avatar?id=${encodeURIComponent(avatarAssetId)}&token=${encodeURIComponent(avatarToken)}`,
        },
      },
    };
  }

  return jsonOk({ cv: effectiveCv, printableProfile, locale });
}

/** Resolves Cover Letter print payload with effective design config and profile snapshot. */
export async function getPrintCoverLetterData(req: Request, id: string): Promise<Response> {
  const url = new URL(req.url);
  const rawToken = url.searchParams.get('token') ?? undefined;
  const uiLocale = await getServerLocale();
  const messages = getMessages(uiLocale);

  let ownerUserId: string | null = null;
  if (rawToken) {
    const verified = verifyPrintToken(rawToken, {
      resourceType: 'cover-letter',
      resourceId: id,
    });
    ownerUserId = verified ? verified.userId : null;
  } else {
    const user = await getCurrentUser();
    ownerUserId = user ? user.id : null;
  }

  if (!ownerUserId) {
    const titleKey = 'coverLetters.printAuthRequiredTitle';
    const descKey = 'coverLetters.printAuthRequiredDesc';
    const translatedTitle = translateMessage(messages, titleKey);
    const translatedDesc = translateMessage(messages, descKey);
    return buildUnauthorizedPrintResponse(
      translatedTitle === titleKey ? messages.errors.printAuthTitle : translatedTitle,
      translatedDesc === descKey ? messages.errors.printAuthBody : translatedDesc,
    );
  }

  const coverLetter = coverLettersRepo.getById(id, ownerUserId);
  if (!coverLetter) {
    return jsonError('Cover letter not found.', 'NOT_FOUND', 404);
  }

  const linkedCv = coverLetter.cvId
    ? cvsRepo.getById(coverLetter.cvId, ownerUserId)
    : null;
  const customTemplates = customCoverLetterTemplatesRepo.listByUser(ownerUserId);
  const effectiveLocale =
    coverLetter.content.documentLocale ??
    linkedCv?.designConfig.documentLocale ??
    'en';
  const baseDesign =
    linkedCv?.designConfig ?? getTemplateById('editorial-classic').defaultDesign;
  const activeTemplate = resolveCoverLetterTemplate(
    coverLetter.content.templateId,
    customTemplates,
    effectiveLocale,
  );
  const design = coverLetter.content.templateId
    ? buildDesignConfigForCoverLetterTemplate(
        activeTemplate,
        baseDesign,
        coverLetter.content.accentColor,
      )
    : baseDesign;
  const profile =
    linkedCv?.profileSnapshot ?? profilesRepo.getByUserId(ownerUserId)?.profile ?? null;

  const localizedCoverLetter = {
    ...coverLetter,
    content: {
      ...coverLetter.content,
      documentLocale: effectiveLocale,
    },
  };

  return jsonOk({
    coverLetter: localizedCoverLetter,
    design,
    profile,
    locale: effectiveLocale,
  });
}
