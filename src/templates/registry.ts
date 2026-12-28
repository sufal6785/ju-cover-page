import {
  formatDesignation,
  formatDisplayDate,
  formatUnitHeader,
  getCoverTypeLabel,
  INSTITUTION,
  toBanglaDigits,
} from '../core/defaults';
import type {
  CoverDocument,
  CoverLanguage,
  FontFamilyChoice,
  PrintMode,
  TeacherInfo,
  TemplateId,
} from '../core/schema';

export interface TemplateDefinition {
  id: TemplateId;
  name: string;
  description: string;
  accentColor: string;
  hasPageFrameByDefault: boolean;
  boxedInfoBlocks: boolean;
}

export const ACCENT_SWATCHES = [
  { id: 'teal', label: 'JU Teal', hex: '#007a78' },
  { id: 'navy', label: 'Deep Navy', hex: '#1e3a5f' },
  { id: 'green', label: 'Forest Green', hex: '#14532d' },
  { id: 'burgundy', label: 'Burgundy', hex: '#7f1d1d' },
  { id: 'charcoal', label: 'Classic Black', hex: '#111827' },
] as const;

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
  language: CoverLanguage;
  printMode: PrintMode;
  fontFamily: FontFamilyChoice;
  accentColor: string;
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
  courseLabelText: string;
  courseTitleLabelText: string;
  titleLabelText: string;
  yearSemesterLine: string | null;
  title: string;
  subtitle: string | null;
  submittedByLabel: string;
  submittedToLabel: string;
  submittedToHeadingCompact: string;
  tableHeaders: {
    sl: string;
    roll: string;
    regNo: string;
    session: string;
    name: string;
  };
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

function parseGroupLineToRow(
  line: string,
  index: number,
  language: CoverLanguage,
): StudentTableRow {
  const slRaw = String(index + 1).padStart(2, '0');
  const sl = language === 'bn' ? toBanglaDigits(slRaw) : slRaw;
  const cleaned = line.replace(/^\d+\s*[.):-]\s*/, '').trim();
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
 * Supports:
 * - English & Bangla cover labels (`coverLanguage: 'en' | 'bn'`).
 * - Color / B&W print mode (`printMode: 'color' | 'bw'`).
 * - Custom accent color & serif/sans font selection.
 * - Zero standalone "." placeholders (TC-BUG-02), zero "NaN" (TC-BUG-03),
 *   exact per-teacher unitName (TC-BUG-05), correct institute labels (FR-01).
 */
export function buildCoverViewModel(
  doc: CoverDocument,
  options?: {
    siteLogoDataUrl?: string | null;
    customLogoDataUrl?: string | null;
  },
): CoverViewModel {
  const language: CoverLanguage = doc.options.coverLanguage ?? 'en';
  const printMode: PrintMode = doc.options.printMode ?? 'color';
  const fontFamily: FontFamilyChoice = doc.options.fontFamily ?? 'serif';
  const isBn = language === 'bn';

  const labels = getCoverTypeLabel(doc.coverType);
  const template = getTemplateDefinition(doc.templateId);

  const rawAccent = doc.options.accentColor ?? template.accentColor;
  const accentColor = printMode === 'bw' ? '#111827' : rawAccent;

  const trimmedItem = doc.itemNumber.trim();
  const displayItemNum = isBn && trimmedItem ? toBanglaDigits(trimmedItem) : trimmedItem;

  const bnHeadingMap: Record<CoverDocument['coverType'], string> = {
    'lab-report': 'ল্যাব রিপোর্ট',
    assignment: 'অ্যাসাইনমেন্ট',
    report: 'প্রতিবেদন',
    'thesis-project': 'প্রজেক্ট ও থিসিস',
  };

  const compactBase = isBn
    ? bnHeadingMap[doc.coverType]
    : doc.coverType === 'lab-report'
      ? 'Lab Report'
      : doc.coverType === 'assignment'
        ? 'Assignment'
        : doc.coverType === 'report'
          ? 'Report'
          : 'Project & Thesis';

  const compactItemHeading =
    doc.coverType === 'thesis-project' || !displayItemNum
      ? compactBase
      : `${compactBase} #${displayItemNum}`;

  const itemLine =
    doc.coverType === 'thesis-project' || !displayItemNum
      ? null
      : isBn
        ? `${compactBase} নং: ${displayItemNum}`
        : `${labels.itemLabel}: ${displayItemNum}`;

  const heading = isBn ? bnHeadingMap[doc.coverType] : labels.heading;
  const leadLine =
    doc.coverType === 'thesis-project'
      ? isBn
        ? 'একটি প্রজেক্ট ও থিসিস প্রতিবেদন:'
        : labels.leadLine
      : null;

  const courseCode = doc.courseCode.trim();
  const courseTitle = doc.courseTitle.trim();
  const courseLabelText = isBn
    ? doc.options.courseLabelMode === 'Course No.'
      ? 'কোর্স নং'
      : 'কোর্স কোড'
    : doc.options.courseLabelMode === 'Course No.'
      ? 'Course no.'
      : 'Course code';
  const courseTitleLabelText = isBn ? 'কোর্সের শিরোনাম' : 'Course title';
  const titleLabelText = isBn ? 'শিরোনাম' : 'Title';

  const studentRows: LabeledRow[] = [];
  if (doc.submissionMode === 'individual') {
    if (doc.studentName.trim()) {
      studentRows.push({ label: isBn ? 'নাম' : 'Name', value: doc.studentName.trim() });
    }
    if (doc.classRoll.trim()) {
      studentRows.push({ label: isBn ? 'রোল' : 'Roll', value: doc.classRoll.trim() });
    }
    if (doc.registrationNo.trim()) {
      studentRows.push({
        label: isBn ? 'রেজিস্ট্রেশন নং' : 'Registration No.',
        value: doc.registrationNo.trim(),
      });
    }
    if (doc.session.trim()) {
      studentRows.push({ label: isBn ? 'সেশন' : 'Session', value: doc.session.trim() });
    }
    if (doc.yearSemester.trim()) {
      studentRows.push({
        label: isBn ? 'বর্ষ / সেমিস্টার' : 'Year / Semester',
        value: doc.yearSemester.trim(),
      });
    }
  } else if (doc.yearSemester.trim()) {
    studentRows.push({
      label: isBn ? 'বর্ষ / সেমিস্টার' : 'Year / Semester',
      value: doc.yearSemester.trim(),
    });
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
      ? groupLines.map((line, i) => parseGroupLineToRow(line, i, language))
      : [
          {
            sl: isBn ? '০১' : '01',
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
      designation: formatDesignation(t.designation.trim(), language),
      unitName: t.unitName.trim(),
    }));

  let resolvedLogoDataUrl: string | null = null;
  if (doc.options.logoMode === 'upload' && options?.customLogoDataUrl) {
    resolvedLogoDataUrl = options.customLogoDataUrl;
  } else if (doc.options.logoMode === 'site' && options?.siteLogoDataUrl) {
    resolvedLogoDataUrl = options.siteLogoDataUrl;
  }

  const expFormatted =
    doc.coverType === 'lab-report' && doc.dateOfExperiment.trim()
      ? formatDisplayDate(doc.dateOfExperiment.trim(), language)
      : '';
  const subFormatted = doc.dateOfSubmission.trim()
    ? formatDisplayDate(doc.dateOfSubmission.trim(), language)
    : '';

  return {
    language,
    printMode,
    fontFamily,
    accentColor,
    universityName: isBn ? 'জাহাঙ্গীরনগর বিশ্ববিদ্যালয়' : INSTITUTION.name,
    universityLocation: isBn ? 'সাভার, ঢাকা-১৩৪২, বাংলাদেশ' : INSTITUTION.location,
    universityAddressLine: isBn ? 'সাভার, ঢাকা, বাংলাদেশ' : 'Savar, Dhaka, Bangladesh',
    unitHeader: formatUnitHeader(doc.unitId, language),
    heading,
    compactItemHeading,
    itemLine,
    leadLine,
    courseCodeLine: courseCode ? `${courseLabelText}: ${courseCode}` : null,
    courseTitleLine: courseTitle ? `${courseTitleLabelText}: ${courseTitle}` : null,
    courseCodeValue: courseCode || null,
    courseTitleValue: courseTitle || null,
    courseLabelText,
    courseTitleLabelText,
    titleLabelText,
    yearSemesterLine: doc.yearSemester.trim() || null,
    title: doc.title.trim(),
    subtitle: doc.subtitle.trim() || null,
    submittedByLabel: isBn ? 'জমাপ্রদানকারী' : 'Submitted By',
    submittedToLabel: isBn
      ? doc.coverType === 'thesis-project'
        ? 'তত্ত্বাবধায়ক'
        : 'জমাপ্রাপ্ত'
      : labels.submittedToLabel,
    submittedToHeadingCompact: isBn
      ? doc.coverType === 'thesis-project'
        ? 'তত্ত্বাবধায়ক-'
        : 'জমাপ্রাপ্ত-'
      : doc.coverType === 'thesis-project'
        ? 'Supervised by-'
        : 'Submitted to-',
    tableHeaders: isBn
      ? {
          sl: 'ক্রমিক',
          roll: 'শ্রেণি রোল',
          regNo: 'রেজি. নং',
          session: 'সেশন',
          name: 'নাম',
        }
      : {
          sl: 'Sl',
          roll: 'Class Roll',
          regNo: 'Reg. No.',
          session: 'Session',
          name: 'Name',
        },
    isThesis: doc.coverType === 'thesis-project',
    isGroup: doc.submissionMode === 'group',
    studentRows,
    studentTableRows,
    showRegColumn,
    showSessionColumn,
    groupLines,
    teachers,
    dateOfExperimentLine: expFormatted
      ? `${isBn ? 'পরীক্ষণের তারিখ' : 'Date of Experiment'}: ${expFormatted}`
      : null,
    dateOfSubmissionLine: subFormatted
      ? `${isBn ? 'জমাদানের তারিখ' : 'Date of Submission'}: ${subFormatted}`
      : null,
    showBorder: doc.options.showBorder || template.hasPageFrameByDefault,
    showWatermark: doc.options.showWatermark && Boolean(resolvedLogoDataUrl),
    showAssessmentTable: doc.options.showAssessmentTable,
    resolvedLogoDataUrl,
  };
}
