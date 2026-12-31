import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import type { CountryCode } from 'libphonenumber-js';
import {
  cleanAndDetectPhone,
  getCountryOptions,
  type CountryOption,
} from '@/lib/phone';
import { cn } from '@/lib/utils';

interface PhoneInputProps {
  value: string;
  country: CountryCode;
  onChange: (nextValue: string, nextCountry: CountryCode) => void;
  onCountrySelect?: (nextCountry: CountryCode) => void;
  onBlur?: () => void;
  error?: string | null;
  showError?: boolean;
  disabled?: boolean;
  id?: string;
}

export function PhoneInput({
  value,
  country,
  onChange,
  onCountrySelect,
  onBlur,
  error,
  showError = false,
  disabled = false,
  id = 'checkout-mobile',
}: PhoneInputProps) {
  const countries = useMemo(() => getCountryOptions(), []);
  const selectedOption = useMemo<CountryOption>(
    () => countries.find((c) => c.code === country) || countries[0],
    [countries, country]
  );

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 20);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.dialCode.includes(q)
    );
  }, [countries, search]);

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { country: detectedCountry, nationalInput } = cleanAndDetectPhone(
      e.target.value,
      country
    );
    onChange(nationalInput, detectedCountry);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (!pasted) return;
    e.preventDefault();
    const { country: detectedCountry, nationalInput } = cleanAndDetectPhone(pasted, country);
    onChange(nationalInput, detectedCountry);
  };

  const handlePickCountry = (opt: CountryOption) => {
    setOpen(false);
    setSearch('');
    onCountrySelect?.(opt.code);
    onChange(value, opt.code);
  };

  const hasError = Boolean(showError && error);

  return (
    <div ref={wrapperRef} className="relative min-w-0">
      <div
        className={cn(
          'flex h-11 w-full items-stretch rounded-xl border bg-white shadow-soft transition-colors focus-within:border-transparent focus-within:ring-2',
          hasError
            ? 'border-red-400 focus-within:ring-red-500'
            : 'border-slate-200 focus-within:ring-indigo-600',
          disabled && 'cursor-not-allowed opacity-60'
        )}
      >
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Select country code"
          aria-expanded={open}
          className="flex shrink-0 items-center gap-1.5 rounded-l-xl border-r border-slate-200 bg-slate-50/70 px-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 focus:outline-none sm:px-3"
        >
          <span aria-hidden="true" className="text-base leading-none">
            {selectedOption.flag}
          </span>
          <span className="tabular-nums text-xs font-semibold text-slate-700 sm:text-sm">
            {selectedOption.dialCode}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
        </button>

        <input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          required
          disabled={disabled}
          value={value}
          onChange={handleNumberChange}
          onPaste={handlePaste}
          onBlur={onBlur}
          placeholder={country === 'IN' ? '98765 43210' : 'Mobile number'}
          aria-invalid={hasError}
          aria-describedby={hasError ? `${id}-error` : undefined}
          className="min-w-0 flex-1 rounded-r-xl bg-transparent px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none sm:px-3.5"
        />
      </div>

      {open && (
        <div
          role="listbox"
          aria-label="Country calling codes"
          className="absolute left-0 top-full z-50 mt-1.5 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-elevated"
        >
          <div className="border-b border-slate-100 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country or +code..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto py-1">
            {filteredCountries.length > 0 ? (
              filteredCountries.map((opt) => {
                const isSelected = opt.code === country;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handlePickCountry(opt)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-slate-50',
                      isSelected && 'bg-indigo-50/70 font-semibold text-indigo-700'
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span aria-hidden="true" className="text-base leading-none">
                        {opt.flag}
                      </span>
                      <span className="truncate text-slate-800">{opt.name}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-slate-500">{opt.dialCode}</span>
                  </button>
                );
              })
            ) : (
              <p className="px-3 py-4 text-center text-xs text-slate-500">
                No matching country found
              </p>
            )}
          </div>
        </div>
      )}

      {hasError && (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
