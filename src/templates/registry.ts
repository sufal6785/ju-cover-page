import {
  formatDisplayDate,
  formatUnitHeader,
  getCoverTypeLabel,
  INSTITUTION,
} from '../core/defaults';
import type { CoverDocument, TeacherInfo, TemplateId } from '../core/schema';

export interface TemplateDefinition {
  id: TemplateId;
  name: string;
  description: string;
  accentColor: string;
  hasPageFrameByDefault: boolean;
  boxedInfoBlocks: boolean;
}

export const TEMPLATE_DEFINITIONS: readonly TemplateDefinition[] = [
  {
    id: 'ju-accepted',
    name: 'JU Accepted Style',
    description:
      'Matches the accepted JU CSE layout: centered emblem, stacked teachers with &, teal student table, and bottom footer rule.',
    accentColor: '#007a78',
    hasPageFrameByDefault: false,
    boxedInfoBlocks: false,
  },
  {
    id: 'classic-ju',
    name: 'Classic JU',
    description: 'Clean academic serif layout with balanced whitespace and two-column blocks.',
    accentColor: '#0f172a',
    hasPageFrameByDefault: false,
    boxedInfoBlocks: false,
  },
  {
    id: 'bordered-academic',
    name: 'Bordered Academic',
    description: 'Formal framed page with boxed student/teacher table and optional marks grid.',
    accentColor: '#0f4c5c',
    hasPageFrameByDefault: true,
    boxedInfoBlocks: true,
  },
] as const;

export function getTemplateDefinition(id: TemplateId): TemplateDefinition {
  return (
    TEMPLATE_DEFINITIONS.find((t) => t.id === id) ?? (TEMPLATE_DEFINITIONS[0] as TemplateDefinition)
  );
}

export interface LabeledRow {
  label: string;
  value: string;
}

export interface StudentTableRow {
  sl: string;
  roll: string;
  name: string;
  registrationNo: string;
  session: string;
}

export interface CoverViewModel {
  universityName: string;
  universityLocation: string;
  universityAddressLine: string;
  unitHeader: string;
  heading: string;
  compactItemHeading: string;
  itemLine: string | null;
  leadLine: string | null;
  courseCodeLine: string | null;
  courseTitleLine: string | null;
  courseCodeValue: string | null;
  courseTitleValue: string | null;
  courseLabelMode: CoverDocument['options']['courseLabelMode'];
  yearSemesterLine: string | null;
  title: string;
  subtitle: string | null;
  submittedByLabel: string;
  submittedToLabel: string;
  isThesis: boolean;
  isGroup: boolean;
  studentRows: LabeledRow[];
  studentTableRows: StudentTableRow[];
  showRegColumn: boolean;
  showSessionColumn: boolean;
  groupLines: string[];
  teachers: TeacherInfo[];
  dateOfExperimentLine: string | null;
  dateOfSubmissionLine: string | null;
  showBorder: boolean;
  showWatermark: boolean;
  showAssessmentTable: boolean;
  resolvedLogoDataUrl: string | null;
}

function parseGroupLineToRow(line: string, index: number): StudentTableRow {
  const sl = String(index + 1).padStart(2, '0');
  // Strip optional leading numbering like "1. " or "01) "
  const cleaned = line.replace(/^\d+\s*[.):-]\s*/, '').trim();
  // Try matching "Name (Roll)" or "Roll - Name" without guessing anything else (C-01: no roll parsing!)
  const parenMatch = cleaned.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (parenMatch?.[1] && parenMatch[2]) {
    return {
      sl,
      name: parenMatch[1].trim(),
      roll: parenMatch[2].replace(/^roll\s*[:#-]?\s*/i, '').trim(),
      registrationNo: '',
      session: '',
    };
  }
  return { sl, roll: '', name: cleaned, registrationNo: '', session: '' };
}

/**
 * Pure presentation model shared by HTML preview, PDF exporter, and DOCX exporter.
 * Guarantees:
 * - No standalone "." placeholder for empty fields (TC-BUG-02).
 * - No "NaN" anywhere in sessions or dates (TC-BUG-03).
 * - Each teacher keeps its own unitName verbatim (TC-BUG-05).
 * - Institute units never say "Department of" (FR-01).
 */
export function buildCoverViewModel(
  doc: CoverDocument,
  options?: {
    siteLogoDataUrl?: string | null;
    customLogoDataUrl?: string | null;
  },
): CoverViewModel {
  const labels = getCoverTypeLabel(doc.coverType);
  const template = getTemplateDefinition(doc.templateId);

  const trimmedItem = doc.itemNumber.trim();
  const itemLine =
    doc.coverType === 'thesis-project' || !trimmedItem
      ? null
      : `${labels.itemLabel}: ${trimmedItem}`;

  const compactBase =
    doc.coverType === 'lab-report'
      ? 'Lab Report'
      : doc.coverType === 'assignment'
        ? 'Assignment'
        : doc.coverType === 'report'
          ? 'Report'
          : 'Project & Thesis';
  const compactItemHeading =
    doc.coverType === 'thesis-project' || !trimmedItem
      ? compactBase
      : `${compactBase} #${trimmedItem}`;

  const courseCode = doc.courseCode.trim();
  const courseTitle = doc.courseTitle.trim();

  const studentRows: LabeledRow[] = [];
  if (doc.submissionMode === 'individual') {
    if (doc.studentName.trim()) {
      studentRows.push({ label: 'Name', value: doc.studentName.trim() });
    }
    if (doc.classRoll.trim()) {
      studentRows.push({ label: 'Roll', value: doc.classRoll.trim() });
    }
    if (doc.registrationNo.trim()) {
      studentRows.push({ label: 'Registration No.', value: doc.registrationNo.trim() });
    }
    if (doc.session.trim()) {
      studentRows.push({ label: 'Session', value: doc.session.trim() });
    }
    if (doc.yearSemester.trim()) {
      studentRows.push({ label: 'Year / Semester', value: doc.yearSemester.trim() });
    }
  } else if (doc.yearSemester.trim()) {
    studentRows.push({ label: 'Year / Semester', value: doc.yearSemester.trim() });
  }

  const groupLines =
    doc.submissionMode === 'group'
      ? doc.groupText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
      : [];

  const showRegColumn = doc.submissionMode === 'individual' && Boolean(doc.registrationNo.trim());
  const showSessionColumn = doc.submissionMode === 'individual' && Boolean(doc.session.trim());

  const studentTableRows: StudentTableRow[] =
    doc.submissionMode === 'group'
      ? groupLines.map((line, i) => parseGroupLineToRow(line, i))
      : [
          {
            sl: '01',
            roll: doc.classRoll.trim(),
            name: doc.studentName.trim(),
            registrationNo: doc.registrationNo.trim(),
            session: doc.session.trim(),
          },
        ];

  const teachers = doc.teachers
    .filter((t) => t.name.trim() || t.designation.trim() || t.unitName.trim())
    .slice(0, 2)
    .map((t) => ({
      name: t.name.trim(),
      designation: t.designation.trim(),
      unitName: t.unitName.trim(),
    }));

  let resolvedLogoDataUrl: string | null = null;
  if (doc.options.logoMode === 'upload' && options?.customLogoDataUrl) {
    resolvedLogoDataUrl = options.customLogoDataUrl;
  } else if (doc.options.logoMode === 'site' && options?.siteLogoDataUrl) {
    resolvedLogoDataUrl = options.siteLogoDataUrl;
  }

  return {
    universityName: INSTITUTION.name,
    universityLocation: INSTITUTION.location,
    universityAddressLine: 'Savar, Dhaka, Bangladesh',
    unitHeader: formatUnitHeader(doc.unitId),
    heading: labels.heading,
    compactItemHeading,
    itemLine,
    leadLine: labels.leadLine,
    courseCodeLine: courseCode ? `${doc.options.courseLabelMode}: ${courseCode}` : null,
    courseTitleLine: courseTitle ? `Course Title: ${courseTitle}` : null,
    courseCodeValue: courseCode || null,
    courseTitleValue: courseTitle || null,
    courseLabelMode: doc.options.courseLabelMode,
    yearSemesterLine: doc.yearSemester.trim() || null,
    title: doc.title.trim(),
    subtitle: doc.subtitle.trim() || null,
    submittedByLabel: 'Submitted By',
    submittedToLabel: labels.submittedToLabel,
    isThesis: doc.coverType === 'thesis-project',
    isGroup: doc.submissionMode === 'group',
    studentRows,
    studentTableRows,
    showRegColumn,
    showSessionColumn,
    groupLines,
    teachers,
    dateOfExperimentLine:
      doc.coverType === 'lab-report' && doc.dateOfExperiment.trim()
        ? `Date of Experiment: ${formatDisplayDate(doc.dateOfExperiment.trim())}`
        : null,
    dateOfSubmissionLine: doc.dateOfSubmission.trim()
      ? `Date of Submission: ${formatDisplayDate(doc.dateOfSubmission.trim())}`
      : null,
    showBorder: doc.options.showBorder || template.hasPageFrameByDefault,
    showWatermark: doc.options.showWatermark && Boolean(resolvedLogoDataUrl),
    showAssessmentTable: doc.options.showAssessmentTable,
    resolvedLogoDataUrl,
  };
}
