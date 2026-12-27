import rawUnits from '../../data/units.json';
import {
  type CoverDocument,
  type CoverType,
  type UnitEntry,
  type UnitId,
  unitsCatalogSchema,
} from './schema';

export const UNITS_CATALOG = unitsCatalogSchema.parse(rawUnits);
export const JU_UNITS: readonly UnitEntry[] = UNITS_CATALOG.units;
export const INSTITUTION = UNITS_CATALOG.institution;

export function getUnitById(id: UnitId): UnitEntry {
  const found = JU_UNITS.find((u) => u.id === id);
  return found ?? (JU_UNITS[0] as UnitEntry);
}

/**
 * Formats the cover page unit header line cleanly.
 * Guarantees `Institute of Information Technology` never gets prefixed with "Department of".
 */
export function formatUnitHeader(unitId: UnitId): string {
  return getUnitById(unitId).headerLine;
}

export function getCoverTypeLabel(coverType: CoverType): {
  heading: string;
  itemLabel: string;
  submittedToLabel: string;
  leadLine: string | null;
} {
  switch (coverType) {
    case 'assignment':
      return {
        heading: 'ASSIGNMENT',
        itemLabel: 'Assignment No.',
        submittedToLabel: 'Submitted To',
        leadLine: null,
      };
    case 'lab-report':
      return {
        heading: 'LAB REPORT',
        itemLabel: 'Experiment No.',
        submittedToLabel: 'Submitted To',
        leadLine: null,
      };
    case 'report':
      return {
        heading: 'REPORT',
        itemLabel: 'Report No.',
        submittedToLabel: 'Submitted To',
        leadLine: null,
      };
    case 'thesis-project':
      return {
        heading: 'PROJECT & THESIS',
        itemLabel: 'Thesis / Project',
        submittedToLabel: 'Supervised By',
        leadLine: 'A project & thesis report on',
      };
  }
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultCoverDocument(unitId: UnitId = 'cse'): CoverDocument {
  const unit = getUnitById(unitId);
  return {
    unitId: unit.id,
    coverType: 'lab-report',
    templateId: 'ju-accepted',
    itemNumber: '01',
    title: '',
    subtitle: '',
    courseCode: '',
    courseTitle: '',
    submissionMode: 'individual',
    studentName: '',
    classRoll: '',
    registrationNo: '',
    session: '',
    yearSemester: '',
    groupText: '',
    teachers: [{ name: '', designation: '', unitName: unit.headerLine }],
    dateOfExperiment: '',
    dateOfSubmission: getTodayIsoDate(),
    options: {
      showBorder: false,
      showWatermark: false,
      logoMode: 'site',
      showAssessmentTable: false,
      courseLabelMode: 'Course Code',
    },
  };
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (!Number.isFinite(year) || !Number.isFinite(monthIdx) || !Number.isFinite(day)) {
    return isoDate;
  }
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const monthName = months[monthIdx];
  if (!monthName) return isoDate;
  return `${String(day).padStart(2, '0')} ${monthName} ${year}`;
}
