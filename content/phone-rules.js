// Country table: dial codes, mobile number templates, aliases used for detection.
// Template syntax: X = any digit, [..] = one digit from the class, other chars literal.
(() => {
  const A = (self.__AFBA = self.__AFBA || {});
  if (A.phone) return;

  const COUNTRIES = {
    BD: { name: 'Bangladesh', dial: '880', trunk: '0', mobile: '01[3-9]XXXXXXXX', tz: ['Asia/Dhaka'], alias: ['bangladesh', 'bd', 'bgd'] },
    IN: { name: 'India', dial: '91', trunk: '', mobile: '[6-9]XXXXXXXXX', tz: ['Asia/Kolkata', 'Asia/Calcutta'], alias: ['india', 'in', 'ind', 'bharat'] },
    PK: { name: 'Pakistan', dial: '92', trunk: '0', mobile: '03[0-4]XXXXXXXX', tz: ['Asia/Karachi'], alias: ['pakistan', 'pk', 'pak'] },
    NP: { name: 'Nepal', dial: '977', trunk: '', mobile: '98[0-6]XXXXXXX', tz: ['Asia/Kathmandu', 'Asia/Katmandu'], alias: ['nepal', 'np', 'npl'] },
    LK: { name: 'Sri Lanka', dial: '94', trunk: '0', mobile: '07[0-8]XXXXXXX', tz: ['Asia/Colombo'], alias: ['sri lanka', 'lk', 'lka'] },
    US: { name: 'United States', dial: '1', trunk: '', mobile: '[2-9][0-8]X[2-9]XXXXXX', tz: ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Phoenix', 'America/Anchorage', 'Pacific/Honolulu', 'America/Detroit'], alias: ['united states', 'united states of america', 'usa', 'us', 'america', 'u.s.', 'u.s.a.'] },
    CA: { name: 'Canada', dial: '1', trunk: '', mobile: '[2-9][0-8]X[2-9]XXXXXX', tz: ['America/Toronto', 'America/Vancouver', 'America/Edmonton', 'America/Winnipeg', 'America/Halifax', 'America/St_Johns', 'America/Regina'], alias: ['canada', 'ca', 'can'] },
    GB: { name: 'United Kingdom', dial: '44', trunk: '0', mobile: '07[1-57-9]XXXXXXXX', tz: ['Europe/London'], alias: ['united kingdom', 'uk', 'gb', 'gbr', 'great britain', 'england', 'britain', 'scotland', 'wales'] },
    IE: { name: 'Ireland', dial: '353', trunk: '0', mobile: '08[35-9]XXXXXXX', tz: ['Europe/Dublin'], alias: ['ireland', 'ie', 'irl'] },
    AU: { name: 'Australia', dial: '61', trunk: '0', mobile: '04XXXXXXXX', tz: ['Australia/Sydney', 'Australia/Melbourne', 'Australia/Brisbane', 'Australia/Perth', 'Australia/Adelaide', 'Australia/Hobart', 'Australia/Darwin'], alias: ['australia', 'au', 'aus'] },
    NZ: { name: 'New Zealand', dial: '64', trunk: '0', mobile: '02[1-7]XXXXXXX', tz: ['Pacific/Auckland'], alias: ['new zealand', 'nz', 'nzl'] },
    AE: { name: 'United Arab Emirates', dial: '971', trunk: '0', mobile: '05[024-8]XXXXXXX', tz: ['Asia/Dubai'], alias: ['united arab emirates', 'uae', 'ae', 'are', 'emirates', 'dubai'] },
    SA: { name: 'Saudi Arabia', dial: '966', trunk: '0', mobile: '05XXXXXXXX', tz: ['Asia/Riyadh'], alias: ['saudi arabia', 'ksa', 'sa', 'sau', 'saudi'] },
    QA: { name: 'Qatar', dial: '974', trunk: '', mobile: '[3567]XXXXXXX', tz: ['Asia/Qatar'], alias: ['qatar', 'qa', 'qat'] },
    KW: { name: 'Kuwait', dial: '965', trunk: '', mobile: '[569]XXXXXXX', tz: ['Asia/Kuwait'], alias: ['kuwait', 'kw', 'kwt'] },
    OM: { name: 'Oman', dial: '968', trunk: '', mobile: '9XXXXXXX', tz: ['Asia/Muscat'], alias: ['oman', 'om', 'omn'] },
    EG: { name: 'Egypt', dial: '20', trunk: '0', mobile: '01[0125]XXXXXXXX', tz: ['Africa/Cairo'], alias: ['egypt', 'eg', 'egy'] },
    MY: { name: 'Malaysia', dial: '60', trunk: '0', mobile: '01[2-9]XXXXXXX', tz: ['Asia/Kuala_Lumpur', 'Asia/Kuching'], alias: ['malaysia', 'my', 'mys'] },
    SG: { name: 'Singapore', dial: '65', trunk: '', mobile: '[89]XXXXXXX', tz: ['Asia/Singapore'], alias: ['singapore', 'sg', 'sgp'] },
    ID: { name: 'Indonesia', dial: '62', trunk: '0', mobile: '08[1-3]XXXXXXXX', tz: ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura', 'Asia/Pontianak'], alias: ['indonesia', 'id', 'idn'] },
    PH: { name: 'Philippines', dial: '63', trunk: '0', mobile: '09[1-9]XXXXXXXX', tz: ['Asia/Manila'], alias: ['philippines', 'ph', 'phl'] },
    NG: { name: 'Nigeria', dial: '234', trunk: '0', mobile: '0[789][01]XXXXXXXX', tz: ['Africa/Lagos'], alias: ['nigeria', 'ng', 'nga'] },
    KE: { name: 'Kenya', dial: '254', trunk: '0', mobile: '07[0-9]XXXXXXX', tz: ['Africa/Nairobi'], alias: ['kenya', 'ke', 'ken'] },
    ZA: { name: 'South Africa', dial: '27', trunk: '0', mobile: '0[6-8][1-4]XXXXXXX', tz: ['Africa/Johannesburg'], alias: ['south africa', 'za', 'zaf'] },
    DE: { name: 'Germany', dial: '49', trunk: '0', mobile: '01[5-7][0-9]XXXXXXX', tz: ['Europe/Berlin'], alias: ['germany', 'deutschland', 'de', 'deu'] },
    FR: { name: 'France', dial: '33', trunk: '0', mobile: '0[67]XXXXXXXX', tz: ['Europe/Paris'], alias: ['france', 'fr', 'fra'] },
    ES: { name: 'Spain', dial: '34', trunk: '', mobile: '[67]XXXXXXXX', tz: ['Europe/Madrid'], alias: ['spain', 'españa', 'espana', 'es', 'esp'] },
    IT: { name: 'Italy', dial: '39', trunk: '', mobile: '3[2-9]XXXXXXXX', tz: ['Europe/Rome'], alias: ['italy', 'italia', 'it', 'ita'] },
    NL: { name: 'Netherlands', dial: '31', trunk: '0', mobile: '06XXXXXXXX', tz: ['Europe/Amsterdam'], alias: ['netherlands', 'nederland', 'holland', 'nl', 'nld'] },
    TR: { name: 'Turkey', dial: '90', trunk: '0', mobile: '05[0-5]XXXXXXXX', tz: ['Europe/Istanbul', 'Asia/Istanbul'], alias: ['turkey', 'türkiye', 'turkiye', 'tr', 'tur'] },
    BR: { name: 'Brazil', dial: '55', trunk: '', mobile: '[1-9][1-9]9XXXXXXXX', tz: ['America/Sao_Paulo', 'America/Fortaleza', 'America/Manaus', 'America/Recife', 'America/Bahia'], alias: ['brazil', 'brasil', 'br', 'bra'] },
    MX: { name: 'Mexico', dial: '52', trunk: '', mobile: '[2-9]XXXXXXXXX', tz: ['America/Mexico_City', 'America/Monterrey', 'America/Tijuana', 'America/Cancun'], alias: ['mexico', 'méxico', 'mx', 'mex'] },
    JP: { name: 'Japan', dial: '81', trunk: '0', mobile: '0[789]0XXXXXXXX', tz: ['Asia/Tokyo'], alias: ['japan', 'jp', 'jpn'] },
    CN: { name: 'China', dial: '86', trunk: '', mobile: '1[3-9]XXXXXXXXX', tz: ['Asia/Shanghai', 'Asia/Chongqing', 'Asia/Urumqi'], alias: ['china', 'cn', 'chn', "people's republic of china"] },
    KR: { name: 'South Korea', dial: '82', trunk: '0', mobile: '010XXXXXXXX', tz: ['Asia/Seoul'], alias: ['south korea', 'korea', 'republic of korea', 'kr', 'kor'] }
  };

  // ccTLD -> country (only where it differs from the ISO code or is common).
  const TLD = { uk: 'GB' };

  function randDigit(cls) {
    if (!cls) return String(Math.floor(Math.random() * 10));
    // cls like "3-9" or "024-8" or "1-57-9"
    const digits = [];
    for (let i = 0; i < cls.length; i++) {
      if (cls[i + 1] === '-' && cls[i + 2]) {
        for (let d = +cls[i]; d <= +cls[i + 2]; d++) digits.push(String(d));
        i += 2;
      } else {
        digits.push(cls[i]);
      }
    }
    return digits[Math.floor(Math.random() * digits.length)];
  }

  function fromTemplate(tpl) {
    let out = '';
    for (let i = 0; i < tpl.length; i++) {
      const c = tpl[i];
      if (c === 'X') out += randDigit();
      else if (c === '[') {
        const end = tpl.indexOf(']', i);
        out += randDigit(tpl.slice(i + 1, end));
        i = end;
      } else out += c;
    }
    return out;
  }

  function templateRegex(tpl) {
    return tpl.replace(/X/g, '\\d');
  }

  function templateLength(tpl) {
    return tpl.replace(/\[[^\]]*\]/g, 'X').length;
  }

  function get(code) {
    return COUNTRIES[code] || COUNTRIES.BD;
  }

  // National (local) mobile number, e.g. BD -> 01712345678
  function national(code) {
    return fromTemplate(get(code).mobile);
  }

  // International form without "+", e.g. BD -> 8801712345678
  function toInternational(code, nationalNumber) {
    const c = get(code);
    const rest = c.trunk && nationalNumber.startsWith(c.trunk) ? nationalNumber.slice(c.trunk.length) : nationalNumber;
    return c.dial + rest;
  }

  function isValid(code, value) {
    const c = get(code);
    const digits = String(value).replace(/[^\d]/g, '');
    const nat = new RegExp('^' + templateRegex(c.mobile) + '$');
    if (nat.test(digits)) return true;
    // International: dial + national without trunk
    const tplNoTrunk = c.trunk && c.mobile.startsWith(c.trunk) ? c.mobile.slice(c.trunk.length) : c.mobile;
    const intl = new RegExp('^(00)?' + c.dial + templateRegex(tplNoTrunk) + '$');
    return intl.test(digits);
  }

  function describe(code) {
    const c = get(code);
    const ex = national(code);
    const len = templateLength(c.mobile);
    return {
      code: COUNTRIES[code] ? code : 'BD',
      name: c.name,
      dial: c.dial,
      phoneRule:
        'National mobile format ' + c.mobile + ' (' + len + ' digits, X = any digit). ' +
        'With country code: +' + c.dial + ' followed by the number' + (c.trunk ? ' without the leading ' + c.trunk : '') + '.',
      phoneExample: ex + ' or +' + toInternational(code, ex)
    };
  }

  // Put digits into a placeholder-shaped layout like "(555) 555-5555" or "01XXX-XXXXXX".
  function formatLike(digits, template) {
    if (!template) return null;
    const slots = (template.match(/[\dxX#_•*]/g) || []).length;
    if (slots !== digits.length) return null;
    let i = 0;
    return template.replace(/[\dxX#_•*]/g, () => digits[i++]);
  }

  A.phone = { COUNTRIES, TLD, get, national, toInternational, isValid, describe, formatLike, fromTemplate };
})();
