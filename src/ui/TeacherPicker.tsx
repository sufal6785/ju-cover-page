import { useMemo, useState } from 'react';
import { formatUnitHeader } from '../core/defaults';
import { DESIGNATIONS, type TeacherInfo, type UnitId } from '../core/schema';
import { getAllFacultyDepartments, getTeachersByDepartment } from '../core/teachers';
import { SelectField, type SelectGroup, type SelectOption } from './SelectField';

const EXTERNAL_DEPT_VALUE = '__external__';

interface TeacherPickerProps {
  label: string;
  unitId: UnitId;
  value: TeacherInfo;
  onChange: (next: TeacherInfo) => void;
  onRemove?: () => void;
  error?: string;
}

/**
 * Department-filtered faculty dropdown (FR-05) with:
 * - Default: strictly filtered to the student's selected department/institute.
 * - "Non-Departmental Course" toggle: pick ANY of the 38 JU departments/institutes
 *   from juniv.edu, OR choose "External / Other University" to type manually.
 */
export function TeacherPicker({
  label,
  unitId,
  value,
  onChange,
  onRemove,
  error,
}: TeacherPickerProps) {
  const allDepartments = useMemo(() => getAllFacultyDepartments(), []);
  const [nonDepartmental, setNonDepartmental] = useState(false);
  const [selectedDeptId, setSelectedDeptId] = useState<string>(unitId);
  const [manualMode, setManualMode] = useState(false);

  const effectiveDeptId = nonDepartmental ? selectedDeptId : unitId;
  const isExternal = nonDepartmental && selectedDeptId === EXTERNAL_DEPT_VALUE;
  const showManualInputs = manualMode || isExternal;

  const facultyList = useMemo(
    () => (isExternal ? [] : getTeachersByDepartment(effectiveDeptId)),
    [effectiveDeptId, isExternal],
  );

  const activeDeptName = useMemo(() => {
    if (isExternal) return '';
    const match = allDepartments.find((d) => d.unitId === effectiveDeptId);
    return match?.departmentName ?? formatUnitHeader(unitId);
  }, [allDepartments, effectiveDeptId, isExternal, unitId]);

  const deptGroups: readonly SelectGroup[] = useMemo(
    () => [
      {
        label: 'Jahangirnagar University (38 Units)',
        options: allDepartments.map((d) => ({
          value: d.unitId,
          label: d.departmentName,
          sublabel: `${d.count} faculty`,
        })),
      },
      {
        label: 'Outside University',
        options: [
          {
            value: EXTERNAL_DEPT_VALUE,
            label: 'External / Other University',
            sublabel: 'Enter name, designation, and university manually',
          },
        ],
      },
    ],
    [allDepartments],
  );

  const facultyOptions: readonly SelectOption[] = useMemo(
    () => [
      { value: '', label: '-- Choose a teacher --' },
      ...facultyList.map((t) => ({
        value: t.id,
        label: t.name,
        sublabel: t.designation,
      })),
    ],
    [facultyList],
  );

  const designationOptions: readonly SelectOption[] = useMemo(
    () => [
      { value: '', label: 'Select designation' },
      ...DESIGNATIONS.map((d) => ({ value: d, label: d })),
    ],
    [],
  );

  const matchedTeacher = facultyList.find(
    (t) => t.name === value.name && t.designation === value.designation,
  );

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 transition-colors duration-150 dark:border-slate-700 dark:bg-slate-800/50">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="select-none text-sm font-semibold text-slate-800 dark:text-slate-100">
          {label}
        </span>
        <div className="flex items-center gap-2">
          {!isExternal ? (
            <button
              type="button"
              onClick={() => setManualMode((prev) => !prev)}
              className="cursor-pointer text-xs font-medium text-teal-800 underline underline-offset-2 transition-colors hover:text-teal-950 dark:text-teal-400 dark:hover:text-teal-300"
            >
              {manualMode ? 'Use faculty dropdown' : 'Enter manually'}
            </button>
          ) : null}
          {onRemove ? (
            <button
              type="button"
              onClick={onRemove}
              className="cursor-pointer text-xs font-medium text-rose-700 transition-colors hover:text-rose-900 dark:text-rose-400 dark:hover:text-rose-300"
            >
              Remove
            </button>
          ) : null}
        </div>
      </div>

      {/* Non-Departmental / External Faculty toggle */}
      <label className="flex cursor-pointer select-none items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-teal-600 hover:bg-teal-50/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-500 dark:hover:bg-teal-950/30">
        <input
          type="checkbox"
          className="accent-teal-800 dark:accent-teal-500"
          checked={nonDepartmental}
          onChange={(e) => {
            const next = e.target.checked;
            setNonDepartmental(next);
            if (!next) {
              setSelectedDeptId(unitId);
              setManualMode(false);
              onChange({ name: '', designation: '', unitName: formatUnitHeader(unitId) });
            } else {
              setSelectedDeptId(unitId);
            }
          }}
        />
        <span>Non-Departmental Course / External Faculty</span>
      </label>

      {nonDepartmental ? (
        <SelectField
          label="Teacher's Department / Institute"
          value={selectedDeptId}
          groups={deptGroups}
          searchable
          searchPlaceholder="Search department or institute..."
          onChange={(nextDept) => {
            setSelectedDeptId(nextDept);
            if (nextDept === EXTERNAL_DEPT_VALUE) {
              setManualMode(true);
              onChange({ name: '', designation: '', unitName: '' });
            } else {
              setManualMode(false);
              const deptName =
                allDepartments.find((d) => d.unitId === nextDept)?.departmentName ?? '';
              onChange({ name: '', designation: '', unitName: deptName });
            }
          }}
        />
      ) : null}

      {!showManualInputs ? (
        <div className="space-y-1.5">
          <SelectField
            label={`Select Faculty (${facultyList.length})`}
            value={matchedTeacher?.id ?? ''}
            options={facultyOptions}
            placeholder="-- Choose a teacher --"
            searchable
            searchPlaceholder="Search teacher name..."
            onChange={(teacherId) => {
              const picked = facultyList.find((t) => t.id === teacherId);
              if (!picked) {
                onChange({ name: '', designation: '', unitName: activeDeptName });
                return;
              }
              onChange({
                name: picked.name,
                designation: picked.designation,
                unitName: picked.departmentName,
              });
            }}
          />
          {value.name ? (
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Selected: <strong>{value.name}</strong> ({value.designation || 'Faculty'},{' '}
              {value.unitName})
            </p>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor={`${label}-manual-name`}
              className="mb-1 block select-none text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Full Name
            </label>
            <input
              id={`${label}-manual-name`}
              type="text"
              maxLength={120}
              value={value.name}
              onChange={(e) => onChange({ ...value, name: e.target.value })}
              placeholder="e.g. Dr. Example Professor"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors duration-150 hover:border-teal-600 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-teal-500 dark:focus:border-teal-500"
            />
          </div>
          <SelectField
            label="Designation"
            value={value.designation}
            options={designationOptions}
            placeholder="Select designation"
            onChange={(designation) => onChange({ ...value, designation })}
          />
          <div>
            <label
              htmlFor={`${label}-manual-unit`}
              className="mb-1 block select-none text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {isExternal ? 'Department / University' : 'Department / Institute'}
            </label>
            <input
              id={`${label}-manual-unit`}
              type="text"
              maxLength={140}
              value={value.unitName}
              onChange={(e) => onChange({ ...value, unitName: e.target.value })}
              placeholder={isExternal ? 'e.g. BUET / Dhaka University' : activeDeptName}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors duration-150 hover:border-teal-600 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-teal-500 dark:focus:border-teal-500"
            />
          </div>
        </div>
      )}

      {error ? (
        <p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
