import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { buildExportFilename } from '../core/filename';
import type { CoverDocument } from '../core/schema';
import { buildCoverViewModel, getTemplateDefinition } from '../templates/registry';

export interface DocxExportResult {
  blob: Blob;
  bytes: Uint8Array;
  filename: string;
}

function dataUrlToImageBytes(dataUrl: string): {
  data: Uint8Array;
  type: 'png' | 'jpg';
} | null {
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg);base64,(.+)$/i);
  if (!match?.[1] || !match[2]) return null;
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return {
    data: bytes,
    type: match[1].toLowerCase() === 'png' ? 'png' : 'jpg',
  };
}

/**
 * Generates an editable A4 `.docx` cover page from the exact same
 * CoverViewModel used by the preview and PDF exporter (FR-14).
 */
export async function exportCoverToDocx(
  doc: CoverDocument,
  options?: {
    siteLogoDataUrl?: string | null;
    customLogoDataUrl?: string | null;
  },
): Promise<DocxExportResult> {
  const vm = buildCoverViewModel(doc, options);
  const template = getTemplateDefinition(doc.templateId);
  const accentHex = template.accentColor.replace('#', '');
  const filename = buildExportFilename(doc, 'docx');

  const headerChildren: Paragraph[] = [];

  if (vm.resolvedLogoDataUrl) {
    const img = dataUrlToImageBytes(vm.resolvedLogoDataUrl);
    if (img) {
      headerChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 140 },
          children: [
            new ImageRun({
              type: img.type,
              data: img.data,
              transformation: { width: 88, height: 88 },
            }),
          ],
        }),
      );
    }
  }

  headerChildren.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: vm.universityName,
          bold: true,
          size: 36,
          font: 'Times New Roman',
          color: accentHex,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: vm.universityLocation,
          size: 22,
          font: 'Times New Roman',
          color: '374151',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 280 },
      border: {
        bottom: { color: accentHex, size: 8, style: BorderStyle.SINGLE, space: 12 },
      },
      children: [
        new TextRun({
          text: vm.unitHeader,
          bold: true,
          size: 26,
          font: 'Times New Roman',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 240, after: 180 },
      children: [
        new TextRun({
          text: vm.heading,
          bold: true,
          size: 28,
          font: 'Times New Roman',
          color: accentHex,
        }),
      ],
    }),
  );

  if (vm.itemLine) {
    headerChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 100 },
        children: [
          new TextRun({ text: vm.itemLine, bold: true, size: 24, font: 'Times New Roman' }),
        ],
      }),
    );
  }

  if (vm.leadLine) {
    headerChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 100 },
        children: [
          new TextRun({ text: vm.leadLine, italics: true, size: 22, font: 'Times New Roman' }),
        ],
      }),
    );
  }

  if (vm.courseCodeLine) {
    headerChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 60 },
        children: [
          new TextRun({ text: vm.courseCodeLine, bold: true, size: 24, font: 'Times New Roman' }),
        ],
      }),
    );
  }

  if (vm.courseTitleLine) {
    headerChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 220 },
        children: [new TextRun({ text: vm.courseTitleLine, size: 24, font: 'Times New Roman' })],
      }),
    );
  }

  if (vm.title) {
    headerChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 120, after: vm.subtitle ? 80 : 320 },
        children: [new TextRun({ text: vm.title, bold: true, size: 32, font: 'Times New Roman' })],
      }),
    );
  }

  if (vm.subtitle) {
    headerChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 320 },
        children: [
          new TextRun({ text: vm.subtitle, italics: true, size: 24, font: 'Times New Roman' }),
        ],
      }),
    );
  }

  const cellBorder =
    template.boxedInfoBlocks || vm.showBorder
      ? { style: BorderStyle.SINGLE, size: 6, color: accentHex }
      : { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };

  const tableBorders = {
    top: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
    bottom: cellBorder,
    left: cellBorder,
    right: cellBorder,
  };

  const submittedByParas: Paragraph[] = [
    new Paragraph({
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: vm.submittedByLabel,
          bold: true,
          underline: {},
          size: 24,
          font: 'Times New Roman',
          color: accentHex,
        }),
      ],
    }),
  ];

  if (vm.isGroup) {
    for (const line of vm.groupLines) {
      submittedByParas.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [new TextRun({ text: line, size: 21, font: 'Times New Roman' })],
        }),
      );
    }
  }

  for (const row of vm.studentRows) {
    submittedByParas.push(
      new Paragraph({
        spacing: { after: 50 },
        children: [
          new TextRun({ text: `${row.label}: `, bold: true, size: 22, font: 'Times New Roman' }),
          new TextRun({ text: row.value, size: 22, font: 'Times New Roman' }),
        ],
      }),
    );
  }

  const submittedToParas: Paragraph[] = [
    new Paragraph({
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: vm.submittedToLabel,
          bold: true,
          underline: {},
          size: 24,
          font: 'Times New Roman',
          color: accentHex,
        }),
      ],
    }),
  ];

  for (const teacher of vm.teachers) {
    if (teacher.name) {
      submittedToParas.push(
        new Paragraph({
          spacing: { after: 20 },
          children: [
            new TextRun({ text: teacher.name, bold: true, size: 22, font: 'Times New Roman' }),
          ],
        }),
      );
    }
    if (teacher.designation) {
      submittedToParas.push(
        new Paragraph({
          spacing: { after: 20 },
          children: [new TextRun({ text: teacher.designation, size: 22, font: 'Times New Roman' })],
        }),
      );
    }
    if (teacher.unitName) {
      submittedToParas.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [new TextRun({ text: teacher.unitName, size: 22, font: 'Times New Roman' })],
        }),
      );
    }
  }

  const leftCell = new TableCell({
    width: { size: 50, type: WidthType.PERCENTAGE },
    borders: tableBorders,
    margins: { top: 140, bottom: 140, left: 160, right: 160 },
    children: vm.isThesis ? submittedToParas : submittedByParas,
  });

  const rightCell = new TableCell({
    width: { size: 50, type: WidthType.PERCENTAGE },
    borders: tableBorders,
    margins: { top: 140, bottom: 140, left: 160, right: 160 },
    children: vm.isThesis ? submittedByParas : submittedToParas,
  });

  const children: Array<Paragraph | Table> = [
    ...headerChildren,
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [new TableRow({ children: [leftCell, rightCell] })],
    }),
  ];

  if (vm.showAssessmentTable) {
    const borderSpec = { style: BorderStyle.SINGLE, size: 4, color: '475569' };
    const mkCell = (text: string, bold = false) =>
      new TableCell({
        width: { size: 25, type: WidthType.PERCENTAGE },
        borders: { top: borderSpec, bottom: borderSpec, left: borderSpec, right: borderSpec },
        margins: { top: 60, bottom: 60, left: 80, right: 80 },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text, bold, size: 19, font: 'Times New Roman' })],
          }),
        ],
      });

    children.push(
      new Paragraph({ spacing: { before: 220 }, children: [] }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              mkCell('Criteria / CO', true),
              mkCell('PO Mapping', true),
              mkCell('Max Marks', true),
              mkCell('Obtained', true),
            ],
          }),
          ...['CO1', 'CO2', 'CO3', 'CO4'].map(
            (co, idx) =>
              new TableRow({
                children: [mkCell(co), mkCell(`PO${idx + 1}`), mkCell(' '), mkCell(' ')],
              }),
          ),
        ],
      }),
    );
  }

  const dateParas: Paragraph[] = [];
  if (vm.dateOfExperimentLine) {
    dateParas.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 280, after: 40 },
        children: [
          new TextRun({
            text: vm.dateOfExperimentLine,
            bold: true,
            size: 24,
            font: 'Times New Roman',
          }),
        ],
      }),
    );
  }
  if (vm.dateOfSubmissionLine) {
    dateParas.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: vm.dateOfExperimentLine ? 40 : 280 },
        children: [
          new TextRun({
            text: vm.dateOfSubmissionLine,
            bold: true,
            size: 24,
            font: 'Times New Roman',
          }),
        ],
      }),
    );
  }

  const pageBorders = vm.showBorder
    ? {
        pageBorderTop: { style: BorderStyle.SINGLE, size: 12, color: accentHex, space: 24 },
        pageBorderBottom: { style: BorderStyle.SINGLE, size: 12, color: accentHex, space: 24 },
        pageBorderLeft: { style: BorderStyle.SINGLE, size: 12, color: accentHex, space: 24 },
        pageBorderRight: { style: BorderStyle.SINGLE, size: 12, color: accentHex, space: 24 },
      }
    : undefined;

  const docxDoc = new Document({
    creator: 'JU Cover Page Generator',
    title: vm.title || 'JU Cover Page',
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906, // A4 width in twips (210mm)
              height: 16838, // A4 height in twips (297mm)
            },
            margin: {
              top: 1134, // 20mm
              bottom: 1134,
              left: 1417, // 25mm binding margin
              right: 1134,
            },
            borders: pageBorders,
          },
        },
        children: [...children, ...dateParas],
      },
    ],
  });

  const blob = await Packer.toBlob(docxDoc);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return { blob, bytes, filename };
}
