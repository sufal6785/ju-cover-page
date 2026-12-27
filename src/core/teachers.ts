import rawTeachers from '../../data/teachers.json';
import { type TeacherCatalogEntry, teachersCatalogSchema, type UnitId } from './schema';

export const TEACHERS_CATALOG = teachersCatalogSchema.parse(rawTeachers);

export interface FacultyDepartmentOption {
  unitId: string;
  departmentName: string;
  count: number;
}

/**
 * Returns only active teachers belonging to the selected launch unit (FR-05).
 */
export function getTeachersByUnit(unitId: UnitId): readonly TeacherCatalogEntry[] {
  return TEACHERS_CATALOG.teachers.filter((t) => t.active && t.unitId === unitId);
}

/**
 * Returns only active teachers belonging to any JU department/institute slug
 * (used by Non-Departmental Course mode).
 */
export function getTeachersByDepartment(departmentId: string): readonly TeacherCatalogEntry[] {
  return TEACHERS_CATALOG.teachers.filter((t) => t.active && t.unitId === departmentId);
}

/**
 * Lists all distinct JU departments & institutes present in data/teachers.json,
 * sorted alphabetically for the Non-Departmental Course dropdown.
 */
export function getAllFacultyDepartments(): readonly FacultyDepartmentOption[] {
  const map = new Map<string, FacultyDepartmentOption>();
  for (const t of TEACHERS_CATALOG.teachers) {
    if (!t.active) continue;
    const existing = map.get(t.unitId);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(t.unitId, {
        unitId: t.unitId,
        departmentName: t.departmentName,
        count: 1,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.departmentName.localeCompare(b.departmentName));
}

export function getTeacherById(id: string): TeacherCatalogEntry | undefined {
  return TEACHERS_CATALOG.teachers.find((t) => t.id === id);
}
