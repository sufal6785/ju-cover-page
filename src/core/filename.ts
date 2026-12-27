import type { CoverDocument } from './schema';

const UNSAFE_CHARS_RE = /[^a-zA-Z0-9_-]+/g;
const COLLAPSE_UNDERSCORES_RE = /_+/g;
const TRIM_UNDERSCORES_RE = /^_+|_+$/g;

function sanitizeSegment(raw: string): string {
  return raw
    .trim()
    .replace(UNSAFE_CHARS_RE, '_')
    .replace(COLLAPSE_UNDERSCORES_RE, '_')
    .replace(TRIM_UNDERSCORES_RE, '');
}

const COVER_TYPE_SLUG: Record<CoverDocument['coverType'], string> = {
  assignment: 'Assignment',
  'lab-report': 'LabReport',
  report: 'Report',
  'thesis-project': 'Thesis',
};

/**
 * Generates a safe cross-platform filename such as:
 * `CSE_CSE_3102_Assignment_01.pdf` or `IIT_IIT_4105_LabReport_03.docx`.
 * Replaces ALL whitespace and unsafe characters (never only the first space).
 */
export function buildExportFilename(doc: CoverDocument, extension: 'pdf' | 'docx'): string {
  const parts = [
    sanitizeSegment(doc.unitId.toUpperCase()),
    sanitizeSegment(doc.courseCode),
    COVER_TYPE_SLUG[doc.coverType],
    sanitizeSegment(doc.itemNumber),
  ].filter(Boolean);

  const stem = parts.join('_') || 'JU_Cover_Page';
  return `${stem}.${extension}`;
}
