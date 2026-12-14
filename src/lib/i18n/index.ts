export {
  AppLocaleSchema,
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  LOCALE_META,
  LOCALE_STORAGE_KEY,
  SUPPORTED_LOCALES,
  normalizeLocale,
  parseAcceptLanguageHeader,
  type AppLocale,
  type LocaleMeta,
} from './locales';

export {
  getCachedMessages,
  loadMessagesForLocale,
  translateClientMessage,
  type Messages,
} from './messages/loader';

export {
  formatLocalizedCvDate,
  formatLocalizedDateRange,
  getLocalizedCoverLetterDefaults,
  getLocalizedCvDocumentLabels,
  getLocalizedPageOfLabel,
  getLocalizedProficiency,
  getLocalizedSectionTitle,
  getPresentLabel,
  getVerifiedBadgeLabel,
  type CoverLetterDocumentLabels,
  type CvDocumentLabels,
  type LocalizedCoverLetterDefaults,
} from './cv-labels';

export {
  I18nProvider,
  useI18n,
  type I18nContextValue,
  type I18nProviderProps,
} from './context';
