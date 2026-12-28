import { describe, expect, it } from 'vitest';
import { estimateFitTier, FIT_TIERS } from '../../src/core/auto-fit';
import {
  createDefaultCoverDocument,
  formatDisplayDate,
  formatUnitHeader,
  JU_UNITS,
} from '../../src/core/defaults';
import { buildExportFilename } from '../../src/core/filename';
import { sanitizeText } from '../../src/core/schema';
import { validateCoverDocument } from '../../src/core/validation';

describe('units.json catalog', () => {
  it('contains all 38 verified JU units with exact official names', () => {
    expect(JU_UNITS).toHaveLength(38);
    expect(formatUnitHeader('geosc')).toBe('Department of Geological Sciences');
    expect(formatUnitHeader('env')).toBe('Department of Environmental Sciences');
    expect(formatUnitHeader('sds')).toBe('Department of Statistics and Data Science');
    expect(formatUnitHeader('iit')).toBe('Institute of Information Technology');
    expect(formatUnitHeader('iba')).toBe('Institute of Business Administration');
    for (const unit of JU_UNITS.filter((u) => u.unitType === 'institute')) {
      expect(unit.headerLine).not.toMatch(/^Department of/i);
    }
  });
});

describe('sanitizeText', () => {
  it('strips ASCII control chars while preserving Greek and punctuation', () => {
    expect(sanitizeText('Alpha\x00Beta\x07 — α β Ω <x>&"y"')).toBe('AlphaBeta — α β Ω <x>&"y"');
    expect(sanitizeText('Line 1\nLine 2', true)).toBe('Line 1\nLine 2');
    expect(sanitizeText('Line 1\nLine 2', false)).toBe('Line 1Line 2');
  });
});

describe('buildExportFilename', () => {
  it('replaces ALL whitespace and unsafe characters for PDF and DOCX', () => {
    const doc = createDefaultCoverDocument('cse');
    doc.courseCode = 'CSE  3102 / Lab*';
    doc.coverType = 'lab-report';
    doc.itemNumber = ' 03 ';

    expect(buildExportFilename(doc, 'pdf')).toBe('CSE_CSE_3102_Lab_LabReport_03.pdf');
    expect(buildExportFilename(doc, 'docx')).toBe('CSE_CSE_3102_Lab_LabReport_03.docx');
  });
});

describe('validateCoverDocument (TC-BUG-04 & TC-BUG-07)', () => {
  it('TC-BUG-04: never parses roll numbers to mutate unit, session, or yearSemester', () => {
    for (const roll of ['001', '060', '120', '2103042', 'AB12345']) {
      const doc = createDefaultCoverDocument('phy');
      doc.title = 'Quantum Mechanics Assignment';
      doc.courseCode = 'PHY 301';
      doc.courseTitle = 'Quantum Mechanics';
      doc.studentName = 'Test Student';
      doc.classRoll = roll;
      doc.registrationNo = '2021-10001';
      doc.session = '2021-22';
      doc.yearSemester = '3rd Year, 1st Sem';
      doc.teachers = [
        { name: 'Dr. Faculty', designation: 'Professor', unitName: 'Department of Physics' },
      ];

      const result = validateCoverDocument(doc);
      expect(result.isValid).toBe(true);
      expect(doc.unitId).toBe('phy');
      expect(doc.session).toBe('2021-22');
      expect(doc.registrationNo).toBe('2021-10001');
      expect(doc.yearSemester).toBe('3rd Year, 1st Sem');
    }
  });

  it('TC-BUG-07: allows export in group mode when studentName and classRoll are empty', () => {
    const doc = createDefaultCoverDocument('cse');
    doc.submissionMode = 'group';
    doc.studentName = '';
    doc.classRoll = '';
    doc.groupText = '1. Alice (Roll 101)\n2. Bob (Roll 102)';
    doc.title = 'Group Lab Report';
    doc.courseCode = 'CSE 3102';
    doc.courseTitle = 'Algorithms Lab';
    doc.teachers = [
      {
        name: 'Dr. Teacher',
        designation: 'Associate Professor',
        unitName: 'Department of Computer Science and Engineering',
      },
    ];

    const result = validateCoverDocument(doc);
    expect(result.errors).toEqual([]);
    expect(result.isValid).toBe(true);
  });

  it('warns on non-Latin script input without blocking (C-03)', () => {
    const doc = createDefaultCoverDocument('cse');
    doc.title = 'Test বাংলা Title';
    doc.courseCode = 'CSE 101';
    doc.courseTitle = 'Intro';
    doc.studentName = 'Student';
    doc.classRoll = '101';
    doc.teachers = [{ name: 'Teacher', designation: 'Lecturer', unitName: 'CSE' }];

    const result = validateCoverDocument(doc);
    expect(result.isValid).toBe(true);
    expect(result.warnings.some((w) => w.field === 'script')).toBe(true);
  });

  it('warns when lab submission date precedes experiment date', () => {
    const doc = createDefaultCoverDocument('chem');
    doc.coverType = 'lab-report';
    doc.dateOfExperiment = '2026-12-20';
    doc.dateOfSubmission = '2026-12-10';
    doc.title = 'Titration Lab';
    doc.courseCode = 'CHEM 204';
    doc.courseTitle = 'Analytical Chemistry';
    doc.studentName = 'Student';
    doc.classRoll = '201';
    doc.teachers = [{ name: 'Prof. X', designation: 'Professor', unitName: 'Dept of Chemistry' }];

    const result = validateCoverDocument(doc);
    expect(result.warnings.some((w) => w.field === 'dateOfSubmission')).toBe(true);
  });
});

describe('auto-fit tiers & date formatter', () => {
  it('selects progressively tighter tiers for longer documents', () => {
    const compact = estimateFitTier({
      titleLength: 20,
      courseTitleLength: 20,
      groupLines: 0,
      teacherCount: 1,
      showAssessmentTable: false,
      hasLogo: false,
    });
    const heavy = estimateFitTier({
      titleLength: 280,
      courseTitleLength: 140,
      groupLines: 15,
      teacherCount: 2,
      showAssessmentTable: true,
      hasLogo: true,
    });

    expect(compact.id).toBe('T0');
    expect(heavy.id).toBe('T4');
    expect(FIT_TIERS).toHaveLength(5);
  });

  it('formats ISO dates without NaN (English & Bangla)', () => {
    expect(formatDisplayDate('2026-12-28')).toBe('28 December 2026');
    expect(formatDisplayDate('2026-12-28', 'bn')).toBe('২৮ ডিসেম্বর ২০২৬');
    expect(formatDisplayDate('')).toBe('');
    expect(formatDisplayDate('invalid-date')).not.toContain('NaN');
  });

  it('provides verified Bangla headerLineBn for all 38 JU units', () => {
    for (const unit of JU_UNITS) {
      expect(unit.headerLineBn.length).toBeGreaterThan(2);
    }
    expect(formatUnitHeader('bangla', 'bn')).toBe('বাংলা বিভাগ');
    expect(formatUnitHeader('iit', 'bn')).toBe('ইনস্টিটিউট অব ইনফরমেশন টেকনোলজি');
  });
});
