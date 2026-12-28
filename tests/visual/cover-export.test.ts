import { describe, expect, it } from 'vitest';
import { createDefaultCoverDocument } from '../../src/core/defaults';
import { SITE_LOGO_DATA_URL } from '../../src/core/site-logo';
import { exportCoverToDocx } from '../../src/exporters/docx-exporter';
import { exportCoverToPdf } from '../../src/exporters/pdf-exporter';
import { buildCoverViewModel } from '../../src/templates/registry';

describe('golden visual & regression fixtures (TC-BUG-01..07)', () => {
  it('1. standard-assignment: exports 1-page A4 PDF and valid DOCX', async () => {
    const doc = createDefaultCoverDocument('cse');
    doc.coverType = 'assignment';
    doc.templateId = 'classic-ju';
    doc.title = 'Comparative Analysis of Sorting Algorithms';
    doc.courseCode = 'CSE 3102';
    doc.courseTitle = 'Design and Analysis of Algorithms';
    doc.studentName = 'Student One';
    doc.classRoll = '2021-101';
    doc.registrationNo = '2021-90001';
    doc.session = '2021-22';
    doc.yearSemester = '3rd Year, 1st Semester';
    doc.teachers = [
      {
        name: 'Dr. Jugal Krishna Das',
        designation: 'Professor',
        unitName: 'Department of Computer Science and Engineering',
      },
    ];

    const pdfRes = await exportCoverToPdf(doc, { siteLogoDataUrl: SITE_LOGO_DATA_URL });
    expect(pdfRes.pageCount).toBe(1);
    expect(pdfRes.overflowed).toBe(false);
    expect(pdfRes.filename).toBe('CSE_CSE_3102_Assignment_01.pdf');

    const docxRes = await exportCoverToDocx(doc, { siteLogoDataUrl: SITE_LOGO_DATA_URL });
    // DOCX is a ZIP container starting with PK (0x50, 0x4B)
    expect(docxRes.bytes[0]).toBe(0x50);
    expect(docxRes.bytes[1]).toBe(0x4b);
    expect(docxRes.filename).toBe('CSE_CSE_3102_Assignment_01.docx');
  });

  it('2. lab-report-two-teachers (TC-BUG-05): preserves each teacher unit verbatim', async () => {
    const doc = createDefaultCoverDocument('iit');
    doc.coverType = 'lab-report';
    doc.templateId = 'bordered-academic';
    doc.itemNumber = '04';
    doc.dateOfExperiment = '2026-12-20';
    doc.dateOfSubmission = '2026-12-28';
    doc.title = 'Socket Programming Lab';
    doc.courseCode = 'IIT 3204';
    doc.courseTitle = 'Computer Networks Lab';
    doc.studentName = 'Student Two';
    doc.classRoll = '2022-012';
    doc.teachers = [
      {
        name: 'Md. Primary Faculty',
        designation: 'Professor',
        unitName: 'Institute of Information Technology',
      },
      {
        name: 'Dr. Secondary Faculty',
        designation: 'Associate Professor',
        unitName: 'Department of Physics',
      },
    ];

    const vm = buildCoverViewModel(doc);
    expect(vm.unitHeader).toBe('Institute of Information Technology');
    expect(vm.unitHeader).not.toMatch(/^Department of/i);
    expect(vm.teachers[0]?.unitName).toBe('Institute of Information Technology');
    expect(vm.teachers[1]?.unitName).toBe('Department of Physics');

    const pdfRes = await exportCoverToPdf(doc);
    expect(pdfRes.pageCount).toBe(1);
  });

  it('3. thesis-watermark: swaps columns and uses Supervised By for geosc', async () => {
    const doc = createDefaultCoverDocument('geosc');
    doc.coverType = 'thesis-project';
    doc.title = 'Hydrogeological Mapping of Savar Basin';
    doc.subtitle = 'An Undergraduate Thesis';
    doc.options.showWatermark = true;
    doc.studentName = 'Thesis Student';
    doc.classRoll = '2020-044';
    doc.teachers = [
      {
        name: 'Dr. Supervisor Name',
        designation: 'Professor',
        unitName: 'Department of Geological Sciences',
      },
    ];

    const vm = buildCoverViewModel(doc);
    expect(vm.isThesis).toBe(true);
    expect(vm.submittedToLabel).toBe('Supervised By');
    expect(vm.unitHeader).toBe('Department of Geological Sciences');

    const pdfRes = await exportCoverToPdf(doc);
    expect(pdfRes.pageCount).toBe(1);
  });

  it('4. overflow-stress (TC-BUG-01): auto-fits max-length inputs to exactly 1 A4 page', async () => {
    const doc = createDefaultCoverDocument('iit');
    doc.coverType = 'lab-report';
    doc.templateId = 'bordered-academic';
    doc.options.showBorder = true;
    doc.options.showAssessmentTable = true;
    doc.dateOfExperiment = '2026-12-01';
    doc.dateOfSubmission = '2026-12-28';
    doc.courseCode = 'IIT 4105';
    doc.courseTitle =
      'Advanced Distributed Systems, Fault Tolerance, Consensus Protocols, and Large-Scale Cloud Native Application Engineering Lab Work (150-char stress test)';
    doc.title =
      'Comprehensive Empirical Evaluation of Raft, PBFT, and Hybrid State-Machine Replication Protocols Under Simulated High-Latency Network Partitions, Packet Loss, Byzantine Fault Injection, and Multi-Region Geo-Distributed Storage Workloads Across Commodity Virtualized Clusters (300-char stress test)';
    doc.submissionMode = 'group';
    doc.groupText = Array.from(
      { length: 16 },
      (_, i) =>
        `${i + 1}. Group Member ${i + 1} — Roll: 2021-${String(i + 1).padStart(3, '0')} — Reg: 2021-900${String(i + 1).padStart(2, '0')}`,
    ).join('\n');
    doc.teachers = [
      {
        name: 'Dr. First Professor Full Name',
        designation: 'Professor',
        unitName: 'Institute of Information Technology',
      },
      {
        name: 'Dr. Second Professor Full Name',
        designation: 'Associate Professor',
        unitName: 'Department of Computer Science and Engineering',
      },
    ];

    const pdfRes = await exportCoverToPdf(doc);
    expect(pdfRes.pageCount).toBe(1);
    expect(pdfRes.overflowed).toBe(false);
  });

  it('5. empty-and-special-chars (TC-BUG-02 & TC-BUG-03): zero "." placeholder and zero "NaN"', async () => {
    const doc = createDefaultCoverDocument('sds');
    doc.studentName = '';
    doc.classRoll = 'AB12345';
    doc.session = '';
    doc.title = '<RLC> "Alpha" & \'Beta\' — α β Ω';
    doc.courseCode = 'SDS 201';
    doc.courseTitle = 'Probability & Statistics';
    doc.teachers = [
      {
        name: 'Dr. Faculty',
        designation: 'Professor',
        unitName: 'Department of Statistics and Data Science',
      },
    ];

    const vm = buildCoverViewModel(doc);
    const serialized = JSON.stringify(vm);
    expect(serialized).not.toContain('NaN');
    expect(vm.studentRows.some((r) => r.value === '.')).toBe(false);

    const pdfRes = await exportCoverToPdf(doc);
    expect(pdfRes.pageCount).toBe(1);
  });

  it('6. group-submission (TC-BUG-07): renders multi-line group text cleanly with empty studentName/classRoll', async () => {
    const doc = createDefaultCoverDocument('env');
    doc.submissionMode = 'group';
    doc.studentName = '';
    doc.classRoll = '';
    doc.groupText = '1. Member A (Roll 10)\n2. Member B (Roll 11)\n3. Member C (Roll 12)';
    doc.title = 'Environmental Impact Field Report';
    doc.courseCode = 'ENV 312';
    doc.courseTitle = 'Field Methods';
    doc.teachers = [
      {
        name: 'Dr. ENV Teacher',
        designation: 'Professor',
        unitName: 'Department of Environmental Sciences',
      },
    ];

    const vm = buildCoverViewModel(doc);
    expect(vm.groupLines).toHaveLength(3);
    const pdfRes = await exportCoverToPdf(doc);
    expect(pdfRes.pageCount).toBe(1);
  });

  it('7. ju-accepted-cse-lab: matches accepted JU CSE cover with 2 teachers and 1-page invariant', async () => {
    const doc = createDefaultCoverDocument('cse');
    doc.coverType = 'lab-report';
    doc.templateId = 'ju-accepted';
    doc.itemNumber = '01';
    doc.title = 'Implementation of Singly and Doubly Linked Lists';
    doc.courseCode = 'CSE-156';
    doc.courseTitle = 'Data Structures Laboratory';
    doc.yearSemester = '1st Year 2nd Semester Examination 2026';
    doc.dateOfSubmission = '2026-12-28';
    doc.classRoll = '2025-101';
    doc.studentName = 'Example Student';
    doc.registrationNo = '2025-90001';
    doc.session = '2024-25';
    doc.teachers = [
      {
        name: 'Md. Masum Bhuiyan',
        designation: 'Lecturer',
        unitName: 'Department of Computer Science and Engineering',
      },
      {
        name: 'Md. Rafsan Jani',
        designation: 'Associate Professor',
        unitName: 'Department of Computer Science and Engineering',
      },
    ];

    const vm = buildCoverViewModel(doc, { siteLogoDataUrl: SITE_LOGO_DATA_URL });
    expect(vm.compactItemHeading).toBe('Lab Report #01');
    expect(vm.teachers).toHaveLength(2);
    expect(vm.showRegColumn).toBe(true);
    expect(vm.showSessionColumn).toBe(true);

    const pdfRes = await exportCoverToPdf(doc, { siteLogoDataUrl: SITE_LOGO_DATA_URL });
    expect(pdfRes.pageCount).toBe(1);
    expect(pdfRes.overflowed).toBe(false);
    expect(pdfRes.filename).toBe('CSE_CSE-156_LabReport_01.pdf');

    const docxRes = await exportCoverToDocx(doc, { siteLogoDataUrl: SITE_LOGO_DATA_URL });
    expect(docxRes.bytes[0]).toBe(0x50);
    expect(docxRes.bytes[1]).toBe(0x4b);
    expect(docxRes.filename).toBe('CSE_CSE-156_LabReport_01.docx');
  });

  it('8. ju-accepted-bw-print: exports crisp B&W print mode PDF and DOCX', async () => {
    const doc = createDefaultCoverDocument('cse');
    doc.coverType = 'assignment';
    doc.templateId = 'ju-accepted';
    doc.itemNumber = '02';
    doc.title = 'Graph Traversal Algorithms';
    doc.courseCode = 'CSE-204';
    doc.courseTitle = 'Data Structures & Algorithms';
    doc.dateOfSubmission = '2026-12-28';
    doc.studentName = 'Example Student';
    doc.classRoll = '2025-101';
    doc.teachers = [
      {
        name: 'Dr. Jugal Krishna Das',
        designation: 'Professor',
        unitName: 'Department of Computer Science and Engineering',
      },
    ];
    doc.options.printMode = 'bw';

    const vm = buildCoverViewModel(doc, { siteLogoDataUrl: SITE_LOGO_DATA_URL });
    expect(vm.compactItemHeading).toBe('Assignment #02');
    expect(vm.printMode).toBe('bw');
    expect(vm.accentColor).toBe('#111827');

    const pdfRes = await exportCoverToPdf(doc, { siteLogoDataUrl: SITE_LOGO_DATA_URL });
    expect(pdfRes.pageCount).toBe(1);
    expect(pdfRes.overflowed).toBe(false);

    const docxRes = await exportCoverToDocx(doc, { siteLogoDataUrl: SITE_LOGO_DATA_URL });
    expect(docxRes.bytes[0]).toBe(0x50);
    expect(docxRes.bytes[1]).toBe(0x4b);
  });

  it('9. custom-accent-and-sans: applies custom accent and sans font to English PDF', async () => {
    const doc = createDefaultCoverDocument('cse');
    doc.coverType = 'assignment';
    doc.templateId = 'classic-ju';
    doc.title = 'Sans Font & Custom Accent Check';
    doc.courseCode = 'CSE 202';
    doc.courseTitle = 'Operating Systems';
    doc.studentName = 'Student';
    doc.classRoll = '2024-010';
    doc.teachers = [
      {
        name: 'Dr. Teacher',
        designation: 'Professor',
        unitName: 'Department of Computer Science and Engineering',
      },
    ];
    doc.options.accentColor = '#7f1d1d';
    doc.options.fontFamily = 'sans';

    const vm = buildCoverViewModel(doc);
    expect(vm.accentColor).toBe('#7f1d1d');
    expect(vm.fontFamily).toBe('sans');

    const pdfRes = await exportCoverToPdf(doc);
    expect(pdfRes.pageCount).toBe(1);
  });
});
