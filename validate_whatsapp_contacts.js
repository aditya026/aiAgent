// n8n Custom Code Tool: validate_whatsapp_contacts (JavaScript)
// Input: `query` = { contacts: [...] } (with input schema) or a JSON string. Output: JSON string.

const DEFAULT_CC = '91';
const SEPARATORS = /[\s\-().\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF\u2010-\u2015]/g;

function normalizePhone(raw) {
  if (typeof raw === 'number' && Number.isSafeInteger(raw) && raw > 0) raw = String(raw);
  if (typeof raw !== 'string') return { reason: 'Phone is missing or not a string' };

  let digits = raw.replace(SEPARATORS, '');
  if (!digits) return { reason: 'Phone is empty' };

  // An explicit + or 00 means the country code is already present.
  let international = false;
  if (digits.startsWith('+')) { digits = digits.slice(1); international = true; }
  if (digits.startsWith('00')) { digits = digits.slice(2); international = true; }

  if (!/^\d+$/.test(digits)) return { reason: 'Contains non-numeric characters' };

  if (!international) {
    if (/^[6-9]\d{9}$/.test(digits)) digits = DEFAULT_CC + digits;
    else if (/^0\d{10}$/.test(digits)) digits = DEFAULT_CC + digits.slice(1);
  }

  if (digits.startsWith('0')) return { reason: 'Country code cannot start with 0' };
  if (digits.length < 10) return { reason: `Too short (${digits.length} digits, minimum 10)` };
  if (digits.length > 15) return { reason: `Too long (${digits.length} digits, maximum 15)` };
  if (!international && digits.length === 10) {
    return { reason: 'Ambiguous 10-digit number: add + and the country code' };
  }
  if (digits.startsWith(DEFAULT_CC) && !/^91[1-9]\d{9}$/.test(digits)) {
    return { reason: 'Indian numbers need exactly 10 digits after 91, not starting with 0' };
  }
  if (/^(\d)\1+$/.test(digits.slice(-10))) return { reason: 'Placeholder number (repeated digit)' };

  return { phone: digits };
}

function cleanVars(vars) {
  if (!vars || typeof vars !== 'object' || Array.isArray(vars)) return {};
  return Object.fromEntries(
    Object.entries(vars)
      .filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v))
      .map(([k, v]) => [k, String(v)])
  );
}

function validateContacts(contacts) {
  if (!Array.isArray(contacts)) throw new Error('Input must be an array of contacts');

  const validContacts = [];
  const invalidContacts = [];
  const skippedDuplicates = [];
  const seen = new Set();

  for (const item of contacts) {
    const contact = item && typeof item === 'object' ? item : {};
    const name = typeof contact.name === 'string' ? contact.name.trim() : '';
    const originalPhone = String(contact.phone ?? '');
    const { phone, reason } = normalizePhone(contact.phone);

    if (reason) {
      invalidContacts.push({ originalPhone, name, reason });
    } else if (seen.has(phone)) {
      skippedDuplicates.push({ originalPhone, name, reason: 'Duplicate normalized number' });
    } else {
      seen.add(phone); // first occurrence wins
      validContacts.push({ name, phone, customVars: cleanVars(contact.customVars) });
    }
  }

  return {
    summary: {
      totalInput: contacts.length,
      validCount: validContacts.length,
      invalidCount: invalidContacts.length,
      duplicateCount: skippedDuplicates.length,
    },
    validContacts,
    invalidContacts,
    skippedDuplicates,
  };
}

const input = typeof query === 'string' ? JSON.parse(query) : query;
return JSON.stringify(validateContacts(Array.isArray(input) ? input : input?.contacts));