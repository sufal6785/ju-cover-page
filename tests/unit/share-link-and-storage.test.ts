import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createDefaultCoverDocument } from '../../src/core/defaults';
import {
  applySharePayload,
  decodeShareLink,
  encodeShareLink,
  SHARE_LINK_MAX_URL_LENGTH,
} from '../../src/core/share-link';
import {
  deleteProfile,
  exportWorkspaceJson,
  importWorkspaceJson,
  loadWorkspace,
  recordCourseHistory,
  recordRecentCover,
  saveWorkspace,
  upsertProfile,
} from '../../src/storage/db';
import { createEmptyWorkspace, migrateWorkspace } from '../../src/storage/migrations';

describe('share-link codec (FR-08, ADR-03)', () => {
  it('roundtrips non-PII fields and strictly excludes ALL student PII and uploaded logo', () => {
    const doc = createDefaultCoverDocument('cse');
    doc.title = 'Graph Algorithms Assignment';
    doc.courseCode = 'CSE 3102';
    doc.courseTitle = 'Design and Analysis of Algorithms';
    doc.itemNumber = '02';
    doc.studentName = 'SECRET STUDENT NAME';
    doc.classRoll = '2021-99999';
    doc.registrationNo = 'REG-88888';
    doc.session = '2021-22';
    doc.groupText = 'Alice\nBob';
    doc.options.logoMode = 'upload';
    doc.teachers = [
      {
        name: 'Dr. Jugal Krishna Das',
        designation: 'Professor',
        unitName: 'Department of Computer Science and Engineering',
      },
    ];

    const encoded = encodeShareLink(doc, 'https://sufal6785.github.io/ju-cover-page/');
    expect(encoded.ok).toBe(true);
    if (!encoded.ok) return;

    expect(encoded.url.length).toBeLessThanOrEqual(SHARE_LINK_MAX_URL_LENGTH);

    const decoded = decodeShareLink(encoded.hash);
    expect(decoded.status).toBe('ok');
    if (decoded.status !== 'ok') return;

    const rawKeys = Object.keys(decoded.payload);
    for (const forbidden of [
      'studentName',
      'classRoll',
      'registrationNo',
      'session',
      'groupText',
      'submissionMode',
      'customLogoDataUrl',
    ]) {
      expect(rawKeys).not.toContain(forbidden);
    }
    expect(decoded.payload.options.logoMode).toBe('none');

    // Hydrating preserves recipient's own student profile!
    const recipient = createDefaultCoverDocument('phy');
    recipient.studentName = 'Recipient Name';
    recipient.classRoll = '2022-111';
    recipient.registrationNo = 'REG-111';
    recipient.session = '2022-23';

    const hydrated = applySharePayload(recipient, decoded.payload);
    expect(hydrated.courseCode).toBe('CSE 3102');
    expect(hydrated.title).toBe('Graph Algorithms Assignment');
    expect(hydrated.studentName).toBe('Recipient Name');
    expect(hydrated.classRoll).toBe('2022-111');
    expect(hydrated.registrationNo).toBe('REG-111');
    expect(hydrated.session).toBe('2022-23');
  });

  it('rejects unknown payload versions and corrupt hashes gracefully', () => {
    expect(decodeShareLink('')).toEqual({ status: 'none' });
    expect(decodeShareLink('#d=v99.abc').status).toBe('error');
    expect(decodeShareLink('#d=v1.not-valid-base64!!!').status).toBe('error');
  });
});

describe('workspace migrations & IndexedDB storage', () => {
  it('quarantines corrupt workspace blobs cleanly', () => {
    const result = migrateWorkspace({ broken: true });
    expect(result.quarantined).toBe(true);
    expect(result.workspace.schemaVersion).toBe(1);
    expect(result.workspace.profiles).toEqual([]);
  });

  it('persists profiles, course history, recent covers, and JSON backup roundtrip', async () => {
    let ws = createEmptyWorkspace();
    ws = upsertProfile(ws, {
      id: 'p1',
      label: 'My Profile',
      unitId: 'cse',
      studentName: 'Jane Doe',
      classRoll: '2021-101',
      registrationNo: 'REG-101',
      session: '2021-22',
      yearSemester: '3rd Year, 1st Sem',
    });
    ws = recordCourseHistory(ws, {
      unitId: 'cse',
      courseCode: 'CSE 3102',
      courseTitle: 'Algorithms',
    });
    ws = recordRecentCover(ws, createDefaultCoverDocument('cse'));

    await saveWorkspace(ws);
    const loaded = await loadWorkspace();
    expect(loaded.profiles).toHaveLength(1);
    expect(loaded.courseHistory).toHaveLength(1);
    expect(loaded.recentCovers).toHaveLength(1);

    const exported = exportWorkspaceJson(loaded);
    const reimported = importWorkspaceJson(exported);
    expect(reimported.profiles[0]?.studentName).toBe('Jane Doe');

    const afterDelete = deleteProfile(reimported, 'p1');
    expect(afterDelete.profiles).toHaveLength(0);
    expect(afterDelete.activeProfileId).toBeNull();
  });
});
