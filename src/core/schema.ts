import { z } from 'zod';

/** Strip ASCII control chars (except \n and \t) while preserving Unicode safely. */
export function sanitizeText(input: string, allowNewlines = false): string {
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code === 0x7f) continue;
    if (code < 0x20) {
      if (allowNewlines && (code === 0x0a || code === 0x09)) {
        out += input[i];
      }
      continue;
    }
    out += input[i];
  }
  return out;
}

export const UNIT_IDS = [
  'archaeology',
  'bangla',
  'drama',
  'english',
  'fineart',
  'history',
  'ir',
  'jms',
  'philosophy',
  'chem',
  'cse',
  'env',
  'geosc',
  'math',
  'phy',
  'sds',
  'anthro',
  'econ',
  'geography',
  'govpol',
  'pubadmin',
  'urp',
  'bmb',
  'bge',
  'botany',
  'microbiology',
  'pharmacy',
  'phi',
  'zoology',
  'ais',
  'finance',
  'management',
  'marketing',
  'law',
  'iba',
  'iclc',
  'iit',
  'irsgis',
] as const;
export const unitIdSchema = z.enum(UNIT_IDS);
export type UnitId = z.infer<typeof unitIdSchema>;

export const unitEntrySchema = z
  .object({
    id: unitIdSchema,
    shortName: z.string().min(2).max(12),
    officialName: z.string().min(3).max(120),
    unitType: z.enum(['department', 'institute']),
    faculty: z.string().min(3).max(120).nullable(),
    headerLine: z.string().min(3).max(120),
    headerLineBn: z.string().min(2).max(160),
    officialUrl: z.url().refine((u) => u.includes('juniv.edu'), 'Must be a juniv.edu URL'),
    active: z.boolean(),
  })
  .refine(
    (u) => u.unitType !== 'institute' || !/^department of\b/i.test(u.headerLine),
    'Institute headerLine must never start with "Department of"',
  );

export const unitsCatalogSchema = z.object({
  schemaVersion: z.literal(1),
  updatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  institution: z.object({
    name: z.string().min(3),
    location: z.string().min(3),
  }),
  units: z.array(unitEntrySchema).length(38),
});

export type UnitEntry = z.infer<typeof unitEntrySchema>;
export type UnitsCatalog = z.infer<typeof unitsCatalogSchema>;

export const DESIGNATIONS = [
  'Lecturer',
  'Assistant Professor',
  'Associate Professor',
  'Professor',
  'Other',
] as const;
export const designationSchema = z.enum(DESIGNATIONS);
export type Designation = z.infer<typeof designationSchema>;

export const teacherCatalogEntrySchema = z.object({
  id: z.string().min(2).max(120),
  name: z.string().min(2).max(120),
  nameBn: z.string().max(160).optional(),
  designation: designationSchema,
  unitId: z.string().min(2).max(32),
  departmentName: z.string().min(3).max(140),
  departmentNameBn: z.string().max(160).optional(),
  aliases: z.array(z.string()).default([]),
  sourceUrl: z.url().refine((u) => u.includes('juniv.edu'), 'Must be a juniv.edu URL'),
  lastVerifiedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  active: z.boolean(),
});

export const teachersCatalogSchema = z.object({
  schemaVersion: z.literal(1),
  updatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  teachers: z.array(teacherCatalogEntrySchema),
});

export type TeacherCatalogEntry = z.infer<typeof teacherCatalogEntrySchema>;
export type TeachersCatalog = z.infer<typeof teachersCatalogSchema>;

export const COVER_TYPES = ['assignment', 'lab-report', 'report', 'thesis-project'] as const;
export const coverTypeSchema = z.enum(COVER_TYPES);
export type CoverType = z.infer<typeof coverTypeSchema>;

export const TEMPLATE_IDS = ['ju-accepted', 'classic-ju', 'bordered-academic'] as const;
export const templateIdSchema = z.enum(TEMPLATE_IDS);
export type TemplateId = z.infer<typeof templateIdSchema>;

export const submissionModeSchema = z.enum(['individual', 'group']);
export type SubmissionMode = z.infer<typeof submissionModeSchema>;

export const logoModeSchema = z.enum(['none', 'site', 'upload']);
export type LogoMode = z.infer<typeof logoModeSchema>;

export const courseLabelModeSchema = z.enum(['Course Code', 'Course No.']);
export type CourseLabelMode = z.infer<typeof courseLabelModeSchema>;

export const coverLanguageSchema = z.enum(['en', 'bn']);
export type CoverLanguage = z.infer<typeof coverLanguageSchema>;

export const printModeSchema = z.enum(['color', 'bw']);
export type PrintMode = z.infer<typeof printModeSchema>;

export const fontFamilySchema = z.enum(['serif', 'sans']);
export type FontFamilyChoice = z.infer<typeof fontFamilySchema>;

export const accentColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const teacherInfoSchema = z.object({
  name: z.string().max(120),
  designation: z.string().max(80),
  unitName: z.string().max(140),
});
export type TeacherInfo = z.infer<typeof teacherInfoSchema>;

export const templateOptionsSchema = z.object({
  showBorder: z.boolean(),
  showWatermark: z.boolean(),
  logoMode: logoModeSchema,
  showAssessmentTable: z.boolean(),
  courseLabelMode: courseLabelModeSchema,
  coverLanguage: coverLanguageSchema.default('en'),
  printMode: printModeSchema.default('color'),
  accentColor: accentColorSchema.optional(),
  fontFamily: fontFamilySchema.default('serif'),
});
export type TemplateOptions = z.infer<typeof templateOptionsSchema>;

export const studentProfileSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().min(1).max(60),
  unitId: unitIdSchema,
  studentName: z.string().max(100),
  classRoll: z.string().max(30),
  registrationNo: z.string().max(30),
  session: z.string().max(20),
  yearSemester: z.string().max(40),
});
export type StudentProfile = z.infer<typeof studentProfileSchema>;

const isoDateOptionalSchema = z.string().refine((v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v), {
  message: 'Date must be YYYY-MM-DD or empty',
});

export const coverDocumentSchema = z.object({
  unitId: unitIdSchema,
  coverType: coverTypeSchema,
  templateId: templateIdSchema,
  itemNumber: z.string().max(20),
  title: z.string().max(300),
  subtitle: z.string().max(200),
  courseCode: z.string().max(30),
  courseTitle: z.string().max(150),
  submissionMode: submissionModeSchema,
  studentName: z.string().max(100),
  classRoll: z.string().max(30),
  registrationNo: z.string().max(30),
  session: z.string().max(20),
  yearSemester: z.string().max(40),
  groupText: z.string().max(1000),
  teachers: z.array(teacherInfoSchema).min(1).max(2),
  dateOfExperiment: isoDateOptionalSchema,
  dateOfSubmission: isoDateOptionalSchema,
  options: templateOptionsSchema,
});
export type CoverDocument = z.infer<typeof coverDocumentSchema>;
