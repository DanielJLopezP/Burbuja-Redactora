'use strict';

// Prefix that marks a value as encrypted with the OS secure store (safeStorage).
// Values without this prefix are treated as legacy plaintext (e.g. migrated
// from an older version) and returned as-is on decrypt.
const ENC_PREFIX = 'enc:v1:';

function encryptApiKey(plain, safe) {
  if (!plain) return '';
  if (!safe || !safe.isEncryptionAvailable || !safe.isEncryptionAvailable()) {
    return plain; // Fallback: store as plaintext when the OS store is unavailable.
  }
  const buf = safe.encryptString(plain);
  return ENC_PREFIX + Buffer.from(buf).toString('base64');
}

function decryptApiKey(stored, safe) {
  if (!stored) return '';
  if (!stored.startsWith(ENC_PREFIX)) return stored; // legacy plaintext
  if (!safe || !safe.isEncryptionAvailable || !safe.isEncryptionAvailable()) {
    return ''; // Can't decrypt without the store; treat as no key set.
  }
  try {
    const buf = Buffer.from(stored.slice(ENC_PREFIX.length), 'base64');
    return safe.decryptString(buf);
  } catch {
    return '';
  }
}

module.exports = { encryptApiKey, decryptApiKey, ENC_PREFIX };
