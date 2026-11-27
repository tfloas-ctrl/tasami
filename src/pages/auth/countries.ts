export type CountryOption = { code: string; dial: string; flag: string; ar: string; en: string; gulf?: boolean };

export const countries: CountryOption[] = [
  { code: 'SA', dial: '+966', flag: '🇸🇦', ar: 'السعودية', en: 'Saudi Arabia', gulf: true },
  { code: 'AE', dial: '+971', flag: '🇦🇪', ar: 'الإمارات', en: 'United Arab Emirates', gulf: true },
  { code: 'KW', dial: '+965', flag: '🇰🇼', ar: 'الكويت', en: 'Kuwait', gulf: true },
  { code: 'QA', dial: '+974', flag: '🇶🇦', ar: 'قطر', en: 'Qatar', gulf: true },
  { code: 'BH', dial: '+973', flag: '🇧🇭', ar: 'البحرين', en: 'Bahrain', gulf: true },
  { code: 'OM', dial: '+968', flag: '🇴🇲', ar: 'عُمان', en: 'Oman', gulf: true },
  { code: 'EG', dial: '+20', flag: '🇪🇬', ar: 'مصر', en: 'Egypt' },
  { code: 'JO', dial: '+962', flag: '🇯🇴', ar: 'الأردن', en: 'Jordan' },
  { code: 'IQ', dial: '+964', flag: '🇮🇶', ar: 'العراق', en: 'Iraq' },
  { code: 'LB', dial: '+961', flag: '🇱🇧', ar: 'لبنان', en: 'Lebanon' },
  { code: 'PS', dial: '+970', flag: '🇵🇸', ar: 'فلسطين', en: 'Palestine' },
  { code: 'SY', dial: '+963', flag: '🇸🇾', ar: 'سوريا', en: 'Syria' },
  { code: 'YE', dial: '+967', flag: '🇾🇪', ar: 'اليمن', en: 'Yemen' },
  { code: 'SD', dial: '+249', flag: '🇸🇩', ar: 'السودان', en: 'Sudan' },
  { code: 'LY', dial: '+218', flag: '🇱🇾', ar: 'ليبيا', en: 'Libya' },
  { code: 'TN', dial: '+216', flag: '🇹🇳', ar: 'تونس', en: 'Tunisia' },
  { code: 'DZ', dial: '+213', flag: '🇩🇿', ar: 'الجزائر', en: 'Algeria' },
  { code: 'MA', dial: '+212', flag: '🇲🇦', ar: 'المغرب', en: 'Morocco' },
  { code: 'TR', dial: '+90', flag: '🇹🇷', ar: 'تركيا', en: 'Türkiye' },
  { code: 'GB', dial: '+44', flag: '🇬🇧', ar: 'المملكة المتحدة', en: 'United Kingdom' },
  { code: 'US', dial: '+1', flag: '🇺🇸', ar: 'الولايات المتحدة', en: 'United States' },
  { code: 'DE', dial: '+49', flag: '🇩🇪', ar: 'ألمانيا', en: 'Germany' },
  { code: 'FR', dial: '+33', flag: '🇫🇷', ar: 'فرنسا', en: 'France' },
  { code: 'PK', dial: '+92', flag: '🇵🇰', ar: 'باكستان', en: 'Pakistan' },
  { code: 'IN', dial: '+91', flag: '🇮🇳', ar: 'الهند', en: 'India' },
  { code: 'OTHER', dial: '', flag: '', ar: 'دولة أخرى', en: 'Other country' },
];

export const dialCodes = countries.filter((c) => c.dial);

export function passwordChecks(password: string) {
  return [
    { ok: password.length >= 8, ar: '8 أحرف على الأقل', en: 'At least 8 characters' },
    { ok: /[A-Z]/.test(password) && /[a-z]/.test(password), ar: 'حروف كبيرة وصغيرة', en: 'Upper and lower case letters' },
    { ok: /\d/.test(password), ar: 'رقم واحد على الأقل', en: 'At least one number' },
    { ok: /[^A-Za-z0-9]/.test(password), ar: 'رمز خاص (مثل ! @ #)', en: 'A special character (e.g. ! @ #)' },
  ];
}

export function ageOn(dob: string, now = new Date()) {
  const [y, m, d] = dob.split('-').map(Number);
  if (!y || !m || !d) return null;
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age -= 1;
  return age;
}
