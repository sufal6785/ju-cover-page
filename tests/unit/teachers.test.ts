import { describe, expect, it } from 'vitest';
import { UNIT_IDS } from '../../src/core/schema';
import {
  getAllFacultyDepartments,
  getTeachersByDepartment,
  getTeachersByUnit,
  TEACHERS_CATALOG,
} from '../../src/core/teachers';

describe('data/teachers.json catalog (all juniv.edu faculty)', () => {
  it('passes strict Zod schema validation with unique IDs and all 8 launch units seeded', () => {
    expect(TEACHERS_CATALOG.teachers.length).toBeGreaterThanOrEqual(500);

    const ids = new Set<string>();
    for (const teacher of TEACHERS_CATALOG.teachers) {
      expect(ids.has(teacher.id)).toBe(false);
      ids.add(teacher.id);
      expect(teacher.sourceUrl).toContain('juniv.edu');
      expect(teacher.departmentName.length).toBeGreaterThan(3);
      expect(teacher.name).not.toMatch(/\b(B\.?Sc|M\.?Sc|Ph\.?D)\b/i);
    }

    for (const unitId of UNIT_IDS) {
      const unitTeachers = getTeachersByUnit(unitId);
      expect(unitTeachers.length).toBeGreaterThan(0);
      expect(unitTeachers.every((t) => t.unitId === unitId)).toBe(true);
    }
  });

  it('lists all JU departments and strictly filters faculty per selected department', () => {
    const departments = getAllFacultyDepartments();
    expect(departments.length).toBeGreaterThanOrEqual(30);

    const cse = getTeachersByUnit('cse');
    const iit = getTeachersByUnit('iit');
    expect(cse.every((t) => t.unitId === 'cse')).toBe(true);
    expect(iit.every((t) => t.unitId === 'iit')).toBe(true);
    expect(cse.some((t) => iit.some((i) => i.id === t.id))).toBe(false);

    const econ = getTeachersByDepartment('econ');
    expect(econ.length).toBeGreaterThan(0);
    expect(econ.every((t) => t.departmentName === 'Department of Economics')).toBe(true);
  });

  it('retains Bangla spelling data (nameBn & departmentNameBn) for future templates', () => {
    const withDeptBn = TEACHERS_CATALOG.teachers.filter((t) => Boolean(t.departmentNameBn));
    const withNameBn = TEACHERS_CATALOG.teachers.filter((t) => Boolean(t.nameBn));
    expect(withDeptBn.length).toBe(TEACHERS_CATALOG.teachers.length);
    expect(withNameBn.length).toBeGreaterThanOrEqual(400);
  });
});
