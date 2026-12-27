import { describe, expect, it } from 'vitest';
import { UNIT_IDS } from '../../src/core/schema';
import { getTeachersByUnit, TEACHERS_CATALOG } from '../../src/core/teachers';

describe('data/teachers.json catalog', () => {
  it('passes strict Zod schema validation with unique IDs and all 8 units seeded', () => {
    expect(TEACHERS_CATALOG.teachers.length).toBeGreaterThanOrEqual(150);

    const ids = new Set<string>();
    for (const teacher of TEACHERS_CATALOG.teachers) {
      expect(ids.has(teacher.id)).toBe(false);
      ids.add(teacher.id);
      expect(teacher.sourceUrl).toContain('juniv.edu');
      expect(teacher.name).not.toMatch(/\b(B\.?Sc|M\.?Sc|Ph\.?D)\b/i);
    }

    for (const unitId of UNIT_IDS) {
      const unitTeachers = getTeachersByUnit(unitId);
      expect(unitTeachers.length).toBeGreaterThan(0);
      expect(unitTeachers.every((t) => t.unitId === unitId)).toBe(true);
    }
  });

  it('strictly filters faculty dropdown lists to the selected unit only', () => {
    const cse = getTeachersByUnit('cse');
    const iit = getTeachersByUnit('iit');

    expect(cse.every((t) => t.unitId === 'cse')).toBe(true);
    expect(iit.every((t) => t.unitId === 'iit')).toBe(true);
    expect(cse.some((t) => iit.some((i) => i.id === t.id))).toBe(false);
  });
});
