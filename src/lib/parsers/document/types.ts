export type SupportedDocumentFormat = 'pdf' | 'docx' | 'odt' | 'txt';

export interface DocumentParseResult {
  format: SupportedDocumentFormat;
  fileName: string;
  rawText: string;
  rawTextLength: number;
  pageCount: number | null;
  isLikelyScanned: boolean;
  warnings: string[];
}
