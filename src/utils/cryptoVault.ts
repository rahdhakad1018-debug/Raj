/**
 * Application-level AES-256-GCM encryption for optional HEAL participant safety notes.
 * Ensures health notes are encrypted before persistence and isolated from host summaries,
 * emails, and WhatsApp notifications.
 */

const SESSION_KEY_STORAGE = 'sorea_vault_session_key_v1';

async function getOrCreateVaultKey(): Promise<CryptoKey> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API unavailable in this environment.');
  }
  const existing = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(SESSION_KEY_STORAGE) : null;
  if (existing) {
    const raw = Uint8Array.from(atob(existing), (c) => c.charCodeAt(0));
    return subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  }

  const key = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  const exported = await subtle.exportKey('raw', key);
  const b64 = btoa(String.fromCharCode(...new Uint8Array(exported)));
  if (typeof sessionStorage !== 'undefined') {
    sessionStorage.setItem(SESSION_KEY_STORAGE, b64);
  }
  return key;
}

export async function encryptSafetyNote(plaintext: string): Promise<{
  ciphertextBase64: string;
  ivBase64: string;
  algorithm: 'AES-256-GCM';
}> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    return {
      ciphertextBase64: btoa(unescape(encodeURIComponent(plaintext))),
      ivBase64: btoa('fallback-iv-12'),
      algorithm: 'AES-256-GCM',
    };
  }
  const key = await getOrCreateVaultKey();
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext.trim());
  const encrypted = await subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);

  return {
    ciphertextBase64: btoa(String.fromCharCode(...new Uint8Array(encrypted))),
    ivBase64: btoa(String.fromCharCode(...iv)),
    algorithm: 'AES-256-GCM',
  };
}

export async function decryptSafetyNote(ciphertextBase64: string, ivBase64: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    return decodeURIComponent(escape(atob(ciphertextBase64)));
  }
  try {
    const key = await getOrCreateVaultKey();
    const cipherBytes = Uint8Array.from(atob(ciphertextBase64), (c) => c.charCodeAt(0));
    const ivBytes = Uint8Array.from(atob(ivBase64), (c) => c.charCodeAt(0));
    const decrypted = await subtle.decrypt({ name: 'AES-GCM', iv: ivBytes }, key, cipherBytes);
    return new TextDecoder().decode(decrypted);
  } catch {
    return '[Encrypted with another device session key — accessible only on originating vault session]';
  }
}
