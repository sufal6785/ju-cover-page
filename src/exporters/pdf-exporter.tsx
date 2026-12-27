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

function CoverPdfDocument({
  vm,
  tier,
  templateId,
}: {
  vm: CoverViewModel;
  tier: FitTier;
  templateId: CoverDocument['templateId'];
}) {
  const template = getTemplateDefinition(templateId);
  const accent = template.accentColor;

  const styles = StyleSheet.create({
    page: {
      fontFamily: 'Times-Roman',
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
      fontFamily: 'Times-Bold',
      fontSize: tier.universityFontPt,
      color: accent,
      letterSpacing: 0.3,
    },
    location: {
      fontSize: Math.max(8.5, tier.baseFontPt - 1),
      color: '#374151',
    },
    unitHeader: {
      fontFamily: 'Times-Bold',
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
      fontFamily: 'Times-Bold',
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
      fontFamily: 'Times-Bold',
      fontSize: tier.titleFontPt,
      lineHeight: 1.28,
      color: '#0f172a',
      textAlign: 'center',
    },
    subtitle: {
      fontFamily: 'Times-Italic',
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
