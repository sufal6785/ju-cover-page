import type { CoverDocument } from './schema';

export interface ValidationIssue {
  field: string;
  message: string;
}

export interface PreflightResult {
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  isValid: boolean;
}

/**
 * Detects non-Latin script characters (e.g. Bangla U+0980..U+09FF, Arabic, CJK)
 * while allowing standard ASCII, Latin-1/Extended punctuation, smart quotes, dashes, and Greek symbols.
 */
const NON_LATIN_SCRIPT_RE = /[\u0600-\u06FF\u0900-\u09FF\u3000-\u9FFF\uAC00-\uD7AF]/;

export function hasNonLatinScript(text: string): boolean {
  return NON_LATIN_SCRIPT_RE.test(text);
}

/**
 * Inline non-blocking validation (FR-11).
 * - Never parses roll/registration/session (C-01).
 * - In `group` mode, ignores `studentName` and `classRoll` (TC-BUG-07).
 */
export function validateCoverDocument(doc: CoverDocument): PreflightResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  if (!doc.title.trim()) {
    errors.push({ field: 'title', message: 'Title is required.' });
  }

  if (doc.coverType !== 'thesis-project') {
    if (!doc.courseCode.trim()) {
      errors.push({ field: 'courseCode', message: 'Course code is required.' });
    }
    if (!doc.courseTitle.trim()) {
      errors.push({ field: 'courseTitle', message: 'Course title is required.' });
    }
  }

  if (doc.submissionMode === 'individual') {
    if (!doc.studentName.trim()) {
      errors.push({ field: 'studentName', message: 'Student name is required.' });
    }
    if (!doc.classRoll.trim()) {
      errors.push({ field: 'classRoll', message: 'Roll number is required.' });
    }
  } else if (!doc.groupText.trim()) {
    errors.push({
      field: 'groupText',
      message: 'Enter at least one group member in group submission mode.',
    });
  }

  const primaryTeacher = doc.teachers[0];
  if (!primaryTeacher?.name.trim()) {
    errors.push({ field: 'teachers.0.name', message: 'Primary teacher name is required.' });
  }

  if (!doc.dateOfSubmission.trim()) {
    warnings.push({
      field: 'dateOfSubmission',
      message: 'Submission date is blank; that line will be hidden on the cover page.',
    });
  }

  if (
    doc.coverType === 'lab-report' &&
    doc.dateOfExperiment &&
    doc.dateOfSubmission &&
    doc.dateOfSubmission < doc.dateOfExperiment
  ) {
    warnings.push({
      field: 'dateOfSubmission',
      message: 'Submission date is earlier than the experiment date.',
    });
  }

  const combinedText = [
    doc.title,
    doc.subtitle,
    doc.courseCode,
    doc.courseTitle,
    doc.studentName,
    doc.groupText,
    ...doc.teachers.map((t) => `${t.name} ${t.designation} ${t.unitName}`),
  ].join(' ');

  if (doc.options.coverLanguage !== 'bn' && hasNonLatinScript(combinedText)) {
    warnings.push({
      field: 'script',
      message:
        'Non-Latin characters detected. Switch Cover Language to বাংলা (Bangla) for crisp HarfBuzz-shaped printing and .docx export.',
    });
  }

  return { errors, warnings, isValid: errors.length === 0 };
}
