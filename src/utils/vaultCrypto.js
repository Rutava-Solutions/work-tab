/**
 * Zero-dependency Web Crypto API vault encryption using PBKDF2-SHA256 + AES-GCM-256.
 * Plaintext entries NEVER touch storage; without the PIN, only authenticated ciphertext is persisted.
 */

const VAULT_VERIFIER = 'WORK_TAB_VAULT_VERIFIED_V1';
const PBKDF2_ITERATIONS = 150000;

function bytesToB64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function b64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function randomBytes(len) {
  const buf = new Uint8Array(len);
  crypto.getRandomValues(buf);
  return buf;
}

async function deriveAesKey(pin, saltBytes) {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function aesEncryptText(key, plaintext) {
  const iv = randomBytes(12);
  const enc = new TextEncoder();
  const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plaintext));
  return {
    ivB64: bytesToB64(iv),
    cipherB64: bytesToB64(new Uint8Array(cipherBuf))
  };
}

async function aesDecryptText(key, ivB64, cipherB64) {
  const iv = b64ToBytes(ivB64);
  const cipher = b64ToBytes(cipherB64);
  const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
  return new TextDecoder().decode(plainBuf);
}

export async function setupVaultWithPin(pin, initialEntries = []) {
  const normalizedPin = String(pin || '').trim();
  if (normalizedPin.length < 4) {
    throw new Error('PIN must be at least 4 characters.');
  }
  const salt = randomBytes(16);
  const key = await deriveAesKey(normalizedPin, salt);
  const verifierEnc = await aesEncryptText(key, VAULT_VERIFIER);
  const payloadEnc = await aesEncryptText(key, JSON.stringify(initialEntries));

  return {
    isSetup: true,
    saltB64: bytesToB64(salt),
    verifierIvB64: verifierEnc.ivB64,
    verifierCipherB64: verifierEnc.cipherB64,
    payloadIvB64: payloadEnc.ivB64,
    payloadCipherB64: payloadEnc.cipherB64,
    updatedAt: Date.now()
  };
}

export async function unlockVaultWithPin(vaultState, pin) {
  if (!vaultState?.isSetup || !vaultState?.saltB64) {
    throw new Error('Vault is not initialized yet.');
  }
  const salt = b64ToBytes(vaultState.saltB64);
  const key = await deriveAesKey(String(pin || '').trim(), salt);

  try {
    const check = await aesDecryptText(key, vaultState.verifierIvB64, vaultState.verifierCipherB64);
    if (check !== VAULT_VERIFIER) {
      throw new Error('Invalid PIN');
    }
    if (!vaultState.payloadCipherB64) return [];
    const json = await aesDecryptText(key, vaultState.payloadIvB64, vaultState.payloadCipherB64);
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    throw new Error('Incorrect PIN. Vault remains locked and unreadable.');
  }
}

export async function encryptVaultEntriesWithPin(vaultState, pin, entries) {
  if (!vaultState?.isSetup || !vaultState?.saltB64) {
    return setupVaultWithPin(pin, entries);
  }
  const salt = b64ToBytes(vaultState.saltB64);
  const key = await deriveAesKey(String(pin || '').trim(), salt);
  // Confirm PIN matches verifier before re-encrypting payload
  const check = await aesDecryptText(key, vaultState.verifierIvB64, vaultState.verifierCipherB64);
  if (check !== VAULT_VERIFIER) {
    throw new Error('PIN verification failed.');
  }
  const payloadEnc = await aesEncryptText(key, JSON.stringify(entries));
  return {
    ...vaultState,
    payloadIvB64: payloadEnc.ivB64,
    payloadCipherB64: payloadEnc.cipherB64,
    updatedAt: Date.now()
  };
}

export async function changeVaultPin(vaultState, oldPin, newPin) {
  const entries = await unlockVaultWithPin(vaultState, oldPin);
  return setupVaultWithPin(newPin, entries);
}
