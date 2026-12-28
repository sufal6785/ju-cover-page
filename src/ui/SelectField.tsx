import { Check, ChevronDown, Search } from 'lucide-react';
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
}

export interface SelectGroup {
  label: string;
  options: readonly SelectOption[];
}

interface SelectFieldProps {
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  options?: readonly SelectOption[];
  groups?: readonly SelectGroup[];
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  name?: string;
  id?: string;
  className?: string;
  buttonClassName?: string;
  disabled?: boolean;
}

/**
 * Custom accessible dropdown listbox (zero native OS <select> popup glitches).
 * - Clicking anywhere on the button (text or chevron) toggles the menu cleanly.
 * - Smooth CSS hover & keyboard navigation (ArrowUp/Down, Enter, Escape, Home/End).
 * - Optional instant search box for long lists (38 JU departments, 736 faculty).
 */
export function SelectField({
  label,
  value,
  onChange,
  options,
  groups,
  placeholder = '-- Select --',
  searchable = false,
  searchPlaceholder = 'Type to filter...',
  name,
  id,
  className = '',
  buttonClassName = '',
  disabled = false,
}: SelectFieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const labelId = `${fieldId}-label`;
  const listboxId = `${fieldId}-listbox`;

  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);

  const normalizedGroups: readonly SelectGroup[] = useMemo(() => {
    if (groups && groups.length > 0) return groups;
    return [{ label: '', options: options ?? [] }];
  }, [groups, options]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return normalizedGroups;
    return normalizedGroups
      .map((g) => ({
        label: g.label,
        options: g.options.filter(
          (o) =>
            o.label.toLowerCase().includes(q) ||
            (o.sublabel?.toLowerCase().includes(q) ?? false) ||
            o.value.toLowerCase().includes(q),
        ),
      }))
      .filter((g) => g.options.length > 0);
  }, [normalizedGroups, query]);

  const flatVisibleOptions = useMemo(
    () => filteredGroups.flatMap((g) => g.options),
    [filteredGroups],
  );

  const selectedOption = useMemo(() => {
    for (const g of normalizedGroups) {
      const hit = g.options.find((o) => o.value === value);
      if (hit) return hit;
    }
    return undefined;
  }, [normalizedGroups, value]);

  // Close when clicking outside
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  // Focus search input and highlight current item when opened
  useEffect(() => {
    if (!open) return;
    const idx = flatVisibleOptions.findIndex((o) => o.value === value);
    setActiveIndex(Math.max(idx, 0));
    if (searchable) {
      window.requestAnimationFrame(() => searchRef.current?.focus());
    }
  }, [open, searchable, flatVisibleOptions, value]);

  // Keep active item visible inside scrolling list
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>(`[data-opt-idx="${activeIndex}"]`);
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  const selectValue = (next: string) => {
    onChange(next);
    setOpen(false);
    setQuery('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (disabled) return;
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      setQuery('');
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) =>
        flatVisibleOptions.length === 0 ? -1 : (prev + 1) % flatVisibleOptions.length,
      );
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        flatVisibleOptions.length === 0
          ? -1
          : (prev - 1 + flatVisibleOptions.length) % flatVisibleOptions.length,
      );
      return;
    }
    if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(flatVisibleOptions.length > 0 ? 0 : -1);
      return;
    }
    if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(flatVisibleOptions.length - 1);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const target = flatVisibleOptions[activeIndex];
      if (target) {
        selectValue(target.value);
      }
    }
  };

  let runningIdx = 0;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <span
        id={labelId}
        className="mb-1 block select-none text-xs font-medium text-slate-700 dark:text-slate-300"
      >
        {label}
      </span>
      <input type="hidden" name={name ?? fieldId} value={value} />

      <button
        id={fieldId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-labelledby={`${labelId} ${fieldId}`}
        onClick={() => {
          if (disabled) return;
          setOpen((prev) => !prev);
          if (open) setQuery('');
        }}
        onKeyDown={handleKeyDown}
        className={`flex w-full cursor-pointer select-none items-center justify-between gap-2 rounded-md border bg-white px-3 py-2 text-left text-sm transition-all duration-150 ease-out hover:border-teal-600 hover:bg-slate-50/70 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-800 dark:hover:border-teal-500 dark:hover:bg-slate-700/70 dark:focus:border-teal-500 ${
          open
            ? 'border-teal-700 ring-2 ring-teal-700/20 dark:border-teal-500 dark:ring-teal-500/25'
            : 'border-slate-300 dark:border-slate-700'
        } ${buttonClassName}`}
      >
        <span
          className={`min-w-0 flex-1 truncate ${
            selectedOption
              ? 'text-slate-900 dark:text-slate-100'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 dark:text-slate-400 ${
            open ? 'rotate-180 text-teal-800 dark:text-teal-400' : ''
          }`}
        />
      </button>

      {open ? (
        <div
          id={listboxId}
          role="listbox"
          aria-labelledby={labelId}
          className="absolute right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl ring-1 ring-slate-900/5 dark:border-slate-700 dark:bg-slate-800 dark:ring-black/30"
        >
          {searchable ? (
            <div className="border-b border-slate-100 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-900/70">
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={searchPlaceholder}
                  aria-label="Filter options"
                  className="w-full rounded-md border border-slate-200 bg-white py-1.5 pr-2.5 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-700/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500"
                />
              </div>
            </div>
          ) : null}

          <div ref={listRef} className="max-h-64 overflow-y-auto py-1">
            {flatVisibleOptions.length === 0 ? (
              <p className="px-3 py-3 text-center text-xs text-slate-500 dark:text-slate-400">
                No matches found
              </p>
            ) : (
              filteredGroups.map((group) => (
                <div key={group.label || '__flat__'}>
                  {group.label ? (
                    <div className="sticky top-0 bg-slate-50/95 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 backdrop-blur-xs dark:bg-slate-900/95 dark:text-slate-400">
                      {group.label}
                    </div>
                  ) : null}
                  {group.options.map((opt) => {
                    const idx = runningIdx++;
                    const isSelected = opt.value === value;
                    const isActive = idx === activeIndex;
                    return (
                      <div
                        key={`${group.label}-${opt.value}`}
                        role="option"
                        tabIndex={-1}
                        aria-selected={isSelected}
                        data-opt-idx={idx}
                        onPointerEnter={() => setActiveIndex(idx)}
                        onClick={() => selectValue(opt.value)}
                        onKeyDown={handleKeyDown}
                        className={`flex cursor-pointer select-none items-center justify-between gap-2 px-3 py-2 text-sm transition-colors duration-100 ${
                          isSelected
                            ? 'bg-teal-50 font-semibold text-teal-950 dark:bg-teal-900/40 dark:text-teal-200'
                            : isActive
                              ? 'bg-slate-100 text-slate-900 dark:bg-slate-700/70 dark:text-slate-100'
                              : 'text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate">{opt.label}</p>
                          {opt.sublabel ? (
                            <p className="truncate text-[11px] font-normal text-slate-500 dark:text-slate-400">
                              {opt.sublabel}
                            </p>
                          ) : null}
                        </div>
                        {isSelected ? (
                          <Check
                            className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400"
                            aria-hidden="true"
                          />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
