import { ChevronDown } from 'lucide-react';
import { type ReactNode, useId } from 'react';

interface SelectFieldProps {
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  name?: string;
  id?: string;
  className?: string;
  selectClassName?: string;
  disabled?: boolean;
}

/**
 * Accessible, smooth-hovering native select wrapper:
 * - Separates `<label htmlFor>` from `<select id>` (prevents accidental text
 *   selection flicker and fixes form `id`/`name` accessibility warnings).
 * - Uses `appearance-none` + a `pointer-events-none` chevron so clicking
 *   anywhere on the box behaves identically (never weird arrow-vs-text splits).
 */
export function SelectField({
  label,
  value,
  onChange,
  children,
  name,
  id,
  className = '',
  selectClassName = '',
  disabled = false,
}: SelectFieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const fieldName = name ?? fieldId;

  return (
    <div className={className}>
      <label
        htmlFor={fieldId}
        className="mb-1 block select-none text-xs font-medium text-slate-700"
      >
        {label}
      </label>
      <div className="relative">
        <select
          id={fieldId}
          name={fieldName}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full cursor-pointer appearance-none rounded-md border border-slate-300 bg-white py-2 pr-9 pl-3 text-sm text-slate-900 shadow-2xs transition-colors duration-150 ease-out hover:border-teal-600 hover:bg-slate-50/70 focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/20 disabled:cursor-not-allowed disabled:opacity-60 ${selectClassName}`}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-slate-500 transition-colors"
        />
      </div>
    </div>
  );
}
