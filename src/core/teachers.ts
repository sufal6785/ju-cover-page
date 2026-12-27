import rawTeachers from '../../data/teachers.json';
import { type TeacherCatalogEntry, teachersCatalogSchema, type UnitId } from './schema';

export const TEACHERS_CATALOG = teachersCatalogSchema.parse(rawTeachers);

/**
 * Returns only active teachers belonging to the selected department/institute (FR-05).
 */
export function getTeachersByUnit(unitId: UnitId): readonly TeacherCatalogEntry[] {
  return TEACHERS_CATALOG.teachers.filter((t) => t.active && t.unitId === unitId);
}

export function getTeacherById(id: string): TeacherCatalogEntry | undefined {
  return TEACHERS_CATALOG.teachers.find((t) => t.id === id);
}
