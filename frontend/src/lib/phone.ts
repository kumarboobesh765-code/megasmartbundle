import {
  getCountries,
  getCountryCallingCode,
  isSupportedCountry,
  isValidPhoneNumber,
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js';

export interface CountryOption {
  code: CountryCode;
  name: string;
  dialCode: string;
  flag: string;
}

export interface ParsedCheckoutPhone {
  country: CountryCode;
  nationalInput: string;
  e164: string | null;
  valid: boolean;
  error: string | null;
}

export const PHONE_COUNTRY_STORAGE_KEY = 'msb_checkout_phone_country';

const regionNames =
  typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null;

export function countryToFlag(country: string): string {
  return country
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 2)
    .split('')
    .map((char) => String.fromCodePoint(127397 + char.charCodeAt(0)))
    .join('');
}

export function normalizeCountryCode(country?: string | null): CountryCode {
  const code = (country || 'IN').trim().toUpperCase();
  if (isSupportedCountry(code)) {
    return code as CountryCode;
  }
  return 'IN';
}

export function getCountryName(country: CountryCode): string {
  try {
    return regionNames?.of(country) || country;
  } catch {
    return country;
  }
}

let cachedCountries: CountryOption[] | null = null;

export function getCountryOptions(): CountryOption[] {
  if (cachedCountries) return cachedCountries;

  const list = getCountries().map((code) => ({
    code,
    name: getCountryName(code),
    dialCode: `+${getCountryCallingCode(code)}`,
    flag: countryToFlag(code),
  }));

  list.sort((a, b) => {
    if (a.code === 'IN') return -1;
    if (b.code === 'IN') return 1;
    return a.name.localeCompare(b.name);
  });

  cachedCountries = list;
  return list;
}

export function cleanAndDetectPhone(
  rawInput: string,
  selectedCountry: CountryCode
): { country: CountryCode; nationalInput: string } {
  const trimmed = rawInput.trim();

  if (trimmed.startsWith('+')) {
    const plusDigits = '+' + trimmed.slice(1).replace(/\D/g, '');
    const parsed = parsePhoneNumberFromString(plusDigits);

    // Switch dropdown as soon as libphonenumber detects a full/identifiable country + national part
    if (parsed?.country && parsed.nationalNumber && (parsed.isValid() || String(parsed.nationalNumber).length >= 6)) {
      return {
        country: parsed.country,
        nationalInput: String(parsed.nationalNumber),
      };
    }

    return {
      country: selectedCountry,
      nationalInput: plusDigits,
    };
  }

  let digits = trimmed.replace(/\D/g, '');
  // Strip leading trunk zeros (e.g. "098765 43210" -> "9876543210")
  digits = digits.replace(/^0+/, '');

  // Avoid double +91 when user pastes 919876543210 while India is selected
  if (
    selectedCountry === 'IN' &&
    digits.length === 12 &&
    digits.startsWith('91') &&
    /^[6-9]\d{9}$/.test(digits.slice(2))
  ) {
    digits = digits.slice(2);
  }

  return {
    country: selectedCountry,
    nationalInput: digits,
  };
}

export function validateCheckoutPhone(
  nationalInput: string,
  countryInput: CountryCode
): ParsedCheckoutPhone {
  const { country, nationalInput: cleaned } = cleanAndDetectPhone(nationalInput, countryInput);

  if (!cleaned || cleaned === '+') {
    return {
      country,
      nationalInput: cleaned,
      e164: null,
      valid: false,
      error:
        country === 'IN'
          ? 'Please enter a valid 10-digit mobile number'
          : `Please enter a valid mobile number for ${getCountryName(country)}`,
    };
  }

  if (country === 'IN') {
    const digitsOnly = cleaned.startsWith('+91') ? cleaned.slice(3) : cleaned;
    const isTenDigitIndian = /^[6-9]\d{9}$/.test(digitsOnly);
    if (!isTenDigitIndian || !isValidPhoneNumber(digitsOnly, 'IN')) {
      return {
        country: 'IN',
        nationalInput: cleaned,
        e164: null,
        valid: false,
        error: 'Please enter a valid 10-digit mobile number',
      };
    }
    const parsed = parsePhoneNumberFromString(digitsOnly, 'IN');
    return {
      country: 'IN',
      nationalInput: cleaned,
      e164: parsed?.number || `+91${digitsOnly}`,
      valid: true,
      error: null,
    };
  }

  const parsed = cleaned.startsWith('+')
    ? parsePhoneNumberFromString(cleaned)
    : parsePhoneNumberFromString(cleaned, country);

  const resolvedCountry = parsed?.country || country;
  if (!parsed || !parsed.isValid() || !isValidPhoneNumber(parsed.number, resolvedCountry)) {
    return {
      country: resolvedCountry,
      nationalInput: cleaned,
      e164: null,
      valid: false,
      error: `Please enter a valid mobile number for ${getCountryName(resolvedCountry)}`,
    };
  }

  return {
    country: resolvedCountry,
    nationalInput: cleaned,
    e164: parsed.number,
    valid: true,
    error: null,
  };
}

export function getSavedPhoneCountry(): CountryCode | null {
  try {
    const saved = localStorage.getItem(PHONE_COUNTRY_STORAGE_KEY);
    if (saved && isSupportedCountry(saved.toUpperCase())) {
      return saved.toUpperCase() as CountryCode;
    }
  } catch {
    // ignore storage access issues
  }
  return null;
}

export function savePhoneCountry(country: CountryCode): void {
  try {
    localStorage.setItem(PHONE_COUNTRY_STORAGE_KEY, country);
  } catch {
    // ignore storage access issues
  }
}

export function detectBrowserPhoneCountry(): CountryCode {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') {
      return 'IN';
    }
  } catch {
    // ignore
  }

  try {
    const locales = [...(navigator.languages || []), navigator.language].filter(Boolean);
    for (const loc of locales) {
      const parts = loc.replace('_', '-').split('-');
      if (parts.length >= 2) {
        const region = parts[parts.length - 1].toUpperCase();
        if (isSupportedCountry(region)) {
          return region as CountryCode;
        }
      }
    }
  } catch {
    // ignore
  }

  return 'IN';
}
