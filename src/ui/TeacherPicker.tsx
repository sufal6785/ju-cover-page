import { useMemo, useState } from 'react';
import { formatUnitHeader } from '../core/defaults';
import { DESIGNATIONS, type TeacherInfo, type UnitId } from '../core/schema';
import { getAllFacultyDepartments, getTeachersByDepartment } from '../core/teachers';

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
 * - "Non-Departmental Course" toggle: pick ANY JU department/institute from
 *   juniv.edu, OR choose "External / Other University" to type manually.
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
    return (
      allDepartments.find((d) => d.unitId === effectiveDeptId)?.departmentName ??
      formatUnitHeader(unitId)
    );
  }, [allDepartments, effectiveDeptId, isExternal, unitId]);

  const matchedTeacher = facultyList.find(
    (t) =>
      t.name === value.name &&
      t.designation === value.designation &&
      t.departmentName === value.unitName,
  );

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-slate-800">{label}</span>
        <div className="flex items-center gap-2">
          {!isExternal ? (
            <button
              type="button"
              onClick={() => setManualMode((prev) => !prev)}
              className="text-xs font-medium text-teal-800 underline underline-offset-2 hover:text-teal-950"
            >
              {manualMode ? 'Use faculty dropdown' : 'Enter manually'}
            </button>
          ) : null}
          {onRemove ? (
            <button
              type="button"
              onClick={onRemove}
              className="text-xs font-medium text-rose-700 hover:text-rose-900"
            >
              Remove
            </button>
          ) : null}
        </div>
      </div>

      {/* Non-Departmental / External Faculty toggle */}
      <label className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700">
        <input
          type="checkbox"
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
        <label className="block text-xs font-medium text-slate-700">
          Teacher&apos;s Department / Institute
          <select
            value={selectedDeptId}
            onChange={(e) => {
              const nextDept = e.target.value;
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
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          >
            <optgroup label="Jahangirnagar University (All Departments & Institutes)">
              {allDepartments.map((d) => (
                <option key={d.unitId} value={d.unitId}>
                  {d.departmentName} ({d.count})
                </option>
              ))}
            </optgroup>
            <optgroup label="Outside University">
              <option value={EXTERNAL_DEPT_VALUE}>
                External / Other University (Type Manually)
              </option>
            </optgroup>
          </select>
        </label>
      ) : null}

      {!showManualInputs ? (
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700">
            Select Faculty ({facultyList.length} in {effectiveDeptId.toUpperCase()})
            <select
              value={matchedTeacher?.id ?? ''}
              onChange={(e) => {
                const picked = facultyList.find((t) => t.id === e.target.value);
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
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            >
              <option value="">-- Choose a teacher --</option>
              {facultyList.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} — {t.designation}
                </option>
              ))}
            </select>
          </label>
          {value.name ? (
            <p className="text-xs text-slate-600">
              Selected: <strong>{value.name}</strong> ({value.designation || 'Faculty'},{' '}
              {value.unitName})
            </p>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
            Full Name
            <input
              type="text"
              maxLength={120}
              value={value.name}
              onChange={(e) => onChange({ ...value, name: e.target.value })}
              placeholder="e.g. Dr. Example Professor"
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Designation
            <select
              value={value.designation}
              onChange={(e) => onChange({ ...value, designation: e.target.value })}
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            >
              <option value="">Select designation</option>
              {DESIGNATIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-medium text-slate-700">
            {isExternal ? 'Department / University' : 'Department / Institute'}
            <input
              type="text"
              maxLength={140}
              value={value.unitName}
              onChange={(e) => onChange({ ...value, unitName: e.target.value })}
              placeholder={isExternal ? 'e.g. BUET / Dhaka University' : activeDeptName}
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </label>
        </div>
      )}

      {error ? (
        <p role="alert" className="text-xs font-medium text-rose-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
