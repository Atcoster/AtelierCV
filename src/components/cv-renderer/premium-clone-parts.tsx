import * as React from 'react';
import type { CVColorConfig, KeyAchievementItem, LanguageItem, SkillItem } from '@/types';
import { getLocalizedProficiency } from '@/lib/i18n/cv-labels';
import type { AppLocale } from '@/lib/i18n/locales';
import { CVContactIcon, inferContactIconType } from './cv-icons';
import type { ContactEntry } from './renderer-utils';

const RESET_LIST: React.CSSProperties = { margin: 0, padding: 0, listStyle: 'none' };
const WRAP_TEXT: React.CSSProperties = { flex: 1, minWidth: 0, overflowWrap: 'break-word', wordBreak: 'break-word' };
const LINK_STYLE: React.CSSProperties = { color: 'inherit', textDecoration: 'none', overflowWrap: 'anywhere', wordBreak: 'break-word', minWidth: 0 };

export function CloneArrowBullet({ color, size = 8.5 }: { color: string; size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '11px', height: '1.35em', flexShrink: 0 }}
    >
      <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
        <path d="M1 1.5 L11 6 L1 10.5 L3.6 6 Z" fill={color} />
      </svg>
    </span>
  );
}

function CloneArrowRow({
  bulletColor,
  textColor,
  avoidBreak = false,
  children,
}: {
  bulletColor: string;
  textColor: string;
  avoidBreak?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li
      className={avoidBreak ? 'print-avoid-break' : undefined}
      style={{ display: 'flex', alignItems: 'flex-start', gap: '7px', color: textColor, minWidth: 0 }}
    >
      <CloneArrowBullet color={bulletColor} size={8} />
      <div style={WRAP_TEXT}>{children}</div>
    </li>
  );
}

export function CloneBulletList(props: { items: string[]; color: string; bulletColor: string; lineHeight: number }) {
  if (props.items.length === 0) return null;
  return (
    <ul style={{ ...RESET_LIST, marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '3px', lineHeight: props.lineHeight }}>
      {props.items.map((bullet, idx) => (
        <CloneArrowRow key={idx} bulletColor={props.bulletColor} textColor={props.color}>
          {bullet}
        </CloneArrowRow>
      ))}
    </ul>
  );
}

export function CloneContactList(props: {
  contacts: ContactEntry[];
  accentColor: string;
  textColor: string;
  isPrint: boolean;
  isInteractive: boolean;
  showIcons: boolean;
  fontSizePt: number;
}) {
  if (props.contacts.length === 0) return null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: `${Math.max(7.8, props.fontSizePt)}pt`, color: props.textColor, minWidth: 0 }}>
      {props.contacts.map((item) => {
        const iconType = inferContactIconType(item.key, item.label);
        const valueNode =
          item.href && !props.isInteractive && !props.isPrint ? (
            <a href={item.href} style={LINK_STYLE}>{item.label}</a>
          ) : (
            <span style={{ overflowWrap: 'anywhere', wordBreak: 'break-word', minWidth: 0 }}>{item.label}</span>
          );
        return (
          <div key={item.key} style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            {props.showIcons && (
              <CVContactIcon type={iconType} iconStyle="minimal" accentColor={props.accentColor} tintColor="transparent" inverse={false} size="sm" />
            )}
            <div style={{ minWidth: 0, lineHeight: 1.3 }}>{valueNode}</div>
          </div>
        );
      })}
    </div>
  );
}

export function CloneSkillsList(props: {
  skills: SkillItem[];
  colors: CVColorConfig;
  bulletColor: string;
  isSidebar: boolean;
  fontSizePt: number;
}) {
  if (props.skills.length === 0) return null;
  return (
    <ul
      style={{
        ...RESET_LIST,
        display: 'grid',
        gridTemplateColumns: !props.isSidebar && props.skills.length > 4 ? 'repeat(2, minmax(0, 1fr))' : '1fr',
        gap: '5px 14px',
        fontSize: `${Math.max(7.8, props.fontSizePt * 0.92)}pt`,
      }}
    >
      {props.skills.map((sk) => (
        <CloneArrowRow key={sk.id} bulletColor={props.bulletColor} textColor={props.colors.body}>
          {sk.name}
        </CloneArrowRow>
      ))}
    </ul>
  );
}

export function CloneLanguagesList(props: {
  languages: LanguageItem[];
  colors: CVColorConfig;
  bulletColor: string;
  docLocale: AppLocale;
  isSidebar: boolean;
}) {
  if (props.languages.length === 0) return null;
  return (
    <ul
      style={{
        ...RESET_LIST,
        display: 'grid',
        gridTemplateColumns: !props.isSidebar && props.languages.length > 3 ? 'repeat(2, minmax(0, 1fr))' : '1fr',
        gap: '5px 14px',
      }}
    >
      {props.languages.map((lang) => {
        const level = lang.cefrLevel || getLocalizedProficiency(lang.proficiency, props.docLocale);
        return (
          <CloneArrowRow key={lang.id} bulletColor={props.bulletColor} textColor={props.colors.body}>
            <span style={{ fontWeight: 500, color: props.colors.headings }}>{lang.language}</span>
            {level && <span style={{ color: props.colors.muted }}> — {level}</span>}
          </CloneArrowRow>
        );
      })}
    </ul>
  );
}

export function CloneAchievementsList(props: {
  items: KeyAchievementItem[];
  colors: CVColorConfig;
  bulletColor: string;
  avoidBreak: boolean;
  lineHeight: number;
  fontSizePt: number;
}) {
  if (props.items.length === 0) return null;
  return (
    <ul style={{ ...RESET_LIST, display: 'flex', flexDirection: 'column', gap: '7px', fontSize: `${Math.max(7.8, props.fontSizePt * 0.9)}pt`, lineHeight: props.lineHeight }}>
      {props.items.map((item) => (
        <CloneArrowRow key={item.id} bulletColor={props.bulletColor} textColor={props.colors.body} avoidBreak={props.avoidBreak}>
          <span style={{ fontWeight: item.description.trim() ? 600 : 400, color: props.colors.headings }}>{item.title}</span>
          {item.metric.trim() && <span style={{ color: props.colors.muted }}> ({item.metric.trim()})</span>}
          {item.description.trim() && <div style={{ marginTop: '1px', color: props.colors.body }}>{item.description.trim()}</div>}
        </CloneArrowRow>
      ))}
    </ul>
  );
}
