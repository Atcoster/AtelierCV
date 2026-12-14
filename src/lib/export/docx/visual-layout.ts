import { Paragraph, TableRow } from 'docx';
import type { CVDocument } from '@/types';
import { getCvMicroLabels } from '@/components/cv-renderer/core/section-meta';
import { partitionSectionsForLayout } from '@/components/cv-renderer/core/layout-partition';
import { createCvExportContext } from '../shared';
import { resolveDocxProfileImage } from './photo-embed';
import {
  createDocxTheme,
  createInvertedDocxTheme,
  createLayoutTable,
  createShadedCell,
  makeSectionTitleParagraph,
  mmToTwips,
  packDocxDocument,
  type DocxSectionChild,
} from './style';
import { buildDocxContactChildren, buildDocxIdentityHeader } from './visual-header';
import { resolveVisualLayoutPlan } from './visual-plan';
import { renderVisualDocxSections } from './visual-sections';

/**
 * Exports a CV to a visual-fidelity editable Word (.docx) using fixed OOXML tables,
 * full-height shaded sidebars/banners, inverted typography, and embedded portraits.
 */
export async function exportVisualCvToDocx(
  cv: CVDocument,
  opts: { userId?: string } = {},
): Promise<Buffer> {
  const ctx = createCvExportContext(cv);
  const design = cv.designConfig;
  const baseTheme = createDocxTheme(design);
  const plan = resolveVisualLayoutPlan(design);
  const mainTheme = plan.mainFillHex ? createInvertedDocxTheme(baseTheme, plan.mainFillHex) : baseTheme;

  const pageWidthTwips = mmToTwips(design.paperSize.widthMm);
  const usableWidthTwips = Math.max(
    4000,
    pageWidthTwips - mmToTwips(design.layout.marginsMm.left + design.layout.marginsMm.right),
  );

  const photoRun = await resolveDocxProfileImage({
    profile: ctx.profile,
    photoSettings: design.photoSettings,
    userId: opts.userId,
  });

  const children: DocxSectionChild[] = [];
  if (!plan.isTwoColumn || plan.hasTopBanner) {
    const bannerTheme = plan.bannerFillHex
      ? createInvertedDocxTheme(baseTheme, plan.bannerFillHex)
      : mainTheme;
    const identityNodes = buildDocxIdentityHeader({
      ctx,
      fallbackTitle: cv.title,
      theme: bannerTheme,
      photoRun,
      includeContacts: true,
      stackedContacts: false,
      centered: design.typography.alignment === 'center',
    });

    if (plan.bannerFillHex) {
      children.push(
        createLayoutTable({
          columnWidthsTwips: [usableWidthTwips],
          rows: [
            new TableRow({
              children: [
                createShadedCell({
                  widthTwips: usableWidthTwips,
                  fillHex: plan.bannerFillHex,
                  paddingTwips: { top: 200, bottom: 200, left: 240, right: 240 },
                  children: identityNodes,
                }),
              ],
            }),
          ],
        }),
      );
      children.push(new Paragraph({ spacing: { after: 100 }, text: '' }));
    } else {
      children.push(...identityNodes);
    }
  }

  if (!plan.isTwoColumn) {
    const { mainKeys, customMain } = partitionSectionsForLayout(design, false);
    const orderedKeys = [...mainKeys, ...customMain.map((sec) => `custom:${sec.id}`)];
    if (plan.mainFillHex) {
      const bodyNodes: DocxSectionChild[] = [];
      renderVisualDocxSections(orderedKeys, ctx, mainTheme, usableWidthTwips - 240, bodyNodes);
      children.push(
        createLayoutTable({
          columnWidthsTwips: [usableWidthTwips],
          rows: [
            new TableRow({
              children: [createShadedCell({ widthTwips: usableWidthTwips, fillHex: plan.mainFillHex, children: bodyNodes })],
            }),
          ],
        }),
      );
    } else {
      renderVisualDocxSections(orderedKeys, ctx, mainTheme, usableWidthTwips, children);
    }
    return packDocxDocument(children, design.paperSize, design.layout.marginsMm, { titlePage: true });
  }

  const { mainKeys, sidebarKeys, customMain, customSidebar } = partitionSectionsForLayout(design, true);
  const gapTwips = plan.sidebarFillHex || plan.mainFillHex ? 0 : 240;
  const sidebarWidthTwips = Math.round(((usableWidthTwips - gapTwips) * plan.sidebarPercent) / 100);
  const mainWidthTwips = Math.max(3000, usableWidthTwips - gapTwips - sidebarWidthTwips);
  const sideTheme = plan.sidebarFillHex ? createInvertedDocxTheme(baseTheme, plan.sidebarFillHex) : mainTheme;

  const sideNodes: DocxSectionChild[] = [];
  if (!plan.hasTopBanner) {
    sideNodes.push(
      ...buildDocxIdentityHeader({
        ctx,
        fallbackTitle: cv.title,
        theme: sideTheme,
        photoRun,
        includeContacts: true,
        stackedContacts: true,
      }),
    );
  } else {
    const sideContacts = buildDocxContactChildren(ctx, sideTheme, { stacked: true });
    if (sideContacts.length > 0) {
      sideNodes.push(makeSectionTitleParagraph(sideTheme, getCvMicroLabels(ctx.locale).contactDetailsLabel));
      sideNodes.push(...sideContacts);
    }
  }
  renderVisualDocxSections([...sidebarKeys, ...customSidebar.map((sec) => `custom:${sec.id}`)], ctx, sideTheme, sidebarWidthTwips - 280, sideNodes);

  const mainNodes: DocxSectionChild[] = [];
  renderVisualDocxSections([...mainKeys, ...customMain.map((sec) => `custom:${sec.id}`)], ctx, mainTheme, mainWidthTwips - 240, mainNodes);

  const sideCell = createShadedCell({
    widthTwips: sidebarWidthTwips,
    fillHex: plan.sidebarFillHex,
    paddingTwips: { top: 180, bottom: 180, left: 200, right: 200 },
    children: sideNodes,
  });
  const mainCell = createShadedCell({
    widthTwips: mainWidthTwips,
    fillHex: plan.mainFillHex,
    paddingTwips: { top: 180, bottom: 180, left: 220, right: 160 },
    children: mainNodes,
  });

  const cols =
    plan.sidebarSide === 'right'
      ? gapTwips > 0
        ? [mainWidthTwips, gapTwips, sidebarWidthTwips]
        : [mainWidthTwips, sidebarWidthTwips]
      : gapTwips > 0
        ? [sidebarWidthTwips, gapTwips, mainWidthTwips]
        : [sidebarWidthTwips, mainWidthTwips];

  const cells =
    plan.sidebarSide === 'right'
      ? gapTwips > 0
        ? [mainCell, createShadedCell({ widthTwips: gapTwips, children: [] }), sideCell]
        : [mainCell, sideCell]
      : gapTwips > 0
        ? [sideCell, createShadedCell({ widthTwips: gapTwips, children: [] }), mainCell]
        : [sideCell, mainCell];

  children.push(createLayoutTable({ columnWidthsTwips: cols, rows: [new TableRow({ children: cells })] }));
  return packDocxDocument(children, design.paperSize, design.layout.marginsMm, { titlePage: true });
}
