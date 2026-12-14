import JSZip from 'jszip';
import { normalizeLoadedProfile } from '../profile-normalizer';
import { detectProfileDiagnostics } from '../profile-reconstructor';
import { parseCsvRows } from './text-utils';
import { readZipEntryWithLimit } from '../zip-stream-guard';
import type { LinkedInCsvTables, LinkedInImportResult } from './types';
import {
  isSafeZipEntry,
  MAX_ZIP_ENTRIES,
  MAX_ZIP_UNCOMPRESSED_BYTES,
  normalizeCsvBaseName,
  tryExtractCvDocumentFromZip,
} from './zip-fallback-doc';
import { buildProfileFromLinkedInCsvs } from './zip-profile-builder';

export async function parseLinkedInZip(
  buffer: Buffer,
  fileName = 'linkedin-export.zip',
): Promise<LinkedInImportResult> {
  const zip = await JSZip.loadAsync(buffer);
  const entries = Object.values(zip.files);
  if (entries.length > MAX_ZIP_ENTRIES) {
    throw new Error(`ZIP archive exceeds the maximum of ${MAX_ZIP_ENTRIES} entries.`);
  }

  let totalUncompressedBytes = 0;
  const findCsv = async (...nameVariants: string[]) => {
    const normalizedTargets = nameVariants.map((n) => n.toLowerCase().replace(/[\s_-]+/g, ''));
    const entry = entries.find(
      (f) => isSafeZipEntry(f) && normalizedTargets.includes(normalizeCsvBaseName(f.name)),
    );
    if (!entry) return [];
    const remaining = Math.max(0, MAX_ZIP_UNCOMPRESSED_BYTES - totalUncompressedBytes);
    const rawBytes = await readZipEntryWithLimit(
      entry,
      remaining,
      'LinkedIn ZIP archive uncompressed content exceeds the 20 MB safety limit.',
    );
    totalUncompressedBytes += rawBytes.byteLength;
    return parseCsvRows(rawBytes.toString('utf8'));
  };

  const tables: LinkedInCsvTables = {
    profileRows: await findCsv('profile.csv'),
    emailRows: await findCsv('email addresses.csv'),
    phoneRows: await findCsv('phonenumbers.csv'),
    positionRows: await findCsv('positions.csv'),
    educationRows: await findCsv('education.csv'),
    skillRows: await findCsv('skills.csv'),
    certRows: await findCsv('certifications.csv'),
    langRows: await findCsv('languages.csv'),
    projectRows: await findCsv('projects.csv'),
    honorRows: await findCsv('honors.csv', 'honorsawards.csv'),
    publicationRows: await findCsv('publications.csv'),
    volunteerRows: await findCsv('volunteering.csv'),
    recRows: await findCsv('recommendations_received.csv'),
    courseRows: await findCsv('courses.csv'),
  };

  const hasAnyCsvData =
    tables.profileRows.length > 0 ||
    tables.positionRows.length > 0 ||
    tables.educationRows.length > 0 ||
    tables.skillRows.length > 0 ||
    tables.certRows.length > 0 ||
    tables.langRows.length > 0 ||
    tables.projectRows.length > 0 ||
    tables.volunteerRows.length > 0 ||
    tables.recRows.length > 0 ||
    tables.honorRows.length > 0 ||
    tables.publicationRows.length > 0 ||
    tables.courseRows.length > 0;

  if (!hasAnyCsvData) {
    const fallbackDocResult = await tryExtractCvDocumentFromZip(entries, totalUncompressedBytes);
    if (fallbackDocResult) {
      return fallbackDocResult;
    }
    throw new Error(
      'This ZIP archive does not contain LinkedIn export CSV files (such as Profile.csv or Positions.csv) or a readable CV document.',
    );
  }

  const profile = buildProfileFromLinkedInCsvs(tables, fileName);
  const normalizedProfile = normalizeLoadedProfile(profile).profile;
  const diagnostics = detectProfileDiagnostics(normalizedProfile);
  normalizedProfile.diagnostics = diagnostics;

  return {
    status: 'ok',
    strategy: 'linkedin_zip',
    profile: normalizedProfile,
    diagnostics,
    warnings: [],
  };
}
