import * as React from 'react';
import type { CareerProfile, CVDesignConfig, CustomHtmlTemplate } from '@/types';
import { resolveCvFontFamily } from '@/lib/fonts';
import { compileCustomTemplateToAst } from '@/lib/templates/html-template/compiler';
import { scopeCustomTemplateCss } from '@/lib/templates/html-template/css-scoper';
import type { SafeHtmlNode } from '@/lib/templates/html-template/sanitizer';

function toReactProps(
  attrs: Record<string, string>,
  key: string,
  onSelectSection?: (sectionKey: string) => void,
): Record<string, unknown> {
  const props: Record<string, unknown> = { key };
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') props.className = v;
    else if (k === 'colspan') props.colSpan = Number(v);
    else if (k === 'rowspan') props.rowSpan = Number(v);
    else props[k] = v;
  }
  const sectionKey = attrs['data-cv-section'];
  if (sectionKey && onSelectSection) {
    props.role = 'button';
    props.tabIndex = 0;
    props.onClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      onSelectSection(sectionKey);
    };
    props.onKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        onSelectSection(sectionKey);
      }
    };
  }
  return props;
}

function renderSafeNode(
  node: SafeHtmlNode,
  pathKey: string,
  onSelectSection?: (sectionKey: string) => void,
): React.ReactNode {
  if (node.kind === 'text') return node.text;
  const props = toReactProps(node.attrs, pathKey, onSelectSection);
  const voidTag = node.tag === 'br' || node.tag === 'hr' || node.tag === 'img';
  if (voidTag) return React.createElement(node.tag, props);
  const children = node.children.map((child, idx) =>
    renderSafeNode(child, `${pathKey}.${idx}`, onSelectSection),
  );
  return React.createElement(node.tag, props, ...children);
}

export function buildCustomTemplateCssVars(design: CVDesignConfig): Record<string, string> {
  return {
    '--cv-primary': design.colors.primary,
    '--cv-secondary': design.colors.secondary,
    '--cv-accent': design.colors.accent,
    '--cv-bg': design.colors.background,
    '--cv-surface': design.colors.surface,
    '--cv-headings': design.colors.headings,
    '--cv-text': design.colors.body,
    '--cv-muted': design.colors.muted,
    '--cv-border': design.colors.borders,
    '--cv-divider': design.colors.dividers,
    '--cv-font-heading': resolveCvFontFamily(design.typography.headingFont),
    '--cv-font-body': resolveCvFontFamily(design.typography.bodyFont),
    '--cv-font-size': `${design.typography.fontSizePt}pt`,
  };
}

export interface CustomHtmlRendererProps {
  profile: CareerProfile;
  design: CVDesignConfig;
  template: CustomHtmlTemplate;
  onSelectSection?: (sectionKey: string) => void;
  scopeId?: string;
}

/** Renders a sandboxed CustomHtmlTemplate purely as React elements (never dangerouslySetInnerHTML). */
export function CustomHtmlRenderer({
  profile,
  design,
  template,
  onSelectSection,
  scopeId = 'sheet-preview',
}: CustomHtmlRendererProps) {
  const safeNodes = React.useMemo(
    () => compileCustomTemplateToAst(template.html, profile, design),
    [template.html, profile, design],
  );
  const scopedCss = React.useMemo(
    () => scopeCustomTemplateCss(template.css, scopeId),
    [template.css, scopeId],
  );
  const cssVars = React.useMemo(
    () => buildCustomTemplateCssVars(design) as React.CSSProperties,
    [design],
  );

  return (
    <div
      className="cv-custom-scope"
      data-cv-scope={scopeId}
      style={{
        ...cssVars,
        width: '100%',
        minHeight: '100%',
        boxSizing: 'border-box',
      }}
    >
      {scopedCss ? <style>{scopedCss}</style> : null}
      {safeNodes.map((node, idx) =>
        renderSafeNode(node, `n-${idx}`, onSelectSection),
      )}
    </div>
  );
}
