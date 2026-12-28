import { useEffect, useState } from 'react';
import { sanitizeText } from '../core/schema';
import { SelectField, type SelectOption } from './SelectField';

const YEAR_OPTIONS = ['1st Year', '2nd Year', '3rd Year', '4th Year'] as const;
const SEMESTER_OPTIONS = ['1st Semester', '2nd Semester', '3rd Semester', '4th Semester'] as const;

const YEAR_SELECT_OPTIONS: readonly SelectOption[] = [
  { value: '', label: '-- Select Year --' },
  ...YEAR_OPTIONS.map((y) => ({ value: y, label: y })),
  { value: 'other', label: 'Other' },
];

const SEMESTER_SELECT_OPTIONS: readonly SelectOption[] = [
  { value: '', label: '-- None / Optional --' },
  ...SEMESTER_OPTIONS.map((s) => ({ value: s, label: s })),
  { value: 'other', label: 'Other' },
];

function parseYearSemester(raw: string): {
  yearChoice: string;
  yearCustom: string;
  semChoice: string;
  semCustom: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { yearChoice: '', yearCustom: '', semChoice: '', semCustom: '' };
  }

  if ((YEAR_OPTIONS as readonly string[]).includes(trimmed)) {
    return { yearChoice: trimmed, yearCustom: '', semChoice: '', semCustom: '' };
  }

  if ((SEMESTER_OPTIONS as readonly string[]).includes(trimmed)) {
    return { yearChoice: '', yearCustom: '', semChoice: trimmed, semCustom: '' };
  }

  const commaParts = trimmed.split(',').map((s) => s.trim());
  if (commaParts.length === 2 && commaParts[0] && commaParts[1]) {
    const [y, s] = commaParts;
    return {
      yearChoice: (YEAR_OPTIONS as readonly string[]).includes(y) ? y : 'other',
      yearCustom: (YEAR_OPTIONS as readonly string[]).includes(y) ? '' : y,
      semChoice: (SEMESTER_OPTIONS as readonly string[]).includes(s) ? s : 'other',
      semCustom: (SEMESTER_OPTIONS as readonly string[]).includes(s) ? '' : s,
    };
  }

  return { yearChoice: 'other', yearCustom: trimmed, semChoice: '', semCustom: '' };
}

function formatYearSemester(
  yearChoice: string,
  yearCustom: string,
  semChoice: string,
  semCustom: string,
): string {
  const year = yearChoice === 'other' ? sanitizeText(yearCustom).trim() : yearChoice;
  const sem = semChoice === 'other' ? sanitizeText(semCustom).trim() : semChoice;
  return [year, sem].filter(Boolean).join(', ');
}

interface YearSemesterPickerProps {
  value: string;
  onChange: (combined: string) => void;
}

export function YearSemesterPicker({ value, onChange }: YearSemesterPickerProps) {
  const [yearChoice, setYearChoice] = useState(() => parseYearSemester(value).yearChoice);
  const [yearCustom, setYearCustom] = useState(() => parseYearSemester(value).yearCustom);
  const [semChoice, setSemChoice] = useState(() => parseYearSemester(value).semChoice);
  const [semCustom, setSemCustom] = useState(() => parseYearSemester(value).semCustom);

  useEffect(() => {
    const currentFormatted = formatYearSemester(yearChoice, yearCustom, semChoice, semCustom);
    if (value.trim() !== currentFormatted) {
      const next = parseYearSemester(value);
      setYearChoice(next.yearChoice);
      setYearCustom(next.yearCustom);
      setSemChoice(next.semChoice);
      setSemCustom(next.semCustom);
    }
  }, [value, yearChoice, yearCustom, semChoice, semCustom]);

  const emit = (yc: string, yv: string, sc: string, sv: string) => {
    setYearChoice(yc);
    setYearCustom(yv);
    setSemChoice(sc);
    setSemCustom(sv);
    onChange(formatYearSemester(yc, yv, sc, sv));
  };

  return (
    <div className="grid grid-cols-1 gap-3 sm:col-span-2 sm:grid-cols-2">
      <div className="space-y-1.5">
        <SelectField
          label="Year"
          name="student-year"
          value={yearChoice}
          options={YEAR_SELECT_OPTIONS}
          placeholder="-- Select Year --"
          onChange={(next) => emit(next, next === 'other' ? yearCustom : '', semChoice, semCustom)}
        />
        {yearChoice === 'other' ? (
          <input
            type="text"
            name="student-year-custom"
            maxLength={25}
            value={yearCustom}
            onChange={(e) => emit('other', e.target.value, semChoice, semCustom)}
            placeholder="e.g. MS, 5th Year"
            aria-label="Custom year"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors duration-150 hover:border-teal-600 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-teal-500 dark:focus:border-teal-500"
          />
        ) : null}
      </div>

      <div className="space-y-1.5">
        <SelectField
          label={
            <>
              Semester{' '}
              <span className="font-normal text-slate-400 dark:text-slate-500">(optional)</span>
            </>
          }
          name="student-semester"
          value={semChoice}
          options={SEMESTER_SELECT_OPTIONS}
          placeholder="-- None / Optional --"
          onChange={(next) => emit(yearChoice, yearCustom, next, next === 'other' ? semCustom : '')}
        />
        {semChoice === 'other' ? (
          <input
            type="text"
            name="student-semester-custom"
            maxLength={25}
            value={semCustom}
            onChange={(e) => emit(yearChoice, yearCustom, 'other', e.target.value)}
            placeholder="e.g. Final Semester"
            aria-label="Custom semester"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors duration-150 hover:border-teal-600 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-teal-500 dark:focus:border-teal-500"
          />
        ) : null}
      </div>
    </div>
  );
}
