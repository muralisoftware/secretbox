import { gcm } from "@noble/ciphers/aes";
import {
  base64ToBytes,
  bytesToBase64,
  generateRandomBytes,
} from "@/crypto/key-derivation";

const NONCE_LENGTH = 12; // 96-bit standard AES-GCM nonce

export async function encryptBytes(
  plaintext: Uint8Array,
  key: Uint8Array
): Promise<{ ciphertextB64: string; nonceB64: string }> {
  const nonce = await generateRandomBytes(NONCE_LENGTH);
  const cipher = gcm(key, nonce);
  const ciphertext = cipher.encrypt(plaintext);
  return {
    ciphertextB64: bytesToBase64(ciphertext),
    nonceB64: bytesToBase64(nonce),
  };
}

export function decryptBytes(
  ciphertextB64: string,
  nonceB64: string,
  key: Uint8Array
): Uint8Array {
  const ciphertext = base64ToBytes(ciphertextB64);
  const nonce = base64ToBytes(nonceB64);
  const cipher = gcm(key, nonce);
  return cipher.decrypt(ciphertext);
}

export async function encryptJson<T>(
  data: T,
  key: Uint8Array
): Promise<{ encryptedPayload: string; nonce: string }> {
  const encoder = new TextEncoder();
  const plaintext = encoder.encode(JSON.stringify(data));
  const { ciphertextB64, nonceB64 } = await encryptBytes(plaintext, key);
  return {
    encryptedPayload: ciphertextB64,
    nonce: nonceB64,
  };
}

export function decryptJson<T>(
  encryptedPayload: string,
  nonce: string,
  key: Uint8Array
): T {
  const plaintext = decryptBytes(encryptedPayload, nonce, key);
  const decoder = new TextDecoder();
  return JSON.parse(decoder.decode(plaintext)) as T;
}
