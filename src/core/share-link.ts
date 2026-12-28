import { deflateSync, inflateSync } from 'fflate';
import { z } from 'zod';
import {
  accentColorSchema,
  type CoverDocument,
  courseLabelModeSchema,
  coverLanguageSchema,
  coverTypeSchema,
  fontFamilySchema,
  printModeSchema,
  sanitizeText,
  teacherInfoSchema,
  templateIdSchema,
  unitIdSchema,
} from './schema';

export const SHARE_LINK_MAX_URL_LENGTH = 1800;
const HASH_PREFIX = '#d=v1.';

/**
 * Strict allowlist for CR share links (FR-08, ADR-03).
 * Zero student PII (studentName, classRoll, registrationNo, session, groupText, submissionMode)
 * and zero uploaded logo data URLs may ever enter this schema.
 */
export const sharePayloadV1Schema = z
  .object({
    v: z.literal(1),
    unitId: unitIdSchema,
    coverType: coverTypeSchema,
    templateId: templateIdSchema,
    courseCode: z.string().max(30),
    courseTitle: z.string().max(150),
    itemNumber: z.string().max(20),
    title: z.string().max(300),
    subtitle: z.string().max(200),
    teachers: z.array(teacherInfoSchema).min(1).max(2),
    dateOfExperiment: z.string().max(10),
    dateOfSubmission: z.string().max(10),
    yearSemester: z.string().max(40),
    options: z.object({
      showBorder: z.boolean(),
      showWatermark: z.boolean(),
      logoMode: z.enum(['none', 'site']),
      showAssessmentTable: z.boolean(),
      courseLabelMode: courseLabelModeSchema,
      coverLanguage: coverLanguageSchema.default('en'),
      printMode: printModeSchema.default('color'),
      accentColor: accentColorSchema.optional(),
      fontFamily: fontFamilySchema.default('serif'),
    }),
  })
  .strict();

export type SharePayloadV1 = z.infer<typeof sharePayloadV1Schema>;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i] as number);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function extractSharePayload(doc: CoverDocument): SharePayloadV1 {
  return {
    v: 1,
    unitId: doc.unitId,
    coverType: doc.coverType,
    templateId: doc.templateId,
    courseCode: sanitizeText(doc.courseCode),
    courseTitle: sanitizeText(doc.courseTitle),
    itemNumber: sanitizeText(doc.itemNumber),
    title: sanitizeText(doc.title, true),
    subtitle: sanitizeText(doc.subtitle),
    teachers: doc.teachers.slice(0, 2).map((t) => ({
      name: sanitizeText(t.name),
      designation: sanitizeText(t.designation),
      unitName: sanitizeText(t.unitName),
    })),
    dateOfExperiment: sanitizeText(doc.dateOfExperiment),
    dateOfSubmission: sanitizeText(doc.dateOfSubmission),
    yearSemester: sanitizeText(doc.yearSemester),
    options: {
      showBorder: doc.options.showBorder,
      showWatermark: doc.options.showWatermark,
      logoMode: doc.options.logoMode === 'upload' ? 'none' : doc.options.logoMode,
      showAssessmentTable: doc.options.showAssessmentTable,
      courseLabelMode: doc.options.courseLabelMode,
      coverLanguage: doc.options.coverLanguage,
      printMode: doc.options.printMode,
      accentColor: doc.options.accentColor,
      fontFamily: doc.options.fontFamily,
    },
  };
}

export function encodeShareLink(
  doc: CoverDocument,
  baseUrl: string,
): { ok: true; url: string; hash: string } | { ok: false; reason: string } {
  const payload = sharePayloadV1Schema.parse(extractSharePayload(doc));
  const jsonBytes = new TextEncoder().encode(JSON.stringify(payload));
  const compressed = deflateSync(jsonBytes, { level: 9 });
  const hash = `${HASH_PREFIX}${bytesToBase64Url(compressed)}`;
  const cleanBase = baseUrl.split('#')[0] ?? baseUrl;
  const url = `${cleanBase}${hash}`;

  if (url.length > SHARE_LINK_MAX_URL_LENGTH) {
    return {
      ok: false,
      reason: `Share link is too long (${url.length} chars; max ${SHARE_LINK_MAX_URL_LENGTH}). Shorten the title or subtitle.`,
    };
  }

  return { ok: true, url, hash };
}

export type DecodeShareResult =
  | { status: 'none' }
  | { status: 'ok'; payload: SharePayloadV1 }
  | { status: 'error'; message: string };

export function decodeShareLink(hash: string): DecodeShareResult {
  if (!hash?.startsWith('#d=')) {
    return { status: 'none' };
  }
  if (!hash.startsWith(HASH_PREFIX)) {
    return {
      status: 'error',
      message: 'This shared link uses a newer or unsupported format. Please refresh the app.',
    };
  }

  try {
    const encoded = hash.slice(HASH_PREFIX.length);
    const compressed = base64UrlToBytes(encoded);
    const inflated = inflateSync(compressed);
    const raw: unknown = JSON.parse(new TextDecoder().decode(inflated));
    const parsed = sharePayloadV1Schema.safeParse(raw);
    if (!parsed.success) {
      return {
        status: 'error',
        message: 'This shared link is incomplete or invalid and could not be loaded.',
      };
    }
    return { status: 'ok', payload: parsed.data };
  } catch {
    return {
      status: 'error',
      message: 'This shared link appears corrupted and could not be decoded.',
    };
  }
}

/**
 * Merges a decoded CR share payload into the current CoverDocument
 * while strictly preserving the recipient's local student profile fields.
 */
export function applySharePayload(current: CoverDocument, payload: SharePayloadV1): CoverDocument {
  return {
    ...current,
    unitId: payload.unitId,
    coverType: payload.coverType,
    templateId: payload.templateId,
    courseCode: payload.courseCode,
    courseTitle: payload.courseTitle,
    itemNumber: payload.itemNumber,
    title: payload.title,
    subtitle: payload.subtitle,
    teachers: payload.teachers.map((t) => ({ ...t })),
    dateOfExperiment: payload.dateOfExperiment,
    dateOfSubmission: payload.dateOfSubmission,
    yearSemester: payload.yearSemester || current.yearSemester,
    options: {
      ...payload.options,
      logoMode: current.options.logoMode === 'upload' ? 'upload' : payload.options.logoMode,
    },
  };
}
