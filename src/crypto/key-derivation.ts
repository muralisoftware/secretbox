import { pbkdf2Async } from "@noble/hashes/pbkdf2";
import { sha256 } from "@noble/hashes/sha256";
import * as ExpoCrypto from "expo-crypto";

export const KDF_ALGORITHM = "PBKDF2-HMAC-SHA256";
export const KDF_ITERATIONS = 100_000;
export const KEY_LENGTH_BYTES = 32; // 256-bit AES key

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function generateRandomBytes(length: number): Promise<Uint8Array> {
  return ExpoCrypto.getRandomBytesAsync(length);
}

/**
 * Derives a 256-bit encryption key from the master password and salt
 * using audited PBKDF2-HMAC-SHA256 (100,000 iterations).
 * Uses native WebCrypto when available and yields to the UI thread otherwise.
 */
export async function deriveKeyFromPassword(
  password: string,
  salt: Uint8Array,
  iterations: number = KDF_ITERATIONS
): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const passwordBytes = encoder.encode(password);

  const subtle = typeof globalThis !== "undefined" ? globalThis.crypto?.subtle : undefined;
  if (subtle) {
    try {
      const baseKey = await subtle.importKey(
        "raw",
        passwordBytes,
        "PBKDF2",
        false,
        ["deriveBits"]
      );
      const saltBuffer = new Uint8Array(salt).buffer;
      const bits = await subtle.deriveBits(
        {
          name: "PBKDF2",
          hash: "SHA-256",
          salt: saltBuffer,
          iterations,
        },
        baseKey,
        KEY_LENGTH_BYTES * 8
      );
      return new Uint8Array(bits);
    } catch {
      // Fall back to async JS PBKDF2 if WebCrypto PBKDF2 is unavailable
    }
  }

  // Yield one frame so loading spinners render before CPU-bound derivation begins
  await new Promise((resolve) => setTimeout(resolve, 32));
  return pbkdf2Async(sha256, passwordBytes, salt, {
    c: iterations,
    dkLen: KEY_LENGTH_BYTES,
    asyncTick: 16,
  });
}
