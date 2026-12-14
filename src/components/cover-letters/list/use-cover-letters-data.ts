import * as React from 'react';
import type {
  CoverLetter,
  CustomCoverLetterTemplate,
  CVDocument,
  JobAnalysis,
} from '@/types';
import { useI18n } from '@/lib/i18n';
import {
  getLocalizedCoverLetterLayoutLabel,
  getLocalizedCoverLetterToneLabel,
  type CoverLetterTemplate,
} from '@/lib/templates/cover-letter-templates';
import { mergeCoverLetterTemplates } from '../shared/cover-letter-helpers';
import type { CoverLettersTab, LayoutFilterValue } from './types';

/**
 * Loads cover letters, CVs, job analyses, and custom templates, and derives filtered views.
 */
export function useCoverLettersData() {
  const { locale, t } = useI18n();

  const [letters, setLetters] = React.useState<CoverLetter[]>([]);
  const [cvs, setCvs] = React.useState<CVDocument[]>([]);
  const [analyses, setAnalyses] = React.useState<JobAnalysis[]>([]);
  const [customTemplates, setCustomTemplates] = React.useState<CustomCoverLetterTemplate[]>([]);

  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [activeTab, setActiveTab] = React.useState<CoverLettersTab>('letters');
  const defaultTabAppliedRef = React.useRef(false);

  const [searchQuery, setSearchQuery] = React.useState('');
  const [templateSearch, setTemplateSearch] = React.useState('');
  const [layoutFilter, setLayoutFilter] = React.useState<LayoutFilterValue>('all');

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [lettersRes, cvsRes, analysesRes, templatesRes] = await Promise.all([
        fetch('/api/cover-letters'),
        fetch('/api/cvs'),
        fetch('/api/analyses'),
        fetch('/api/cover-letters/templates'),
      ]);
      if (!lettersRes.ok) {
        const err = (await lettersRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || t('coverLetters.loadErrorFallback'));
      }

      const lettersJson = (await lettersRes.json()) as
        | { coverLetters?: CoverLetter[] }
        | CoverLetter[];
      const loadedLetters = Array.isArray(lettersJson)
        ? lettersJson
        : (lettersJson.coverLetters ?? []);
      setLetters(loadedLetters);

      if (!defaultTabAppliedRef.current) {
        defaultTabAppliedRef.current = true;
        const tabParam =
          typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search).get('tab')
            : null;
        if (tabParam === 'letters' || tabParam === 'templates') {
          setActiveTab(tabParam);
        } else {
          setActiveTab(loadedLetters.length > 0 ? 'letters' : 'templates');
        }
      }

      if (cvsRes.ok) {
        const cvsJson = (await cvsRes.json()) as { cvs?: CVDocument[] } | CVDocument[];
        setCvs(Array.isArray(cvsJson) ? cvsJson : (cvsJson.cvs ?? []));
      }
      if (analysesRes.ok) {
        const analysesJson = (await analysesRes.json()) as
          | { analyses?: JobAnalysis[] }
          | JobAnalysis[];
        setAnalyses(Array.isArray(analysesJson) ? analysesJson : (analysesJson.analyses ?? []));
      }
      if (templatesRes.ok) {
        const tplJson = (await templatesRes.json()) as {
          custom?: CustomCoverLetterTemplate[];
        };
        setCustomTemplates(tplJson.custom ?? []);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : t('coverLetters.loadErrorFallback'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const cvMap = React.useMemo(() => new Map(cvs.map((c) => [c.id, c])), [cvs]);

  const allTemplates = React.useMemo<CoverLetterTemplate[]>(
    () => mergeCoverLetterTemplates(customTemplates, locale),
    [customTemplates, locale],
  );

  const filteredTemplates = React.useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    return allTemplates.filter((tpl) => {
      if (layoutFilter === 'custom' && !tpl.isCustom) return false;
      if (layoutFilter !== 'all' && layoutFilter !== 'custom' && tpl.layoutStyle !== layoutFilter) {
        return false;
      }
      if (!q) return true;
      const layoutLabel = getLocalizedCoverLetterLayoutLabel(tpl.layoutStyle, locale).toLowerCase();
      const toneLabel = getLocalizedCoverLetterToneLabel(tpl.tone, locale).toLowerCase();
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.bestFor.toLowerCase().includes(q) ||
        layoutLabel.includes(q) ||
        toneLabel.includes(q)
      );
    });
  }, [allTemplates, layoutFilter, templateSearch, locale]);

  const filteredLetters = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return letters;
    return letters.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.companyName.toLowerCase().includes(q) ||
        l.roleTitle.toLowerCase().includes(q),
    );
  }, [letters, searchQuery]);

  return {
    letters,
    setLetters,
    cvs,
    analyses,
    setAnalyses,
    customTemplates,
    setCustomTemplates,
    loading,
    loadError,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    templateSearch,
    setTemplateSearch,
    layoutFilter,
    setLayoutFilter,
    cvMap,
    allTemplates,
    filteredTemplates,
    filteredLetters,
    loadAll,
  };
}
