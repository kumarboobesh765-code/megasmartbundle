import {
  isSupportedCountry,
  isValidPhoneNumber,
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js';

export interface ValidatedPhoneSuccess {
  valid: true;
  e164: string;
  country: CountryCode;
  nationalNumber: string;
}

export interface ValidatedPhoneFailure {
  valid: false;
  error: string;
  country: CountryCode;
}

export type PhoneValidationResult = ValidatedPhoneSuccess | ValidatedPhoneFailure;

const regionNames =
  typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null;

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

export function cleanPhoneValue(
  rawInput: string,
  countryInput?: string | null
): { country: CountryCode; nationalNumber: string; startsWithPlus: boolean } {
  const fallbackCountry = normalizeCountryCode(countryInput);
  const trimmed = rawInput.trim();
  const startsWithPlus = trimmed.startsWith('+');

  if (startsWithPlus) {
    const e164Candidate = '+' + trimmed.slice(1).replace(/\D/g, '');
    const parsed = parsePhoneNumberFromString(e164Candidate);
    if (parsed?.country && parsed.nationalNumber) {
      return {
        country: parsed.country,
        nationalNumber: String(parsed.nationalNumber),
        startsWithPlus: true,
      };
    }
    return {
      country: fallbackCountry,
      nationalNumber: e164Candidate,
      startsWithPlus: true,
    };
  }

  let digits = trimmed.replace(/\D/g, '');
  // Strip leading trunk zeros (e.g. 098765 43210 -> 9876543210)
  digits = digits.replace(/^0+/, '');

  // If India is selected and user pasted 91 + 10-digit Indian mobile without '+', strip 91
  if (
    fallbackCountry === 'IN' &&
    digits.length === 12 &&
    digits.startsWith('91') &&
    /^[6-9]\d{9}$/.test(digits.slice(2))
  ) {
    digits = digits.slice(2);
  }

  return {
    country: fallbackCountry,
    nationalNumber: digits,
    startsWithPlus: false,
  };
}

export function validateAndNormalizePhone(
  rawInput: string,
  countryInput?: string | null
): PhoneValidationResult {
  const cleaned = cleanPhoneValue(rawInput, countryInput);
  const country = cleaned.country;
  const candidate = cleaned.nationalNumber;

  if (!candidate || (cleaned.startsWithPlus && candidate === '+')) {
    return {
      valid: false,
      error:
        country === 'IN'
          ? 'Please enter a valid 10-digit mobile number'
          : `Please enter a valid mobile number for ${getCountryName(country)}`,
      country,
    };
  }

  if (country === 'IN') {
    const digitsOnly = candidate.startsWith('+91') ? candidate.slice(3) : candidate;
    const isTenDigitIndian = /^[6-9]\d{9}$/.test(digitsOnly);
    if (!isTenDigitIndian || !isValidPhoneNumber(digitsOnly, 'IN')) {
      return {
        valid: false,
        error: 'Please enter a valid 10-digit mobile number',
        country: 'IN',
      };
    }
    const parsed = parsePhoneNumberFromString(digitsOnly, 'IN');
    if (!parsed) {
      return {
        valid: false,
        error: 'Please enter a valid 10-digit mobile number',
        country: 'IN',
      };
    }
    return {
      valid: true,
      e164: parsed.number,
      country: 'IN',
      nationalNumber: String(parsed.nationalNumber),
    };
  }

  const parsed = candidate.startsWith('+')
    ? parsePhoneNumberFromString(candidate)
    : parsePhoneNumberFromString(candidate, country);

  const resolvedCountry = parsed?.country || country;
  if (!parsed || !parsed.isValid() || !isValidPhoneNumber(parsed.number, resolvedCountry)) {
    return {
      valid: false,
      error: `Please enter a valid mobile number for ${getCountryName(resolvedCountry)}`,
      country: resolvedCountry,
    };
  }

  return {
    valid: true,
    e164: parsed.number,
    country: resolvedCountry,
    nationalNumber: String(parsed.nationalNumber),
  };
}

/**
 * Single helper to format stored E.164 phone numbers for each payment gateway.
 */
export function formatPhoneForProvider(phoneE164: string, provider: string): string {
  const trimmed = (phoneE164 || '').trim();
  const parsed = parsePhoneNumberFromString(trimmed);
  const e164 = parsed?.number || (trimmed.startsWith('+') ? `+${trimmed.slice(1).replace(/\D/g, '')}` : `+${trimmed.replace(/\D/g, '')}`);

  switch (provider.toLowerCase()) {
    case 'cashfree':
      // Cashfree accepts +91XXXXXXXXXX and international +CCXXXX E.164 values
      return e164;
    case 'razorpay':
      return e164;
    default:
      return e164;
  }
}
