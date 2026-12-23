import { COUNTRY_LIST, Country } from '../country-select/countries';

/** Affichés en tête de liste. */
const FREQUENT_CODES = ['BF', 'CI', 'ML', 'SN', 'TG', 'BJ', 'NE', 'GN', 'GH', 'FR', 'CN'];

export const FREQUENT_COUNTRIES = FREQUENT_CODES.map(code => COUNTRY_LIST.find(c => c.code === code)!);
export const OTHER_COUNTRIES = COUNTRY_LIST.filter(c => !FREQUENT_CODES.includes(c.code));

/** Pays retenu quand plusieurs partagent le même indicatif. */
const MAIN_CODES = ['US', 'GB', 'RU', 'AU', 'NO', 'FI', 'IT', 'NZ', 'MA', 'RE', 'GP', 'CW'];

/** Sépare « +226 70 00 00 00 » (ou 00226…) en pays et numéro ; sans indicatif reconnu, le pays est absent. */
export function parsePhone(value: string): { country?: Country; number: string } {
  const text = (value || '').trim().replace(/^00/, '+');
  if (!text.startsWith('+')) return { number: text };

  const digits = text.replace(/\D/g, '');
  const matches = COUNTRY_LIST.filter(c => digits.startsWith(c.dial));
  const longest = Math.max(0, ...matches.map(c => c.dial.length));
  const candidates = matches.filter(c => c.dial.length === longest);
  const country = candidates.find(c => MAIN_CODES.includes(c.code)) || candidates[0];
  if (!country) return { number: text };

  // Retire l'indicatif chiffre par chiffre pour garder les espaces du numéro
  let rest = text.slice(1);
  for (let removed = 0; removed < country.dial.length; rest = rest.slice(1)) {
    if (/\d/.test(rest[0])) removed++;
  }
  return { country, number: rest.replace(/^\D+/, '') };
}

export function isValidPhone(value: string): boolean {
  const { country, number } = parsePhone(value);
  const length = number.replace(/\D/g, '').length;
  return !!country && /^[\d\s().-]+$/.test(number) && length >= 4 && length <= 14;
}
