import { useState } from 'react';
import { formatUnitHeader, JU_UNITS } from '../core/defaults';
import { DESIGNATIONS, type TeacherInfo, type UnitId } from '../core/schema';
import { getTeachersByUnit } from '../core/teachers';

interface TeacherPickerProps {
  label: string;
  unitId: UnitId;
  lockUnit?: boolean;
  value: TeacherInfo;
  onChange: (next: TeacherInfo) => void;
  onRemove?: () => void;
  error?: string;
}

/**
 * Department-filtered faculty dropdown (FR-05) with manual entry option always available.
 */
export function TeacherPicker({
  label,
  unitId,
  lockUnit = false,
  value,
  onChange,
  onRemove,
  error,
}: TeacherPickerProps) {
  const [selectedUnit, setSelectedUnit] = useState<UnitId>(unitId);
  const [manualMode, setManualMode] = useState(false);

  const effectiveUnit = lockUnit ? unitId : selectedUnit;
  const facultyList = getTeachersByUnit(effectiveUnit);

  const matchedTeacher = facultyList.find(
    (t) =>
      t.name === value.name &&
      t.designation === value.designation &&
      formatUnitHeader(t.unitId) === value.unitName,
  );

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-slate-800">{label}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setManualMode((prev) => !prev)}
            className="text-xs font-medium text-teal-800 underline underline-offset-2 hover:text-teal-950"
          >
            {manualMode ? 'Use faculty dropdown' : 'Enter manually'}
          </button>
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

      {!lockUnit ? (
        <label className="block text-xs font-medium text-slate-700">
          Teacher&apos;s Department / Institute
          <select
            value={selectedUnit}
            onChange={(e) => {
              const nextUnit = e.target.value as UnitId;
              setSelectedUnit(nextUnit);
              onChange({ name: '', designation: '', unitName: formatUnitHeader(nextUnit) });
            }}
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          >
            {JU_UNITS.map((u) => (
              <option key={u.id} value={u.id}>
                {u.officialName}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {!manualMode ? (
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700">
            Select Faculty ({facultyList.length} in {effectiveUnit.toUpperCase()})
            <select
              value={matchedTeacher?.id ?? ''}
              onChange={(e) => {
                const picked = facultyList.find((t) => t.id === e.target.value);
                if (!picked) {
                  onChange({
                    name: '',
                    designation: '',
                    unitName: formatUnitHeader(effectiveUnit),
                  });
                  return;
                }
                onChange({
                  name: picked.name,
                  designation: picked.designation,
                  unitName: formatUnitHeader(picked.unitId),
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
            Department / Institute
            <input
              type="text"
              maxLength={140}
              value={value.unitName}
              onChange={(e) => onChange({ ...value, unitName: e.target.value })}
              placeholder={formatUnitHeader(effectiveUnit)}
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
