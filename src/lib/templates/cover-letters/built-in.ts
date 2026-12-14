import type { CoverLetterTemplate } from './types';
import { BUILT_IN_CORE_TEMPLATES } from './built-in-core';
import { BUILT_IN_EDITORIAL_TEMPLATES } from './built-in-editorial';

export const BUILT_IN_COVER_LETTER_TEMPLATES: CoverLetterTemplate[] = [
  ...BUILT_IN_CORE_TEMPLATES,
  ...BUILT_IN_EDITORIAL_TEMPLATES,
];
