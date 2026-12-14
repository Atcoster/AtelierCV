import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import {
  SUPPORTED_LOCALES,
  getLocalizedCoverLetterDefaults,
  getLocalizedCvDocumentLabels,
  getLocalizedPageOfLabel,
  getLocalizedSectionTitle,
  type AppLocale,
} from '@/lib/i18n';
import { getMessages, translateMessage } from '@/lib/i18n/messages';
import { CV_COLOR_PALETTES, TEMPLATES } from '@/lib/templates';
import { getLocalizedSampleProfile } from '@/lib/templates/sample-profile';

const LOCALES_ROOT = path.resolve(process.cwd(), 'src/lib/i18n/locales');
const DOMAIN_FILES = [
  'common',
  'documents',
  'editor',
  'coverLetters',
  'onboardingProfile',
  'studioTemplates',
] as const;

const REQUIRED_NAMESPACES = [
  'common',
  'nav',
  'landing',
  'auth',
  'errors',
  'aiBrain',
  'cvDocument',
  'coverLetterDocument',
  'coverLetters',
  'coverLetterTemplates',
  'editor',
  'checker',
  'photoStudio',
  'create',
  'profile',
  'dashboard',
  'cvs',
  'templates',
  'applications',
  'tools',
  'settings',
] as const;

const NON_EN_LOCALES: AppLocale[] = ['es', 'nl', 'de', 'fr'];

interface LeafEntry {
  path: string;
  value: unknown;
}

function collectLeaves(node: unknown, prefix = '', out: LeafEntry[] = []): LeafEntry[] {
  if (node !== null && typeof node === 'object' && !Array.isArray(node)) {
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      const nextPath = prefix ? `${prefix}.${key}` : key;
      collectLeaves(value, nextPath, out);
    }
    return out;
  }
  out.push({ path: prefix, value: node });
  return out;
}

function extractPlaceholders(template: string): string[] {
  const matches = template.match(/\{[a-zA-Z0-9_]+\}/g) ?? [];
  return [...new Set(matches)].sort();
}

function walkSourceFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkSourceFiles(full, out);
    } else if (/\.(tsx|ts)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe('i18n Completeness & 5-Locale JSON Integrity', () => {
  it('parses all 30 modular JSON locale files cleanly with non-empty string leaves and zero arrays', () => {
    expect(SUPPORTED_LOCALES).toHaveLength(5);
    expect(DOMAIN_FILES).toHaveLength(6);

    let fileCount = 0;
    for (const locale of SUPPORTED_LOCALES) {
      for (const domain of DOMAIN_FILES) {
        const filePath = path.join(LOCALES_ROOT, locale, `${domain}.json`);
        expect(fs.existsSync(filePath), `Missing locale JSON file: ${filePath}`).toBe(true);

        const raw = fs.readFileSync(filePath, 'utf8');
        let parsed: unknown;
        expect(() => {
          parsed = JSON.parse(raw);
        }, `Invalid JSON in ${locale}/${domain}.json`).not.toThrow();

        expect(
          parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed),
          `${locale}/${domain}.json must export a top-level JSON object`,
        ).toBe(true);

        const leaves = collectLeaves(parsed);
        expect(
          leaves.length,
          `${locale}/${domain}.json must contain at least one leaf key`,
        ).toBeGreaterThan(0);

        for (const leaf of leaves) {
          expect(
            typeof leaf.value,
            `Expected pure string leaf (no arrays/numbers/booleans) at ${locale}/${domain}.json -> ${leaf.path}`,
          ).toBe('string');
          expect(
            (leaf.value as string).trim().length,
            `Empty string leaf at ${locale}/${domain}.json -> ${leaf.path}`,
          ).toBeGreaterThan(0);
        }

        fileCount += 1;
      }
    }

    expect(fileCount).toBe(30);
  });

  it('maintains 100% bidirectional leaf key parity across en, es, nl, de, fr for every domain file and merged catalog', () => {
    for (const domain of DOMAIN_FILES) {
      const enPath = path.join(LOCALES_ROOT, 'en', `${domain}.json`);
      const enLeaves = collectLeaves(JSON.parse(fs.readFileSync(enPath, 'utf8')));
      const enKeys = enLeaves.map((entry) => entry.path).sort();

      for (const locale of NON_EN_LOCALES) {
        const locPath = path.join(LOCALES_ROOT, locale, `${domain}.json`);
        const locLeaves = collectLeaves(JSON.parse(fs.readFileSync(locPath, 'utf8')));
        const locKeys = locLeaves.map((entry) => entry.path).sort();

        expect(
          locKeys,
          `Key parity mismatch between en/${domain}.json and ${locale}/${domain}.json`,
        ).toEqual(enKeys);
      }
    }

    const enMergedKeys = collectLeaves(getMessages('en'))
      .map((entry) => entry.path)
      .sort();
    expect(enMergedKeys.length).toBeGreaterThan(2000);

    for (const locale of NON_EN_LOCALES) {
      const locMergedKeys = collectLeaves(getMessages(locale))
        .map((entry) => entry.path)
        .sort();
      expect(locMergedKeys, `Merged catalog key parity mismatch for "${locale}"`).toEqual(
        enMergedKeys,
      );
    }
  });

  it('enforces exact {placeholder} token parity across all 5 locales for every leaf key', () => {
    const enLeaves = new Map(
      collectLeaves(getMessages('en')).map((entry) => [entry.path, entry.value as string]),
    );

    let verifiedPlaceholderKeys = 0;

    for (const locale of NON_EN_LOCALES) {
      const locLeaves = new Map(
        collectLeaves(getMessages(locale)).map((entry) => [entry.path, entry.value as string]),
      );

      for (const [key, enText] of enLeaves) {
        const enTokens = extractPlaceholders(enText);
        const locText = locLeaves.get(key) ?? '';
        const locTokens = extractPlaceholders(locText);

        if (enTokens.length > 0 && locale === 'es') {
          verifiedPlaceholderKeys += 1;
        }

        expect(
          locTokens,
          `Placeholder mismatch at ${locale}.${key}: expected ${JSON.stringify(enTokens)}, got ${JSON.stringify(locTokens)}`,
        ).toEqual(enTokens);
      }
    }

    expect(verifiedPlaceholderKeys).toBeGreaterThan(25);
  });

  it('resolves keys via getMessages(locale) and translateMessage across all 21 namespaces', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const catalog = getMessages(locale);

      for (const ns of REQUIRED_NAMESPACES) {
        const nsObj = (catalog as Record<string, unknown>)[ns];
        expect(
          nsObj !== null && typeof nsObj === 'object' && !Array.isArray(nsObj),
          `Missing namespace "${ns}" in getMessages('${locale}')`,
        ).toBe(true);

        const nsLeaves = collectLeaves(nsObj, ns);
        expect(
          nsLeaves.length,
          `Namespace "${ns}" in "${locale}" has no leaf keys`,
        ).toBeGreaterThan(0);

        // Verify translateMessage resolves the first and last leaf of every namespace
        for (const sampleLeaf of [nsLeaves[0]!, nsLeaves[nsLeaves.length - 1]!]) {
          const resolved = translateMessage(catalog, sampleLeaf.path);
          expect(resolved).toBe(sampleLeaf.value);
          expect(resolved).not.toBe(sampleLeaf.path);
        }
      }

      // Verify placeholder interpolation via translateMessage
      const pageLabel = translateMessage(catalog, 'cvDocument.pageOf', {
        current: 2,
        total: 3,
      });
      expect(pageLabel).toContain('2');
      expect(pageLabel).toContain('3');
      expect(pageLabel).not.toContain('{current}');
      expect(pageLabel).not.toContain('{total}');
    }
  });

  it('returns genuinely localized non-English strings from document & sample profile helpers for es, nl, de, fr', () => {
    const enWorkTitle = getLocalizedSectionTitle('workExperience', 'en');
    const enSkillsTitle = getLocalizedSectionTitle('skills', 'en');
    const enSummaryTitle = getLocalizedSectionTitle('summary', 'en');
    const enCoverDefaults = getLocalizedCoverLetterDefaults('en');
    const enPageLabel = getLocalizedPageOfLabel(1, 2, 'en');
    const enDocLabels = getLocalizedCvDocumentLabels('en');
    const enSample = getLocalizedSampleProfile('en');

    expect(enPageLabel).toBe('Page 1 of 2');

    for (const locale of NON_EN_LOCALES) {
      // Section titles
      expect(getLocalizedSectionTitle('workExperience', locale)).not.toBe(enWorkTitle);
      expect(getLocalizedSectionTitle('summary', locale)).not.toBe(enSummaryTitle);
      expect(getLocalizedSectionTitle('skills', locale).trim().length).toBeGreaterThan(0);
      expect(enSkillsTitle.trim().length).toBeGreaterThan(0);

      // Cover letter document defaults
      const clDefaults = getLocalizedCoverLetterDefaults(locale);
      expect(clDefaults.recipientTitle).not.toBe(enCoverDefaults.recipientTitle);
      expect(clDefaults.salutation).not.toBe(enCoverDefaults.salutation);
      expect(clDefaults.signOff).not.toBe(enCoverDefaults.signOff);
      expect(clDefaults.placeholderOpening).not.toBe(enCoverDefaults.placeholderOpening);
      expect(clDefaults.placeholderBody).not.toBe(enCoverDefaults.placeholderBody);

      // Page of label
      const pageOf = getLocalizedPageOfLabel(1, 2, locale);
      expect(pageOf).toContain('1');
      expect(pageOf).toContain('2');
      expect(pageOf).not.toBe(enPageLabel);

      // CV document micro-labels
      const docLabels = getLocalizedCvDocumentLabels(locale);
      expect(docLabels.present).not.toBe(enDocLabels.present);
      expect(docLabels.yourName).not.toBe(enDocLabels.yourName);

      // Sample profile showcase data
      const sample = getLocalizedSampleProfile(locale);
      expect(sample.headline).not.toBe(enSample.headline);
      expect(sample.summary).not.toBe(enSample.summary);
      expect(sample.workExperience[0]?.summary).not.toBe(enSample.workExperience[0]?.summary);
      expect(sample.workExperience[0]?.highlights[0]).not.toBe(
        enSample.workExperience[0]?.highlights[0],
      );
      expect(sample.education[0]?.fieldOfStudy).not.toBe(enSample.education[0]?.fieldOfStudy);
      expect(sample.projects[0]?.summary).not.toBe(enSample.projects[0]?.summary);
      expect(sample.recommendations[0]?.quote).not.toBe(enSample.recommendations[0]?.quote);
      expect(sample.additionalSections[0]?.title).not.toBe(
        enSample.additionalSections[0]?.title,
      );
    }
  });

  it('verifies every static t(...) key referenced in src/components, src/pages, and src/contexts exists in the merged catalog', () => {
    const enLeafSet = new Set(collectLeaves(getMessages('en')).map((entry) => entry.path));
    const sourceFiles = [
      ...walkSourceFiles(path.resolve(process.cwd(), 'src/components')),
      ...walkSourceFiles(path.resolve(process.cwd(), 'src/pages')),
      ...walkSourceFiles(path.resolve(process.cwd(), 'src/contexts')),
    ];

    const missingRefs: string[] = [];
    const tCallRegex = /(?<![a-zA-Z0-9_.$])t\(\s*(['"])([a-zA-Z0-9_.-]+)\1/g;

    for (const filePath of sourceFiles) {
      const rel = path.relative(process.cwd(), filePath).replace(/\\/g, '/');
      const lines = fs.readFileSync(filePath, 'utf8').split('\n');
      lines.forEach((line, index) => {
        let match: RegExpExecArray | null;
        while ((match = tCallRegex.exec(line)) !== null) {
          const key = match[2]!;
          if (!key.includes('.')) continue;
          if (!enLeafSet.has(key)) {
            missingRefs.push(`${rel}:${index + 1} -> t('${key}')`);
          }
        }
      });
    }

    expect(missingRefs, `Missing i18n keys referenced in TSX:\n${missingRefs.join('\n')}`).toEqual(
      [],
    );
  });

  it('provides localized taglines for every built-in template and names for every color palette in all 5 locales', () => {
    const enTaglines = getMessages('en').templates.taglines as Record<string, string>;

    for (const loc of SUPPORTED_LOCALES) {
      const msg = getMessages(loc);
      const taglines = msg.templates.taglines as Record<string, string>;
      const paletteNames = msg.templates.paletteNames as Record<string, string>;

      for (const tpl of TEMPLATES) {
        expect(taglines[tpl.id], `Missing tagline for ${tpl.id} in ${loc}`).toBeTruthy();
        if (loc !== 'en') {
          expect(taglines[tpl.id], `Untranslated tagline for ${tpl.id} in ${loc}`).not.toBe(
            enTaglines[tpl.id],
          );
        }
      }

      for (const pal of CV_COLOR_PALETTES) {
        expect(paletteNames[pal.id], `Missing paletteName for ${pal.id} in ${loc}`).toBeTruthy();
      }
    }
  });
});
