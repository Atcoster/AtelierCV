export type {
  CoverLetterLength,
  CoverLetterToneInput,
  CustomCoverLetterTemplateInput,
  GenerateCoverLetterInput,
  GeneratedCoverLetterResult,
  InferredTargetResult,
} from './cover-letter-gen/types';
export { normalizeCoverLetterTone } from './cover-letter-gen/types';
export { inferTargetFromTextOrCv } from './cover-letter-gen/target-inference';
export { generateCoverLetterContent } from './cover-letter-gen/generate';
