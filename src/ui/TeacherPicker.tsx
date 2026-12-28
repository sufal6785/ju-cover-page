import { useMemo, useState } from 'react';
import { formatDesignation, formatUnitHeader } from '../core/defaults';
import { type CoverLanguage, DESIGNATIONS, type TeacherInfo, type UnitId } from '../core/schema';
import { getAllFacultyDepartments, getTeachersByDepartment } from '../core/teachers';
import { SelectField, type SelectGroup, type SelectOption } from './SelectField';

const EXTERNAL_DEPT_VALUE = '__external__';

interface TeacherPickerProps {
  label: string;
  unitId: UnitId;
  language: CoverLanguage;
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
  language,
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
    if (language === 'bn' && match) {
      const sample = facultyList[0]?.departmentNameBn;
      if (sample) return sample;
    }
    return match?.departmentName ?? formatUnitHeader(unitId, language);
  }, [allDepartments, effectiveDeptId, facultyList, isExternal, language, unitId]);

  const deptGroups: readonly SelectGroup[] = useMemo(
    () => [
      {
        label: 'Jahangirnagar University (All 38 Departments & Institutes)',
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
            sublabel: 'Type name, designation, and university manually',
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
        label: language === 'bn' && t.nameBn ? t.nameBn : t.name,
        sublabel:
          language === 'bn'
            ? `${formatDesignation(t.designation, 'bn')}${t.nameBn ? ` · ${t.name}` : ' (English spelling — edit manually if needed)'}`
            : t.designation,
      })),
    ],
    [facultyList, language],
  );

  const designationOptions: readonly SelectOption[] = useMemo(
    () => [
      { value: '', label: 'Select designation' },
      ...DESIGNATIONS.map((d) => ({ value: d, label: d })),
    ],
    [],
  );

  const matchedTeacher = facultyList.find(
    (t) =>
      (t.name === value.name || (t.nameBn && t.nameBn === value.name)) &&
      (t.designation === value.designation ||
        formatDesignation(t.designation, 'bn') === value.designation),
  );

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 transition-colors duration-150">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="select-none text-sm font-semibold text-slate-800">{label}</span>
        <div className="flex items-center gap-2">
          {!isExternal ? (
            <button
              type="button"
              onClick={() => setManualMode((prev) => !prev)}
              className="cursor-pointer text-xs font-medium text-teal-800 underline underline-offset-2 transition-colors hover:text-teal-950"
            >
              {manualMode ? 'Use faculty dropdown' : 'Enter manually'}
            </button>
          ) : null}
          {onRemove ? (
            <button
              type="button"
              onClick={onRemove}
              className="cursor-pointer text-xs font-medium text-rose-700 transition-colors hover:text-rose-900"
            >
              Remove
            </button>
          ) : null}
        </div>
      </div>

      {/* Non-Departmental / External Faculty toggle */}
      <label className="flex cursor-pointer select-none items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-teal-600 hover:bg-teal-50/30">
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
            label={`Select Faculty (${facultyList.length} in ${effectiveDeptId.toUpperCase()})`}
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
                name: language === 'bn' && picked.nameBn ? picked.nameBn : picked.name,
                designation: formatDesignation(picked.designation, language),
                unitName:
                  language === 'bn' && picked.departmentNameBn
                    ? picked.departmentNameBn
                    : picked.departmentName,
              });
            }}
          />
          {value.name ? (
            <p className="text-xs text-slate-600">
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
              className="mb-1 block select-none text-xs font-medium text-slate-700"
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
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm transition-colors duration-150 hover:border-teal-600 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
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
              className="mb-1 block select-none text-xs font-medium text-slate-700"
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
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm transition-colors duration-150 hover:border-teal-600 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </div>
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
