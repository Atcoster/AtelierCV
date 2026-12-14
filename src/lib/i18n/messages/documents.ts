import { DEFAULT_LOCALE, type AppLocale } from '../locales';
import deDocuments from '../locales/de/documents.json';
import enDocuments from '../locales/en/documents.json';
import esDocuments from '../locales/es/documents.json';
import frDocuments from '../locales/fr/documents.json';
import nlDocuments from '../locales/nl/documents.json';

export type DocumentLocaleCatalog = typeof enDocuments;

const DOCUMENT_CATALOGS: Record<AppLocale, DocumentLocaleCatalog> = {
  en: enDocuments,
  es: esDocuments,
  nl: nlDocuments,
  de: deDocuments,
  fr: frDocuments,
};

/**
 * Returns synchronous localized CV/cover-letter document labels and sample data
 * (`documents.json` only, ~7.6 KB per locale) without bundling full UI translation catalogs.
 */
export function getDocumentMessages(locale: AppLocale = DEFAULT_LOCALE): DocumentLocaleCatalog {
  return DOCUMENT_CATALOGS[locale] ?? DOCUMENT_CATALOGS.en;
}
