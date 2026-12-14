import { SlidersHorizontal } from 'lucide-react';
import { CVContactIcon, inferContactIconType } from '../cv-icons';
import { renderTitleForSection } from '../premium-parts';
import { proficiencyToLevel } from '../sections/skills-meters';
import { PremiumWrappedSection } from './contact-block';
import type { PremiumVariantContext } from './types';

export function ComposableBannerSkills({
  ctx,
  bannerInk,
  barBg,
  barInk,
}: {
  ctx: PremiumVariantContext;
  bannerInk: string;
  barBg: string;
  barInk: string;
}) {
  const { profile, design, docLocale, headingFamily, visibility } = ctx;
  const visibleSkills = profile.skills.slice(0, 8);
  if (visibleSkills.length === 0) return null;
  const fontSizePt = design.typography.fontSizePt;

  return (
    <PremiumWrappedSection ctx={ctx} sectionKey="skills" label={renderTitleForSection('skills', docLocale)}>
      <div style={{ marginTop: '3px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: barBg, color: barInk, padding: '5px 11px', marginBottom: '8px' }}>
          <SlidersHorizontal width={13} height={13} strokeWidth={2} aria-hidden="true" />
          <h2 style={{ margin: 0, fontFamily: headingFamily, fontSize: `${Math.max(8, fontSizePt * 0.9)}pt`, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: barInk }}>
            {renderTitleForSection('skills', docLocale)}:
          </h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '6px 18px' }}>
          {visibleSkills.map((sk) => {
            const pct = Math.min(92, Math.max(28, Math.round((proficiencyToLevel(sk.proficiency) / 5) * 100)));
            return (
              <div key={sk.id} data-cv-block="true" style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 }}>
                <span style={{ fontSize: `${Math.max(7.1, fontSizePt * 0.78)}pt`, fontWeight: 500, color: bannerInk, lineHeight: 1.2, overflowWrap: 'break-word' }}>{sk.name}</span>
                {visibility.showSkillMeters && (
                  <div style={{ position: 'relative', height: '2.5px', width: '100%', backgroundColor: bannerInk === '#FFFFFF' ? 'rgba(255,255,255,0.40)' : 'rgba(24,22,19,0.22)' }}>
                    <div style={{ height: '100%', width: `${pct}%`, backgroundColor: barBg }} />
                    <span aria-hidden="true" style={{ position: 'absolute', left: `${pct}%`, top: '50%', transform: 'translate(-50%, -50%)', width: '2.5px', height: '8.5px', backgroundColor: barBg }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </PremiumWrappedSection>
  );
}

function resolveContactMicroLabel(
  iconType: ReturnType<typeof inferContactIconType>,
  contacts: PremiumVariantContext['docLabels']['contacts'],
): string {
  if (iconType === 'phone') return contacts.phone;
  if (iconType === 'email') return contacts.email;
  if (iconType === 'linkedin') return contacts.linkedin;
  if (iconType === 'github') return contacts.github;
  if (iconType === 'website') return contacts.website;
  return contacts.location;
}

export function ComposableBannerContactStrip({
  ctx,
  bannerBg,
  stripBg,
  stripInk,
}: {
  ctx: PremiumVariantContext;
  bannerBg: string;
  stripBg: string;
  stripInk: string;
}) {
  const { contacts, design, docLabels, isInteractive, isPrint } = ctx;
  const visibleContacts = contacts.slice(0, 4);
  if (visibleContacts.length === 0) return null;
  const fontSizePt = design.typography.fontSizePt;
  const subLabelColor = stripInk === '#FFFFFF' ? 'rgba(255,255,255,0.84)' : 'rgba(24,22,19,0.72)';

  return (
    <PremiumWrappedSection ctx={ctx} sectionKey="personalDetails" label={docLabels.micro.contactDetailsLabel}>
      <div
        style={{
          backgroundColor: stripBg,
          color: stripInk,
          padding: `8px ${ctx.marginRightPx}px 8px ${ctx.marginLeftPx}px`,
          display: 'grid',
          gridTemplateColumns: `repeat(${visibleContacts.length}, minmax(0, 1fr))`,
          gap: '12px',
          alignItems: 'center',
        }}
      >
        {visibleContacts.map((item) => {
          const iconType = inferContactIconType(item.key, item.label);
          return (
            <div key={item.key} style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
              <CVContactIcon type={iconType} iconStyle="filled-badge" accentColor={bannerBg} tintColor="#FFFFFF" inverse={false} size="sm" />
              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, lineHeight: 1.18 }}>
                <span style={{ fontSize: `${Math.max(6.0, fontSizePt * 0.65)}pt`, fontWeight: 500, color: subLabelColor }}>
                  {resolveContactMicroLabel(iconType, docLabels.contacts)}:
                </span>
                {item.href && !isInteractive && !isPrint ? (
                  <a href={item.href} style={{ color: stripInk, textDecoration: 'none', fontSize: `${Math.max(6.8, fontSizePt * 0.74)}pt`, fontWeight: 500, overflowWrap: 'anywhere', minWidth: 0 }}>{item.label}</a>
                ) : (
                  <span style={{ color: stripInk, fontSize: `${Math.max(6.8, fontSizePt * 0.74)}pt`, fontWeight: 500, overflowWrap: 'anywhere', minWidth: 0 }}>{item.label}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </PremiumWrappedSection>
  );
}
