import { StoreSettings } from '../types';
import { localDB } from './supabase';

const OTP_STORAGE_KEY = 'maison_alice_admin_reset_otp';
const PBKDF2_ITERATIONS = 100_000;
const PBKDF2_KEY_BITS = 256;

/**
 * Cryptographically secure random integer in [0, maxExclusive).
 * Uses rejection sampling to avoid modulo bias. Never use Math.random() for secrets.
 */
function secureRandomInt(maxExclusive: number): number {
  const array = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / maxExclusive) * maxExclusive;
  let value: number;
  do {
    crypto.getRandomValues(array);
    value = array[0];
  } while (value >= limit);
  return value % maxExclusive;
}

function secureRandomString(length: number, alphabet: string): string {
  return Array.from({ length }, () => alphabet[secureRandomInt(alphabet.length)]).join('');
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(Math.floor(hex.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function derivePasswordBits(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations, hash: 'SHA-256' },
    keyMaterial,
    PBKDF2_KEY_BITS
  );
  return new Uint8Array(bits);
}

/**
 * Hashes an admin password with PBKDF2-SHA256 (100k iterations, 16-byte random salt).
 * Stored format: pbkdf2$<iterations>$<saltHex>$<hashHex>. The plain password is never stored.
 */
export async function hashAdminPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const derived = await derivePasswordBits(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toHex(salt)}$${toHex(derived)}`;
}

/**
 * Verifies a password against a stored PBKDF2 hash (constant-time comparison).
 * Returns false for any legacy/unknown format — never falls back to plain text.
 */
export async function verifyAdminPassword(
  password: string,
  storedHash: string | undefined
): Promise<boolean> {
  if (!storedHash) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;

  const iterations = parseInt(parts[1], 10);
  if (!Number.isFinite(iterations) || iterations < 1) return false;

  const derived = await derivePasswordBits(password, fromHex(parts[2]), iterations);
  const actual = toHex(derived);
  const expected = parts[3];
  if (actual.length !== expected.length) return false;

  let diff = 0;
  for (let i = 0; i < actual.length; i++) {
    diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Generates a readable backup recovery key (e.g. ALICE-7F4K-9M2P)
 */
export function generateBackupRecoveryKey(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  return `ALICE-${secureRandomString(4, chars)}-${secureRandomString(4, chars)}`;
}

/**
 * Generates a 6-digit numeric reset code valid for 10 minutes
 */
export function createPasswordResetOtp(email: string): string {
  const code = String(100000 + secureRandomInt(900000));
  const payload: StoredResetOtp = {
    email: email.trim().toLowerCase(),
    code,
    expiresAt: Date.now() + 10 * 60 * 1000
  };
  localStorage.setItem(OTP_STORAGE_KEY, JSON.stringify(payload));
  return code;
}

interface StoredResetOtp {
  email: string;
  code: string;
  expiresAt: number;
}

/**
 * Verifies a 6-digit reset OTP code against stored challenge
 */
export function verifyPasswordResetOtp(email: string, code: string): { valid: boolean; reason?: string } {
  try {
    const raw = localStorage.getItem(OTP_STORAGE_KEY);
    if (!raw) {
      return { valid: false, reason: 'Aucun code de récupération actif. Veuillez demander un nouveau code.' };
    }
    const parsed: StoredResetOtp = JSON.parse(raw);
    if (Date.now() > parsed.expiresAt) {
      localStorage.removeItem(OTP_STORAGE_KEY);
      return { valid: false, reason: 'Ce code a expiré (validité 10 minutes). Veuillez en générer un nouveau.' };
    }
    if (parsed.email !== email.trim().toLowerCase()) {
      return { valid: false, reason: 'Adresse email différente de celle ayant demandé le code.' };
    }
    if (parsed.code !== code.trim()) {
      return { valid: false, reason: 'Code de vérification à 6 chiffres incorrect.' };
    }
    localStorage.removeItem(OTP_STORAGE_KEY);
    return { valid: true };
  } catch {
    return { valid: false, reason: 'Erreur lors de la vérification du code.' };
  }
}

/**
 * Sends the 6-digit recovery code to the admin's registered email address
 * via FormSubmit AJAX endpoint (free, zero-backend email delivery)
 */
export async function sendRecoveryEmail(
  adminEmail: string,
  otpCode: string
): Promise<{ sent: boolean; message: string }> {
  const cleanEmail = adminEmail.trim().toLowerCase();

  try {
    const response = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(cleanEmail)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({
        _subject: `Maison Alice Bamako — Code de récupération Admin (${otpCode})`,
        _template: 'table',
        _captcha: 'false',
        Marque: 'Maison Alice — Haute Confiserie Bamako',
        Action: 'Réinitialisation du mot de passe Administrateur',
        'Code de vérification (valide 10 min)': otpCode,
        Instructions:
          'Saisissez ce code à 6 chiffres sur la page #admin de Maison Alice pour choisir votre nouveau mot de passe.'
      })
    });

    if (response.ok) {
      return {
        sent: true,
        message: `Un code de récupération à 6 chiffres a été envoyé à ${cleanEmail}. Vérifiez votre boîte de réception (et vos courriers indésirables).`
      };
    }

    return {
      sent: false,
      message:
        "Le service d'envoi d'email n'a pas pu aboutir immédiatement. Vous pouvez utiliser votre Clé de Secours Admin ou réessayer."
    };
  } catch {
    return {
      sent: false,
      message:
        'Connexion au serveur mail indisponible. Vous pouvez réinitialiser votre accès immédiatement avec votre Clé de Secours Admin.'
    };
  }
}

/**
 * Registers or updates the admin account with email, hashed password, and recovery key
 */
export async function registerAdminAccount(
  email: string,
  password: string,
  customRecoveryKey?: string
): Promise<{ settings: StoreSettings; recoveryKey: string }> {
  const currentSettings = localDB.getSettings();
  const recoveryKey = (customRecoveryKey || currentSettings.adminRecoveryKey || generateBackupRecoveryKey())
    .trim()
    .toUpperCase();

  const updated: StoreSettings = {
    ...currentSettings,
    adminEmail: email.trim().toLowerCase(),
    adminPasswordHash: await hashAdminPassword(password.trim()),
    adminRecoveryKey: recoveryKey,
    isAdminRegistered: true
  };

  localDB.saveSettings(updated);
  return { settings: updated, recoveryKey };
}
