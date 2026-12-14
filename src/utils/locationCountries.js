/**
 * Country dialing codes, automatic IP/locale location detection,
 * standard password security validation, and client-side SHA-256 hashing.
 */

export const COUNTRIES = [
  { iso: 'IN', name: 'India', dialCode: '+91', minLen: 10, maxLen: 10 },
  { iso: 'US', name: 'United States', dialCode: '+1', minLen: 10, maxLen: 10 },
  { iso: 'GB', name: 'United Kingdom', dialCode: '+44', minLen: 10, maxLen: 11 },
  { iso: 'AE', name: 'United Arab Emirates', dialCode: '+971', minLen: 9, maxLen: 9 },
  { iso: 'CA', name: 'Canada', dialCode: '+1', minLen: 10, maxLen: 10 },
  { iso: 'AU', name: 'Australia', dialCode: '+61', minLen: 9, maxLen: 9 },
  { iso: 'SG', name: 'Singapore', dialCode: '+65', minLen: 8, maxLen: 8 },
  { iso: 'SA', name: 'Saudi Arabia', dialCode: '+966', minLen: 9, maxLen: 9 },
  { iso: 'QA', name: 'Qatar', dialCode: '+974', minLen: 8, maxLen: 8 },
  { iso: 'OM', name: 'Oman', dialCode: '+968', minLen: 8, maxLen: 8 },
  { iso: 'KW', name: 'Kuwait', dialCode: '+965', minLen: 8, maxLen: 8 },
  { iso: 'BH', name: 'Bahrain', dialCode: '+973', minLen: 8, maxLen: 8 },
  { iso: 'DE', name: 'Germany', dialCode: '+49', minLen: 10, maxLen: 12 },
  { iso: 'FR', name: 'France', dialCode: '+33', minLen: 9, maxLen: 9 },
  { iso: 'IT', name: 'Italy', dialCode: '+39', minLen: 9, maxLen: 11 },
  { iso: 'ES', name: 'Spain', dialCode: '+34', minLen: 9, maxLen: 9 },
  { iso: 'NL', name: 'Netherlands', dialCode: '+31', minLen: 9, maxLen: 9 },
  { iso: 'CH', name: 'Switzerland', dialCode: '+41', minLen: 9, maxLen: 9 },
  { iso: 'SE', name: 'Sweden', dialCode: '+46', minLen: 7, maxLen: 10 },
  { iso: 'NO', name: 'Norway', dialCode: '+47', minLen: 8, maxLen: 8 },
  { iso: 'DK', name: 'Denmark', dialCode: '+45', minLen: 8, maxLen: 8 },
  { iso: 'IE', name: 'Ireland', dialCode: '+353', minLen: 9, maxLen: 9 },
  { iso: 'PT', name: 'Portugal', dialCode: '+351', minLen: 9, maxLen: 9 },
  { iso: 'BE', name: 'Belgium', dialCode: '+32', minLen: 8, maxLen: 9 },
  { iso: 'AT', name: 'Austria', dialCode: '+43', minLen: 10, maxLen: 11 },
  { iso: 'PL', name: 'Poland', dialCode: '+48', minLen: 9, maxLen: 9 },
  { iso: 'NZ', name: 'New Zealand', dialCode: '+64', minLen: 8, maxLen: 10 },
  { iso: 'JP', name: 'Japan', dialCode: '+81', minLen: 10, maxLen: 10 },
  { iso: 'KR', name: 'South Korea', dialCode: '+82', minLen: 9, maxLen: 11 },
  { iso: 'CN', name: 'China', dialCode: '+86', minLen: 11, maxLen: 11 },
  { iso: 'HK', name: 'Hong Kong', dialCode: '+852', minLen: 8, maxLen: 8 },
  { iso: 'TW', name: 'Taiwan', dialCode: '+886', minLen: 9, maxLen: 9 },
  { iso: 'MY', name: 'Malaysia', dialCode: '+60', minLen: 9, maxLen: 10 },
  { iso: 'ID', name: 'Indonesia', dialCode: '+62', minLen: 9, maxLen: 12 },
  { iso: 'TH', name: 'Thailand', dialCode: '+66', minLen: 9, maxLen: 9 },
  { iso: 'VN', name: 'Vietnam', dialCode: '+84', minLen: 9, maxLen: 10 },
  { iso: 'PH', name: 'Philippines', dialCode: '+63', minLen: 10, maxLen: 10 },
  { iso: 'NP', name: 'Nepal', dialCode: '+977', minLen: 10, maxLen: 10 },
  { iso: 'BD', name: 'Bangladesh', dialCode: '+880', minLen: 10, maxLen: 10 },
  { iso: 'LK', name: 'Sri Lanka', dialCode: '+94', minLen: 9, maxLen: 9 },
  { iso: 'PK', name: 'Pakistan', dialCode: '+92', minLen: 10, maxLen: 10 },
  { iso: 'BR', name: 'Brazil', dialCode: '+55', minLen: 10, maxLen: 11 },
  { iso: 'MX', name: 'Mexico', dialCode: '+52', minLen: 10, maxLen: 10 },
  { iso: 'AR', name: 'Argentina', dialCode: '+54', minLen: 10, maxLen: 11 },
  { iso: 'CO', name: 'Colombia', dialCode: '+57', minLen: 10, maxLen: 10 },
  { iso: 'CL', name: 'Chile', dialCode: '+56', minLen: 9, maxLen: 9 },
  { iso: 'ZA', name: 'South Africa', dialCode: '+27', minLen: 9, maxLen: 9 },
  { iso: 'NG', name: 'Nigeria', dialCode: '+234', minLen: 10, maxLen: 10 },
  { iso: 'KE', name: 'Kenya', dialCode: '+254', minLen: 9, maxLen: 9 },
  { iso: 'EG', name: 'Egypt', dialCode: '+20', minLen: 10, maxLen: 10 },
  { iso: 'GH', name: 'Ghana', dialCode: '+233', minLen: 9, maxLen: 9 },
  { iso: 'TR', name: 'Turkey', dialCode: '+90', minLen: 10, maxLen: 10 },
  { iso: 'IL', name: 'Israel', dialCode: '+972', minLen: 9, maxLen: 9 },
  { iso: 'RU', name: 'Russia', dialCode: '+7', minLen: 10, maxLen: 10 },
  { iso: 'UA', name: 'Ukraine', dialCode: '+380', minLen: 9, maxLen: 9 }
];

const TIMEZONE_TO_ISO = {
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Phoenix': 'US',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'Europe/London': 'GB',
  'Asia/Dubai': 'AE',
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Asia/Singapore': 'SG',
  'Asia/Riyadh': 'SA',
  'Asia/Qatar': 'QA',
  'Asia/Muscat': 'OM',
  'Asia/Kuwait': 'KW',
  'Asia/Bahrain': 'BH',
  'Europe/Berlin': 'DE',
  'Europe/Paris': 'FR',
  'Europe/Rome': 'IT',
  'Europe/Madrid': 'ES',
  'Europe/Amsterdam': 'NL',
  'Europe/Zurich': 'CH',
  'Asia/Tokyo': 'JP',
  'Asia/Seoul': 'KR',
  'Asia/Shanghai': 'CN',
  'Asia/Kuala_Lumpur': 'MY',
  'Asia/Jakarta': 'ID',
  'Asia/Bangkok': 'TH',
  'Asia/Manila': 'PH',
  'Asia/Kathmandu': 'NP',
  'Asia/Dhaka': 'BD',
  'Asia/Colombo': 'LK',
  'Asia/Karachi': 'PK',
  'Africa/Johannesburg': 'ZA',
  'Africa/Lagos': 'NG',
  'Africa/Nairobi': 'KE',
  'Africa/Cairo': 'EG',
  'Pacific/Auckland': 'NZ'
};

export function getCountryByIso(iso) {
  const upper = String(iso || 'IN').toUpperCase();
  return COUNTRIES.find(c => c.iso === upper) || COUNTRIES[0];
}

export function getCountryByDialCode(dialCode) {
  const normalized = String(dialCode || '').startsWith('+')
    ? String(dialCode)
    : `+${String(dialCode || '').replace(/\D/g, '')}`;
  return COUNTRIES.find(c => c.dialCode === normalized) || COUNTRIES[0];
}

/**
 * Immediate synchronous fallback based on browser timezone & locale.
 */
export function getLocaleFallbackCountry() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_TO_ISO[tz]) {
      return getCountryByIso(TIMEZONE_TO_ISO[tz]);
    }
    const lang = navigator.language || '';
    const parts = lang.split('-');
    if (parts.length > 1) {
      const match = COUNTRIES.find(c => c.iso === parts[1].toUpperCase());
      if (match) return match;
    }
  } catch (_) {}
  return getCountryByIso('IN');
}

const GEO_CACHE_KEY = 'vekyd_geo_cache_v1';

/**
 * Detects user's country code, country name, and city/state via IP geolocation
 * with timezone/locale fallback.
 */
export async function detectLocationGeo() {
  const fallbackCountry = getLocaleFallbackCountry();

  try {
    const cachedRaw = sessionStorage.getItem(GEO_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (cached && cached.countryIso && (Date.now() - (cached.ts || 0)) < 30 * 60 * 1000) {
        return cached;
      }
    }
  } catch (_) {}

  let iso = '';
  let city = '';
  let region = '';

  try {
    const res = await fetch('https://ipapi.co/json/');
    if (res && res.ok) {
      const data = await res.json();
      iso = data.country_code || '';
      city = data.city || '';
      region = data.region || '';
    }
  } catch (_) {}

  if (!iso) {
    try {
      const res2 = await fetch('https://ipwho.is/');
      if (res2 && res2.ok) {
        const data2 = await res2.json();
        if (data2 && data2.success !== false) {
          iso = data2.country_code || '';
          city = data2.city || '';
          region = data2.region || '';
        }
      }
    } catch (_) {}
  }

  // Fallback to existing visitor log if available
  if (!iso) {
    try {
      const logs = JSON.parse(localStorage.getItem('tc_visitor_logs_v2') || '[]');
      if (logs[0]) {
        iso = logs[0].countryCode || '';
        city = logs[0].city && logs[0].city !== 'Unknown City' ? logs[0].city : '';
        region = logs[0].region && logs[0].region !== 'Unknown Region' ? logs[0].region : '';
      }
    } catch (_) {}
  }

  const matched = iso ? getCountryByIso(iso) : fallbackCountry;
  const cityState = [city, region].filter(Boolean).join(', ');

  const result = {
    countryIso: matched.iso,
    dialCode: matched.dialCode,
    countryName: matched.name,
    cityState,
    ts: Date.now()
  };

  try {
    sessionStorage.setItem(GEO_CACHE_KEY, JSON.stringify(result));
  } catch (_) {}

  return result;
}

/**
 * Standard security validation for passwords:
 * - Minimum 8 characters
 * - At least 1 uppercase letter
 * - At least 1 lowercase letter
 * - At least 1 numeric digit
 * - At least 1 special character
 */
export function validatePasswordStrength(password = '') {
  const checks = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9\s]/.test(password)
  };
  const passed = Object.values(checks).filter(Boolean).length;
  const isValid = Object.values(checks).every(Boolean);

  let label = 'Weak';
  if (passed >= 5) label = 'Strong';
  else if (passed >= 3) label = 'Moderate';

  return { isValid, checks, score: passed, label };
}

/**
 * SHA-256 hex digest using Web Crypto API for local password storage fallback.
 */
export async function hashPasswordClient(str = '') {
  if (!str) return '';
  try {
    if (window.crypto && window.crypto.subtle) {
      const msgBuffer = new TextEncoder().encode(String(str));
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', msgBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (_) {}
  // Simple fallback if crypto.subtle is unavailable (e.g. non-HTTPS local IP)
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}
