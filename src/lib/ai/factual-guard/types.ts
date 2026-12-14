import type { SourceRef } from '@/types';

export interface FactualIntegrityReport {
  isGrounded: boolean;
  factualWarnings: string[];
  evidenceUsed: string[];
  sourceRefs: SourceRef[];
}

export interface VerifiedEvidenceEntry {
  label: string;
  text: string;
  section: string;
  refs: SourceRef[];
}

export interface VerifiedCorpus {
  corpusLower: string;
  verifiedMetrics: Set<string>;
  verifiedYears: Set<string>;
  evidenceEntries: VerifiedEvidenceEntry[];
}

export const METRIC_PATTERN =
  /(?:\d+(?:\.\d+)?%|\$[\d,]+(?:\.\d+)*[KMBkmb]?|(?:€|£)[\d,]+(?:\.\d+)*[KMBkmb]?|CHF\s?[\d,]+(?:\.\d+)*[KMBkmb]?|\b\d+(?:[.,]\d{3})+\+?|\b\d+[kKmMbBxX]\+?\b|\b\d+(?:\.\d+)?\s*(?:ms|s|seconds|years|yrs|months)\b)/g;

export const DURATION_UNIT_REGEX =
  /^\d+(?:\.\d+)?\s*(?:ms|s|seconds|years|yrs|months|weeks|days|hours)$/i;

export const SENSITIVE_TECH_TERMS = [
  'Kubernetes', 'Terraform', 'PyTorch', 'TensorFlow', 'Rust', 'AWS', 'GCP', 'Azure',
  'SAP', 'Salesforce', 'GraphQL', 'Kafka', 'Spark', 'Docker', 'Snowflake', 'Databricks',
];

export const NON_EMPLOYER_WORDS = new Set([
  'present', 'current', 'scale', 'speed', 'large', 'home', 'work', 'risk',
  'least', 'most', 'first', 'last', 'best', 'full', 'part', 'time', 'all',
  'any', 'your', 'our', 'the', 'this', 'that', 'january', 'february', 'march',
  'april', 'may', 'june', 'july', 'august', 'september', 'october',
  'november', 'december', 'monday', 'tuesday', 'wednesday', 'thursday',
  'friday', 'saturday', 'sunday', 'zurich', 'berlin', 'london', 'paris',
  'runtime', 'production', 'staging', 'rest', 'ease', 'hand', 'length',
  'heart', 'core', 'once', 'night', 'dawn', 'dusk', 'noon', 'midnight',
  'root', 'base', 'peak', 'top', 'bottom', 'end', 'start', 'stake', 'fault',
  'conf', 'conference', 'summit', 'meetup', 'workshop', 'hackathon', 'symposium',
  'inc', 'inc.', 'corp', 'corp.', 'corporation', 'llc', 'ltd', 'ltd.', 'limited',
  'gmbh', 'ag', 'bv', 'plc', 'sas', 'sarl', 'sl',
]);
