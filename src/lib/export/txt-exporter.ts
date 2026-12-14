import type { CoverLetter, CVDesignConfig, CVDocument } from '@/types';
import { resolveCoverLetterLocale, resolveCoverLetterText } from './localization';
import {
  collectCoverLetterContactItems,
  collectCvContactItems,
  createCvExportContext,
} from './shared';
import { appendTxtCvSection } from './txt/cv-sections';

export function exportCvToTxt(cv: CVDocument): string {
  const ctx = createCvExportContext(cv);
  const p = ctx.profile;
  const lines: string[] = [];

  lines.push((p.personalDetails.fullName || cv.title).toUpperCase());
  if (p.headline) lines.push(p.headline);

  const contact = collectCvContactItems(p).join(' | ');
  if (contact) lines.push(contact);
  lines.push('');

  for (const key of ctx.visibleSectionKeys) {
    appendTxtCvSection(key, ctx, lines);
  }

  return lines.join('\n').trim() + '\n';
}

export function exportCoverLetterToTxt(
  letter: CoverLetter,
  design?: CVDesignConfig,
): string {
  const c = letter.content;
  const locale = resolveCoverLetterLocale(letter, design);
  const resolved = resolveCoverLetterText(letter, locale);
  const lines: string[] = [];

  if (c.senderName) lines.push(c.senderName.toUpperCase());
  const contact = collectCoverLetterContactItems(letter).join(' | ');
  if (contact) lines.push(contact);
  lines.push('');
  if (resolved.dateLine) lines.push(resolved.dateLine);
  if (resolved.recipientTitle) lines.push(resolved.recipientTitle);
  if (letter.companyName) lines.push(letter.companyName);
  if (resolved.reLine) {
    lines.push(resolved.reLine);
  }
  lines.push('');
  if (resolved.salutation) lines.push(resolved.salutation);
  lines.push('');
  if (c.openingParagraph) {
    lines.push(c.openingParagraph);
    lines.push('');
  }
  for (const para of c.bodyParagraphs) {
    lines.push(para);
    lines.push('');
  }
  if (c.closingParagraph) {
    lines.push(c.closingParagraph);
    lines.push('');
  }
  if (resolved.signOff) lines.push(resolved.signOff);
  if (c.signatureName) lines.push(c.signatureName);

  return lines.join('\n').trim() + '\n';
}
