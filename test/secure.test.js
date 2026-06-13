const { test } = require('node:test');
const assert = require('node:assert');
const { encryptApiKey, decryptApiKey, ENC_PREFIX } = require('../src/main/secure');

// Fake of Electron's safeStorage that is reversible and inspectable.
const fakeSafe = {
  isEncryptionAvailable: () => true,
  encryptString: (s) => Buffer.from('CIPHER::' + s, 'utf8'),
  decryptString: (buf) => {
    const s = buf.toString('utf8');
    if (!s.startsWith('CIPHER::')) throw new Error('bad ciphertext');
    return s.slice('CIPHER::'.length);
  },
};

const unavailableSafe = {
  isEncryptionAvailable: () => false,
  encryptString: () => { throw new Error('unavailable'); },
  decryptString: () => { throw new Error('unavailable'); },
};

test('empty key encrypts to empty string', () => {
  assert.strictEqual(encryptApiKey('', fakeSafe), '');
});

test('encrypted value is prefixed and does not contain the plaintext', () => {
  const enc = encryptApiKey('sk-secret-123', fakeSafe);
  assert.ok(enc.startsWith(ENC_PREFIX));
  assert.doesNotMatch(enc, /sk-secret-123/);
});

test('encrypt then decrypt round-trips', () => {
  const enc = encryptApiKey('sk-secret-123', fakeSafe);
  assert.strictEqual(decryptApiKey(enc, fakeSafe), 'sk-secret-123');
});

test('decrypt returns legacy plaintext (no prefix) unchanged', () => {
  assert.strictEqual(decryptApiKey('sk-plain-old', fakeSafe), 'sk-plain-old');
});

test('decrypt of empty is empty', () => {
  assert.strictEqual(decryptApiKey('', fakeSafe), '');
});

test('encrypt falls back to plaintext when encryption is unavailable', () => {
  assert.strictEqual(encryptApiKey('sk-x', unavailableSafe), 'sk-x');
});

test('decrypt of an encrypted value returns empty when encryption is unavailable', () => {
  const enc = encryptApiKey('sk-x', fakeSafe);
  assert.strictEqual(decryptApiKey(enc, unavailableSafe), '');
});

test('decrypt of corrupted ciphertext returns empty instead of throwing', () => {
  assert.strictEqual(decryptApiKey(ENC_PREFIX + 'not-base64-$$$', fakeSafe), '');
});

test('works when no safe is provided (returns plaintext as-is)', () => {
  assert.strictEqual(encryptApiKey('sk-x'), 'sk-x');
  assert.strictEqual(decryptApiKey('sk-x'), 'sk-x');
});
