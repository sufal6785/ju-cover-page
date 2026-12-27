import { get, set } from 'idb-keyval';
import type { CoverDocument, StudentProfile } from '../core/schema';
import {
  type CourseHistoryEntry,
  type LocalWorkspaceV1,
  localWorkspaceV1Schema,
  migrateWorkspace,
} from './migrations';

const WORKSPACE_KEY = 'ju-cover-workspace';
const BACKUP_KEY_PREFIX = 'ju-cover-workspace-corrupt-backup';

export async function loadWorkspace(): Promise<LocalWorkspaceV1> {
  try {
    const raw = await get<unknown>(WORKSPACE_KEY);
    const { workspace, quarantined } = migrateWorkspace(raw);
    if (quarantined && raw !== undefined) {
      await set(`${BACKUP_KEY_PREFIX}-${Date.now()}`, raw);
      await set(WORKSPACE_KEY, workspace);
    }
    return workspace;
  } catch {
    return migrateWorkspace(null).workspace;
  }
}

export async function saveWorkspace(workspace: LocalWorkspaceV1): Promise<void> {
  const validated = localWorkspaceV1Schema.parse(workspace);
  await set(WORKSPACE_KEY, validated);
}

export function upsertProfile(
  workspace: LocalWorkspaceV1,
  profile: StudentProfile,
): LocalWorkspaceV1 {
  const exists = workspace.profiles.some((p) => p.id === profile.id);
  const profiles = exists
    ? workspace.profiles.map((p) => (p.id === profile.id ? profile : p))
    : [...workspace.profiles, profile];
  return {
    ...workspace,
    activeProfileId: profile.id,
    profiles,
  };
}

export function deleteProfile(workspace: LocalWorkspaceV1, profileId: string): LocalWorkspaceV1 {
  const profiles = workspace.profiles.filter((p) => p.id !== profileId);
  const activeProfileId =
    workspace.activeProfileId === profileId ? (profiles[0]?.id ?? null) : workspace.activeProfileId;
  return { ...workspace, activeProfileId, profiles };
}

export function recordCourseHistory(
  workspace: LocalWorkspaceV1,
  entry: Omit<CourseHistoryEntry, 'lastUsedAt'>,
): LocalWorkspaceV1 {
  const code = entry.courseCode.trim();
  const title = entry.courseTitle.trim();
  if (!code || !title) return workspace;

  const filtered = workspace.courseHistory.filter(
    (c) => !(c.unitId === entry.unitId && c.courseCode.toLowerCase() === code.toLowerCase()),
  );
  return {
    ...workspace,
    courseHistory: [
      {
        courseCode: code,
        courseTitle: title,
        unitId: entry.unitId,
        lastUsedAt: new Date().toISOString(),
      },
      ...filtered,
    ].slice(0, 50),
  };
}

export function recordRecentCover(
  workspace: LocalWorkspaceV1,
  document: CoverDocument,
): LocalWorkspaceV1 {
  const id = `cover-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const entry = { id, savedAt: new Date().toISOString(), document };
  return {
    ...workspace,
    recentCovers: [entry, ...workspace.recentCovers].slice(0, 20),
  };
}

export function exportWorkspaceJson(workspace: LocalWorkspaceV1): string {
  return JSON.stringify(localWorkspaceV1Schema.parse(workspace), null, 2);
}

export function importWorkspaceJson(rawJson: string): LocalWorkspaceV1 {
  const parsed: unknown = JSON.parse(rawJson);
  return localWorkspaceV1Schema.parse(parsed);
}
