import { Document, Image, Page, pdf, StyleSheet, Text, View } from '@react-pdf/renderer';
import { PDFDocument } from 'pdf-lib';
import { FIT_TIERS, type FitTier } from '../core/auto-fit';
import { buildExportFilename } from '../core/filename';
import type { CoverDocument } from '../core/schema';
import {
  buildCoverViewModel,
  type CoverViewModel,
  getTemplateDefinition,
} from '../templates/registry';

export interface PdfExportResult {
  blob: Blob;
  bytes: Uint8Array;
  pageCount: number;
  tier: FitTier;
  overflowed: boolean;
  filename: string;
}

function renderLogoFallbackBadge(tier: FitTier, color: string) {
  const size = Math.round(tier.logoSizePt * 0.72);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.5,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
        marginBottom: 4,
      }}
    >
      <Text
        style={{
          fontFamily: 'Times-Bold',
          fontSize: Math.max(12, Math.round(size * 0.34)),
          color,
        }}
      >
        JU
      </Text>
    </View>
  );
}

function AcceptedJuPdfDocument({ vm, tier }: { vm: CoverViewModel; tier: FitTier }) {
  const isBw = vm.printMode === 'bw';
  const teal = vm.accentColor;
  const navy = isBw ? '#111827' : '#1e3a5f';
  const ruleBlue = isBw ? '#111827' : vm.accentColor;
  const baseFont = vm.fontFamily === 'sans' ? 'Helvetica' : 'Times-Roman';
  const boldFont = vm.fontFamily === 'sans' ? 'Helvetica-Bold' : 'Times-Bold';
  const italicFont = vm.fontFamily === 'sans' ? 'Helvetica-Oblique' : 'Times-Italic';

  const slWidth = '8%';
  const extraCols = (vm.showRegColumn ? 1 : 0) + (vm.showSessionColumn ? 1 : 0);
  const rollWidth = extraCols === 2 ? '18%' : extraCols === 1 ? '22%' : '26%';
  const regWidth = extraCols === 2 ? '20%' : '22%';
  const sessionWidth = extraCols === 2 ? '16%' : '18%';
  const nameWidth =
    extraCols === 2 ? '38%' : vm.showRegColumn ? '48%' : vm.showSessionColumn ? '52%' : '66%';

  const styles = StyleSheet.create({
    page: {
      fontFamily: baseFont,
      fontSize: tier.baseFontPt,
      color: '#111827',
      paddingTop: tier.marginVerticalPt,
      paddingBottom: Math.max(24, Math.round(tier.marginVerticalPt * 0.7)),
      paddingLeft: tier.marginLeftPt,
      paddingRight: tier.marginRightPt,
      position: 'relative',
    },
    frame: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      borderWidth: vm.showBorder ? 1.25 : 0,
      borderColor: teal,
      padding: vm.showBorder ? Math.max(12, tier.gapPt + 4) : 0,
    },
    watermark: {
      position: 'absolute',
      top: '36%',
      left: '26%',
      width: '48%',
      opacity: 0.06,
    },
    topBlock: {
      alignItems: 'center',
      textAlign: 'center',
      gap: Math.max(2, Math.round(tier.gapPt * 0.25)),
    },
    heading: {
      fontFamily: boldFont,
      fontSize: tier.headingFontPt,
      color: '#0f172a',
    },
    title: {
      fontFamily: boldFont,
      fontSize: tier.titleFontPt - 1,
      color: '#0f172a',
      textAlign: 'center',
      marginTop: 2,
      paddingHorizontal: 10,
    },
    subtitle: {
      fontFamily: italicFont,
      fontSize: tier.baseFontPt,
      color: '#334155',
      textAlign: 'center',
    },
    courseBlock: {
      alignItems: 'center',
      textAlign: 'center',
      marginTop: Math.max(6, Math.round(tier.gapPt * 1.1)),
      gap: Math.max(2, Math.round(tier.gapPt * 0.2)),
    },
    italicLine: {
      fontFamily: italicFont,
      fontSize: tier.baseFontPt,
      color: '#111827',
    },
    dateLogoBlock: {
      alignItems: 'center',
      textAlign: 'center',
      marginTop: Math.max(6, Math.round(tier.gapPt * 0.9)),
      gap: Math.max(3, Math.round(tier.gapPt * 0.45)),
    },
    dateText: {
      fontFamily: boldFont,
      fontSize: tier.baseFontPt,
      color: '#0f172a',
    },
    submittedToBlock: {
      alignItems: 'center',
      textAlign: 'center',
      marginTop: Math.max(6, Math.round(tier.gapPt * 0.8)),
      gap: Math.max(2, Math.round(tier.gapPt * 0.35)),
    },
    submittedToHeading: {
      fontFamily: boldFont,
      fontSize: tier.baseFontPt + 0.5,
      color: '#0f172a',
      marginBottom: Math.max(2, Math.round(tier.gapPt * 0.3)),
    },
    teacherName: {
      fontFamily: boldFont,
      fontSize: tier.baseFontPt + 0.5,
      color: navy,
    },
    teacherDetail: {
      fontFamily: italicFont,
      fontSize: Math.max(8.5, tier.baseFontPt - 0.5),
      color: navy,
    },
    amp: {
      fontFamily: boldFont,
      fontSize: tier.baseFontPt + 1,
      color: '#0f172a',
      marginVertical: Math.max(2, Math.round(tier.gapPt * 0.25)),
    },
    tableWrap: {
      marginTop: Math.max(8, Math.round(tier.gapPt * 0.9)),
      borderWidth: 0.9,
      borderColor: '#1f2937',
    },
    tableHeaderRow: {
      flexDirection: 'row',
      backgroundColor: teal,
      borderBottomWidth: 0.9,
      borderColor: '#1f2937',
    },
    tableHeaderSl: {
      width: slWidth,
      backgroundColor: '#0b1215',
      paddingVertical: Math.max(4, Math.round(tier.tableCellPadPt * 1.3)),
      paddingHorizontal: 3,
      borderRightWidth: 0.9,
      borderColor: '#1f2937',
      justifyContent: 'center',
    },
    tableHeaderTextSl: {
      fontFamily: 'Times-Bold',
      fontSize: Math.max(8.5, tier.baseFontPt - 1),
      color: '#ffffff',
      textAlign: 'center',
    },
    tableHeaderCell: {
      paddingVertical: Math.max(4, Math.round(tier.tableCellPadPt * 1.3)),
      paddingHorizontal: 5,
      borderRightWidth: 0.9,
      borderColor: '#1f2937',
      justifyContent: 'center',
    },
    tableHeaderCellLast: {
      paddingVertical: Math.max(4, Math.round(tier.tableCellPadPt * 1.3)),
      paddingHorizontal: 5,
      justifyContent: 'center',
    },
    tableHeaderText: {
      fontFamily: boldFont,
      fontSize: Math.max(8.5, tier.baseFontPt - 1),
      color: isBw ? '#ffffff' : '#111827',
      textAlign: 'center',
    },
    tableRow: {
      flexDirection: 'row',
      borderBottomWidth: 0.8,
      borderColor: '#374151',
      backgroundColor: isBw ? '#ffffff' : '#f3fafa',
    },
    tableRowLast: {
      flexDirection: 'row',
      backgroundColor: isBw ? '#ffffff' : '#f3fafa',
    },
    tableCellSl: {
      width: slWidth,
      backgroundColor: isBw ? '#e5e7eb' : teal,
      paddingVertical: Math.max(4, Math.round(tier.tableCellPadPt * 1.2)),
      paddingHorizontal: 3,
      borderRightWidth: 0.8,
      borderColor: '#374151',
      justifyContent: 'center',
    },
    tableCellTextSl: {
      fontFamily: 'Times-Bold',
      fontSize: Math.max(8.5, tier.groupFontPt),
      color: '#111827',
      textAlign: 'center',
    },
    tableCell: {
      paddingVertical: Math.max(4, Math.round(tier.tableCellPadPt * 1.2)),
      paddingHorizontal: 5,
      borderRightWidth: 0.8,
      borderColor: '#374151',
      justifyContent: 'center',
    },
    tableCellLast: {
      paddingVertical: Math.max(4, Math.round(tier.tableCellPadPt * 1.2)),
      paddingHorizontal: 5,
      justifyContent: 'center',
    },
    tableCellText: {
      fontSize: Math.max(8.5, tier.groupFontPt),
      color: '#111827',
      textAlign: 'center',
    },
    assessmentTable: {
      marginTop: Math.max(6, Math.round(tier.gapPt * 0.5)),
      borderWidth: 0.8,
      borderColor: '#475569',
    },
    aRow: {
      flexDirection: 'row',
      borderBottomWidth: 0.8,
      borderColor: '#475569',
    },
    aRowLast: {
      flexDirection: 'row',
    },
    aCell: {
      flex: 1,
      padding: tier.tableCellPadPt,
      fontSize: tier.tableFontPt,
      borderRightWidth: 0.8,
      borderColor: '#475569',
      textAlign: 'center',
    },
    aCellLast: {
      flex: 1,
      padding: tier.tableCellPadPt,
      fontSize: tier.tableFontPt,
      textAlign: 'center',
    },
    footer: {
      marginTop: Math.max(8, Math.round(tier.gapPt * 0.7)),
      alignItems: 'center',
      textAlign: 'center',
    },
    footerRule: {
      width: '100%',
      borderTopWidth: 1.8,
      borderColor: ruleBlue,
      marginBottom: 5,
    },
    footerText: {
      fontSize: Math.max(8.5, tier.baseFontPt - 1.5),
      color: '#111827',
      lineHeight: 1.32,
    },
  });

  const teacherEntries = vm.teachers.map((teacher, order) => ({
    key: `${teacher.name}|${teacher.designation}|${teacher.unitName}|${order === 0 ? 'primary' : 'secondary'}`,
    teacher,
  }));

  const rowEntries = (() => {
    const counts = new Map<string, number>();
    return vm.studentTableRows.map((row) => {
      const base = `${row.sl}|${row.roll}|${row.name}`;
      const n = (counts.get(base) ?? 0) + 1;
      counts.set(base, n);
      return { key: `${base}#${n}`, row };
    });
  })();

  const logoDim = Math.round(tier.logoSizePt * 1.12);

  return (
    <Document title={vm.title || 'JU Cover Page'} author="JU Cover Page Generator">
      <Page size="A4" style={styles.page}>
        {vm.showWatermark && vm.resolvedLogoDataUrl ? (
          <Image src={vm.resolvedLogoDataUrl} style={styles.watermark} />
        ) : null}

        <View style={styles.frame}>
          <View>
            <View style={styles.topBlock}>
              <Text style={styles.heading}>{vm.compactItemHeading}</Text>
              {vm.title ? (
                <Text style={styles.title}>{`Title: ${vm.title}`}</Text>
              ) : (
                <Text style={styles.title}>Title:</Text>
              )}
              {vm.subtitle ? <Text style={styles.subtitle}>{vm.subtitle}</Text> : null}
            </View>

            <View style={styles.courseBlock}>
              {vm.courseTitleLine ? (
                <Text style={styles.italicLine}>{vm.courseTitleLine}</Text>
              ) : null}
              {vm.courseCodeLine ? (
                <Text style={styles.italicLine}>{vm.courseCodeLine}</Text>
              ) : null}
              {vm.yearSemesterLine ? (
                <Text style={styles.italicLine}>{vm.yearSemesterLine}</Text>
              ) : null}
            </View>

            <View style={styles.dateLogoBlock}>
              {vm.dateOfExperimentLine ? (
                <Text style={styles.dateText}>{vm.dateOfExperimentLine}</Text>
              ) : null}
              {vm.dateOfSubmissionLine ? (
                <Text style={styles.dateText}>{vm.dateOfSubmissionLine}</Text>
              ) : null}
              {vm.resolvedLogoDataUrl ? (
                <Image
                  src={vm.resolvedLogoDataUrl}
                  style={{ width: logoDim, height: logoDim, objectFit: 'contain' }}
                />
              ) : (
                renderLogoFallbackBadge(tier, teal)
              )}
            </View>

            <View style={styles.submittedToBlock}>
              <Text style={styles.submittedToHeading}>
                {vm.isThesis ? 'Supervised by-' : 'Submitted to-'}
              </Text>
              {teacherEntries.map(({ key, teacher }, idx) => (
                <View key={key} style={{ alignItems: 'center' }}>
                  {idx > 0 ? <Text style={styles.amp}>&amp;</Text> : null}
                  {teacher.name ? <Text style={styles.teacherName}>{teacher.name}</Text> : null}
                  {teacher.designation ? (
                    <Text style={styles.teacherDetail}>{teacher.designation}</Text>
                  ) : null}
                  {teacher.unitName ? (
                    <Text style={styles.teacherDetail}>{teacher.unitName}</Text>
                  ) : null}
                  <Text style={styles.teacherDetail}>{vm.universityName}, Savar, Dhaka-1342</Text>
                </View>
              ))}
            </View>
          </View>

          <View>
            <View style={styles.tableWrap}>
              <View style={styles.tableHeaderRow}>
                <View style={styles.tableHeaderSl}>
                  <Text style={styles.tableHeaderTextSl}>Sl</Text>
                </View>
                <View style={[styles.tableHeaderCell, { width: rollWidth }]}>
                  <Text style={styles.tableHeaderText}>Class Roll</Text>
                </View>
                {vm.showRegColumn ? (
                  <View style={[styles.tableHeaderCell, { width: regWidth }]}>
                    <Text style={styles.tableHeaderText}>Reg. No.</Text>
                  </View>
                ) : null}
                {vm.showSessionColumn ? (
                  <View style={[styles.tableHeaderCell, { width: sessionWidth }]}>
                    <Text style={styles.tableHeaderText}>Session</Text>
                  </View>
                ) : null}
                <View style={[styles.tableHeaderCellLast, { width: nameWidth }]}>
                  <Text style={styles.tableHeaderText}>Name</Text>
                </View>
              </View>

              {rowEntries.map(({ key, row }, idx) => (
                <View
                  key={key}
                  style={idx === rowEntries.length - 1 ? styles.tableRowLast : styles.tableRow}
                >
                  <View style={styles.tableCellSl}>
                    <Text style={styles.tableCellTextSl}>{row.sl}</Text>
                  </View>
                  <View style={[styles.tableCell, { width: rollWidth }]}>
                    <Text style={styles.tableCellText}>{row.roll || ' '}</Text>
                  </View>
                  {vm.showRegColumn ? (
                    <View style={[styles.tableCell, { width: regWidth }]}>
                      <Text style={styles.tableCellText}>{row.registrationNo || ' '}</Text>
                    </View>
                  ) : null}
                  {vm.showSessionColumn ? (
                    <View style={[styles.tableCell, { width: sessionWidth }]}>
                      <Text style={styles.tableCellText}>{row.session || ' '}</Text>
                    </View>
                  ) : null}
                  <View style={[styles.tableCellLast, { width: nameWidth }]}>
                    <Text style={styles.tableCellText}>{row.name || ' '}</Text>
                  </View>
                </View>
              ))}
            </View>

            {vm.showAssessmentTable ? (
              <View style={styles.assessmentTable}>
                <View style={styles.aRow}>
                  <Text style={[styles.aCell, { fontFamily: 'Times-Bold' }]}>Criteria / CO</Text>
                  <Text style={[styles.aCell, { fontFamily: 'Times-Bold' }]}>PO Mapping</Text>
                  <Text style={[styles.aCell, { fontFamily: 'Times-Bold' }]}>Max Marks</Text>
                  <Text style={[styles.aCellLast, { fontFamily: 'Times-Bold' }]}>Obtained</Text>
                </View>
                {['CO1', 'CO2', 'CO3', 'CO4'].map((co, i, arr) => (
                  <View key={co} style={i === arr.length - 1 ? styles.aRowLast : styles.aRow}>
                    <Text style={styles.aCell}>{co}</Text>
                    <Text style={styles.aCell}>{`PO${i + 1}`}</Text>
                    <Text style={styles.aCell}> </Text>
                    <Text style={styles.aCellLast}> </Text>
                  </View>
                ))}
              </View>
            ) : null}

            <View style={styles.footer}>
              <View style={styles.footerRule} />
              <Text style={styles.footerText}>{vm.unitHeader}</Text>
              <Text style={styles.footerText}>{vm.universityName}</Text>
              <Text style={styles.footerText}>{vm.universityAddressLine}</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}

function CoverPdfDocument({
  vm,
  tier,
  templateId,
}: {
  vm: CoverViewModel;
  tier: FitTier;
  templateId: CoverDocument['templateId'];
}) {
  if (templateId === 'ju-accepted') {
    return <AcceptedJuPdfDocument vm={vm} tier={tier} />;
  }

  const template = getTemplateDefinition(templateId);
  const accent = vm.accentColor || template.accentColor;
  const baseFont = vm.fontFamily === 'sans' ? 'Helvetica' : 'Times-Roman';
  const boldFont = vm.fontFamily === 'sans' ? 'Helvetica-Bold' : 'Times-Bold';
  const italicFont = vm.fontFamily === 'sans' ? 'Helvetica-Oblique' : 'Times-Italic';

  const styles = StyleSheet.create({
    page: {
      fontFamily: baseFont,
      fontSize: tier.baseFontPt,
      color: '#111827',
      paddingTop: tier.marginVerticalPt,
      paddingBottom: tier.marginVerticalPt,
      paddingLeft: tier.marginLeftPt,
      paddingRight: tier.marginRightPt,
      position: 'relative',
    },
    frame: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      borderWidth: vm.showBorder ? 1.5 : 0,
      borderColor: accent,
      padding: vm.showBorder ? Math.max(12, tier.gapPt + 6) : 0,
    },
    watermark: {
      position: 'absolute',
      top: '34%',
      left: '25%',
      width: '50%',
      opacity: 0.08,
    },
    topStack: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      textAlign: 'center',
      gap: Math.max(2, Math.round(tier.gapPt * 0.35)),
    },
    universityName: {
      fontFamily: boldFont,
      fontSize: tier.universityFontPt,
      color: accent,
      letterSpacing: 0.3,
    },
    location: {
      fontSize: Math.max(8.5, tier.baseFontPt - 1),
      color: '#374151',
    },
    unitHeader: {
      fontFamily: boldFont,
      fontSize: tier.headingFontPt,
      marginTop: 2,
      color: '#111827',
    },
    divider: {
      width: '72%',
      borderBottomWidth: 1,
      borderColor: accent,
      marginTop: Math.max(4, Math.round(tier.gapPt * 0.5)),
      marginBottom: Math.max(4, Math.round(tier.gapPt * 0.4)),
    },
    middleStack: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      textAlign: 'center',
      gap: Math.max(3, Math.round(tier.gapPt * 0.55)),
    },
    headingBadge: {
      borderWidth: 1,
      borderColor: accent,
      paddingVertical: Math.max(3, Math.round(tier.gapPt * 0.3)),
      paddingHorizontal: 18,
      fontFamily: boldFont,
      fontSize: tier.headingFontPt,
      letterSpacing: 1,
      color: accent,
    },
    courseLine: {
      fontSize: tier.baseFontPt,
      color: '#111827',
    },
    titleBox: {
      marginTop: Math.max(2, Math.round(tier.gapPt * 0.3)),
      paddingHorizontal: 6,
      width: '100%',
    },
    title: {
      fontFamily: boldFont,
      fontSize: tier.titleFontPt,
      lineHeight: 1.28,
      color: '#0f172a',
      textAlign: 'center',
    },
    subtitle: {
      fontFamily: italicFont,
      fontSize: tier.baseFontPt,
      color: '#334155',
      textAlign: 'center',
      marginTop: 2,
    },
    columns: {
      display: 'flex',
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'stretch',
      gap: 12,
      marginTop: Math.max(6, Math.round(tier.gapPt * 0.7)),
    },
    colBox: {
      flex: 1,
      borderWidth: template.boxedInfoBlocks || vm.showBorder ? 1 : 0,
      borderTopWidth: 1,
      borderColor: template.boxedInfoBlocks || vm.showBorder ? accent : '#94a3b8',
      padding:
        template.boxedInfoBlocks || vm.showBorder ? Math.max(7, Math.round(tier.gapPt * 0.7)) : 6,
      gap: 2,
    },
    colHeading: {
      fontFamily: 'Times-Bold',
      fontSize: Math.max(9.5, tier.baseFontPt),
      color: accent,
      marginBottom: 3,
      textDecoration: 'underline',
    },
    rowText: {
      fontSize: Math.max(8.5, tier.baseFontPt - 0.5),
      lineHeight: 1.32,
    },
    groupText: {
      fontSize: tier.groupFontPt,
      lineHeight: 1.26,
    },
    teacherBlock: {
      marginBottom: 5,
    },
    bold: {
      fontFamily: 'Times-Bold',
    },
    assessmentTable: {
      marginTop: Math.max(6, Math.round(tier.gapPt * 0.6)),
      borderWidth: 1,
      borderColor: '#475569',
    },
    tableRow: {
      flexDirection: 'row',
      borderBottomWidth: 1,
      borderColor: '#475569',
    },
    tableRowLast: {
      flexDirection: 'row',
    },
    tableCell: {
      flex: 1,
      padding: tier.tableCellPadPt,
      fontSize: tier.tableFontPt,
      borderRightWidth: 1,
      borderColor: '#475569',
      textAlign: 'center',
    },
    tableCellLast: {
      flex: 1,
      padding: tier.tableCellPadPt,
      fontSize: tier.tableFontPt,
      textAlign: 'center',
    },
    footerDates: {
      marginTop: Math.max(6, Math.round(tier.gapPt * 0.7)),
      alignItems: 'center',
      textAlign: 'center',
      gap: 2,
    },
    dateLine: {
      fontFamily: 'Times-Bold',
      fontSize: tier.baseFontPt,
      color: '#111827',
    },
  });

  const groupEntries = (() => {
    const counts = new Map<string, number>();
    return vm.groupLines.map((line) => {
      const n = (counts.get(line) ?? 0) + 1;
      counts.set(line, n);
      return { key: `${line}#${n}`, line };
    });
  })();

  const teacherEntries = vm.teachers.map((teacher, order) => ({
    key: `${teacher.name}|${teacher.designation}|${teacher.unitName}|${order === 0 ? 'primary' : 'secondary'}`,
    teacher,
  }));

  const submittedByBlock = (
    <View style={styles.colBox}>
      <Text style={styles.colHeading}>{vm.submittedByLabel}</Text>
      {vm.isGroup ? (
        <>
          {groupEntries.map((entry) => (
            <Text key={entry.key} style={styles.groupText}>
              {entry.line}
            </Text>
          ))}
          {vm.studentRows.map((row) => (
            <Text key={row.label} style={styles.rowText}>
              <Text style={styles.bold}>{row.label}: </Text>
              {row.value}
            </Text>
          ))}
        </>
      ) : (
        vm.studentRows.map((row) => (
          <Text key={row.label} style={styles.rowText}>
            <Text style={styles.bold}>{row.label}: </Text>
            {row.value}
          </Text>
        ))
      )}
    </View>
  );

  const submittedToBlock = (
    <View style={styles.colBox}>
      <Text style={styles.colHeading}>{vm.submittedToLabel}</Text>
      {teacherEntries.map(({ key, teacher }) => (
        <View key={key} style={styles.teacherBlock}>
          {teacher.name ? <Text style={[styles.rowText, styles.bold]}>{teacher.name}</Text> : null}
          {teacher.designation ? <Text style={styles.rowText}>{teacher.designation}</Text> : null}
          {teacher.unitName ? <Text style={styles.rowText}>{teacher.unitName}</Text> : null}
        </View>
      ))}
    </View>
  );

  return (
    <Document title={vm.title || 'JU Cover Page'} author="JU Cover Page Generator">
      <Page size="A4" style={styles.page}>
        {vm.showWatermark && vm.resolvedLogoDataUrl ? (
          <Image src={vm.resolvedLogoDataUrl} style={styles.watermark} />
        ) : null}
        <View style={styles.frame}>
          <View style={styles.topStack}>
            {vm.resolvedLogoDataUrl ? (
              <Image
                src={vm.resolvedLogoDataUrl}
                style={{ width: tier.logoSizePt, height: tier.logoSizePt, objectFit: 'contain' }}
              />
            ) : (
              renderLogoFallbackBadge(tier, accent)
            )}
            <Text style={styles.universityName}>{vm.universityName}</Text>
            <Text style={styles.location}>{vm.universityLocation}</Text>
            <Text style={styles.unitHeader}>{vm.unitHeader}</Text>
            <View style={styles.divider} />
          </View>

          <View style={styles.middleStack}>
            <Text style={styles.headingBadge}>{vm.heading}</Text>
            {vm.itemLine ? (
              <Text style={[styles.courseLine, styles.bold]}>{vm.itemLine}</Text>
            ) : null}
            {vm.leadLine ? (
              <Text style={[styles.subtitle, { marginTop: 2 }]}>{vm.leadLine}</Text>
            ) : null}
            {vm.courseCodeLine ? (
              <Text style={styles.courseLine}>
                <Text style={styles.bold}>{vm.courseCodeLine}</Text>
              </Text>
            ) : null}
            {vm.courseTitleLine ? (
              <Text style={styles.courseLine}>{vm.courseTitleLine}</Text>
            ) : null}

            <View style={styles.titleBox}>
              {vm.title ? <Text style={styles.title}>{vm.title}</Text> : null}
              {vm.subtitle ? <Text style={styles.subtitle}>{vm.subtitle}</Text> : null}
            </View>
          </View>

          <View>
            <View style={styles.columns}>
              {vm.isThesis ? (
                <>
                  {submittedToBlock}
                  {submittedByBlock}
                </>
              ) : (
                <>
                  {submittedByBlock}
                  {submittedToBlock}
                </>
              )}
            </View>

            {vm.showAssessmentTable ? (
              <View style={styles.assessmentTable}>
                <View style={styles.tableRow}>
                  <Text style={[styles.tableCell, styles.bold]}>Criteria / CO</Text>
                  <Text style={[styles.tableCell, styles.bold]}>PO Mapping</Text>
                  <Text style={[styles.tableCell, styles.bold]}>Max Marks</Text>
                  <Text style={[styles.tableCellLast, styles.bold]}>Obtained</Text>
                </View>
                {['CO1', 'CO2', 'CO3', 'CO4'].map((co, i, arr) => (
                  <View
                    key={co}
                    style={i === arr.length - 1 ? styles.tableRowLast : styles.tableRow}
                  >
                    <Text style={styles.tableCell}>{co}</Text>
                    <Text style={styles.tableCell}>{`PO${i + 1}`}</Text>
                    <Text style={styles.tableCell}> </Text>
                    <Text style={styles.tableCellLast}> </Text>
                  </View>
                ))}
              </View>
            ) : null}

            <View style={styles.footerDates}>
              {vm.dateOfExperimentLine ? (
                <Text style={styles.dateLine}>{vm.dateOfExperimentLine}</Text>
              ) : null}
              {vm.dateOfSubmissionLine ? (
                <Text style={styles.dateLine}>{vm.dateOfSubmissionLine}</Text>
              ) : null}
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}

/**
 * Generates an A4 vector PDF using deterministic T0 -> T4 auto-fit tiers.
 * Always verifies `pageCount` via `pdf-lib` (FR-06, TC-BUG-01).
 */
export async function exportCoverToPdf(
  doc: CoverDocument,
  options?: {
    siteLogoDataUrl?: string | null;
    customLogoDataUrl?: string | null;
  },
): Promise<PdfExportResult> {
  const vm = buildCoverViewModel(doc, options);
  const filename = buildExportFilename(doc, 'pdf');

  let lastResult: PdfExportResult | null = null;

  for (const tier of FIT_TIERS) {
    const blob = await pdf(
      <CoverPdfDocument vm={vm} tier={tier} templateId={doc.templateId} />,
    ).toBlob();
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const parsedPdf = await PDFDocument.load(bytes);
    const pageCount = parsedPdf.getPageCount();

    lastResult = {
      blob,
      bytes,
      pageCount,
      tier,
      overflowed: pageCount > 1,
      filename,
    };

    if (pageCount === 1) {
      return lastResult;
    }
  }

  return lastResult as PdfExportResult;
}
