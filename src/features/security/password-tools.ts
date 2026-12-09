import * as ExpoCrypto from "expo-crypto";
import { DecryptedVaultItem, PasswordPayload } from "@/types/vault";

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: "Very Weak" | "Weak" | "Fair" | "Strong" | "Fortress";
  color: string;
}

export function evaluatePasswordStrength(pw: string): PasswordStrength {
  if (!pw) return { score: 0, label: "Very Weak", color: "#F06464" };
  let pts = 0;
  if (pw.length >= 8) pts++;
  if (pw.length >= 12) pts++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) pts++;
  if (/\d/.test(pw)) pts++;
  if (/[^A-Za-z0-9]/.test(pw)) pts++;

  if (pts <= 1) return { score: 1, label: "Weak", color: "#F06464" };
  if (pts === 2) return { score: 2, label: "Fair", color: "#F5B942" };
  if (pts <= 4) return { score: 3, label: "Strong", color: "#54D6A0" };
  return { score: 4, label: "Fortress", color: "#54D6A0" };
}

export function generateRandomPassword(options: {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
}): string {
  let charset = "";
  if (options.uppercase) charset += "ABCDEFGHJKLMNPQRSTUVWXYZ";
  if (options.lowercase) charset += "abcdefghijkmnopqrstuvwxyz";
  if (options.numbers) charset += "23456789";
  if (options.symbols) charset += "!@#$%^&*-_=+?";
  if (!charset) charset = "abcdefghijkmnopqrstuvwxyz23456789";

  const array = new Uint32Array(options.length);
  ExpoCrypto.getRandomValues(array);
  let result = "";
  for (let i = 0; i < options.length; i++) {
    result += charset[array[i] % charset.length];
  }
  return result;
}

export function generateRandomPin(digits = 6): string {
  const array = new Uint32Array(digits);
  ExpoCrypto.getRandomValues(array);
  let pin = "";
  for (let i = 0; i < digits; i++) {
    pin += String(array[i] % 10);
  }
  return pin;
}

export function analyzeVaultSecurityHealth(items: DecryptedVaultItem[]) {
  const passwordItems = items.filter((i) => i.itemType === "password");
  const weakItems: DecryptedVaultItem[] = [];
  const reusedMap = new Map<string, DecryptedVaultItem[]>();

  for (const item of passwordItems) {
    const p = item.payload as PasswordPayload;
    const strength = evaluatePasswordStrength(p.password);
    if (strength.score <= 2) {
      weakItems.push(item);
    }
    const existing = reusedMap.get(p.password) || [];
    existing.push(item);
    reusedMap.set(p.password, existing);
  }

  const reusedGroups = Array.from(reusedMap.values()).filter((g) => g.length > 1);
  const totalPasswords = passwordItems.length;
  const issueCount = weakItems.length + reusedGroups.reduce((acc, g) => acc + g.length, 0);
  const healthScore =
    totalPasswords === 0
      ? 100
      : Math.max(0, Math.round(100 - (issueCount / (totalPasswords * 1.5)) * 100));

  return {
    totalPasswords,
    weakCount: weakItems.length,
    reusedCount: reusedGroups.reduce((acc, g) => acc + g.length, 0),
    weakItems,
    reusedGroups,
    healthScore,
  };
}
