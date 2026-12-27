import { z } from 'zod';
import { coverDocumentSchema, studentProfileSchema, unitIdSchema } from '../core/schema';

export const courseHistoryEntrySchema = z.object({
  courseCode: z.string().min(1).max(30),
  courseTitle: z.string().min(1).max(150),
  unitId: unitIdSchema,
  lastUsedAt: z.string(),
});
export type CourseHistoryEntry = z.infer<typeof courseHistoryEntrySchema>;

export const recentCoverEntrySchema = z.object({
  id: z.string().min(1).max(80),
  savedAt: z.string(),
  document: coverDocumentSchema,
});
export type RecentCoverEntry = z.infer<typeof recentCoverEntrySchema>;

export const localWorkspaceV1Schema = z.object({
  schemaVersion: z.literal(1),
  activeProfileId: z.string().nullable(),
  profiles: z.array(studentProfileSchema),
  customLogoDataUrl: z.string().max(2_000_000).nullable(),
  courseHistory: z.array(courseHistoryEntrySchema).max(50),
  recentCovers: z.array(recentCoverEntrySchema).max(20),
});
export type LocalWorkspaceV1 = z.infer<typeof localWorkspaceV1Schema>;

export function createEmptyWorkspace(): LocalWorkspaceV1 {
  return {
    schemaVersion: 1,
    activeProfileId: null,
    profiles: [],
    customLogoDataUrl: null,
    courseHistory: [],
    recentCovers: [],
  };
}

/**
 * Pure deterministic migrator for IndexedDB workspace data (ADR-04).
 * Never crashes on corrupt blobs; reports `quarantined: true` so the caller
 * can back up the raw payload before resetting to defaults.
 */
export function migrateWorkspace(raw: unknown): {
  workspace: LocalWorkspaceV1;
  quarantined: boolean;
} {
  if (raw === undefined || raw === null) {
    return { workspace: createEmptyWorkspace(), quarantined: false };
  }

  const parsed = localWorkspaceV1Schema.safeParse(raw);
  if (parsed.success) {
    return { workspace: parsed.data, quarantined: false };
  }

  return { workspace: createEmptyWorkspace(), quarantined: true };
}
