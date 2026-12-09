import {
  KDF_ALGORITHM,
  KDF_ITERATIONS,
  base64ToBytes,
  bytesToBase64,
  deriveKeyFromPassword,
  generateRandomBytes,
} from "@/crypto/key-derivation";
import { decryptJson, encryptJson } from "@/crypto/encryption";
import { VaultRepository } from "@/database/repository";
import {
  storeVaultKeyInKeystore,
  getVaultKeyFromKeystore,
  clearVaultKeyFromKeystore,
  authenticateWithBiometrics,
} from "@/storage/secure-storage";
import { VaultSettingsData } from "@/types/vault";

const KEY_CHECK_MAGIC = "SECRETBOX_VAULT_VERIFIED_V1";

export const DEFAULT_VAULT_SETTINGS: VaultSettingsData = {
  biometricsEnabled: false,
  autoLockSeconds: 120,
  clipboardClearSeconds: 30,
  hideSensitiveByDefault: true,
  failedAttempts: 0,
  lockedUntil: 0,
};

export async function isVaultInitialized(): Promise<boolean> {
  const settings = await VaultRepository.getSettings();
  return Boolean(settings);
}

export async function initializeVault(
  masterPassword: string,
  enableBiometrics: boolean
): Promise<Uint8Array> {
  const salt = await generateRandomBytes(16);
  const key = await deriveKeyFromPassword(masterPassword, salt, KDF_ITERATIONS);

  const keyCheck = await encryptJson({ magic: KEY_CHECK_MAGIC }, key);
  const initialSettings: VaultSettingsData = {
    ...DEFAULT_VAULT_SETTINGS,
    biometricsEnabled: enableBiometrics,
  };
  const encryptedSettings = await encryptJson(initialSettings, key);

  await VaultRepository.saveSettings({
    id: 1,
    kdfSalt: bytesToBase64(salt),
    kdfAlgorithm: KDF_ALGORITHM,
    kdfParameters: JSON.stringify({ iterations: KDF_ITERATIONS }),
    encryptedKeyCheck: JSON.stringify(keyCheck),
    settingsPayload: JSON.stringify(encryptedSettings),
  });

  if (enableBiometrics) {
    await storeVaultKeyInKeystore(bytesToBase64(key));
  }

  await VaultRepository.logSecurityEvent("VAULT_CREATED");
  return key;
}

export async function unlockWithMasterPassword(
  masterPassword: string
): Promise<Uint8Array> {
  const row = await VaultRepository.getSettings();
  if (!row) throw new Error("Vault is not initialized");

  const salt = base64ToBytes(row.kdfSalt);
  const params = JSON.parse(row.kdfParameters) as { iterations: number };
  const candidateKey = await deriveKeyFromPassword(
    masterPassword,
    salt,
    params.iterations
  );

  const keyCheckBox = JSON.parse(row.encryptedKeyCheck) as {
    encryptedPayload: string;
    nonce: string;
  };

  try {
    const check = decryptJson<{ magic: string }>(
      keyCheckBox.encryptedPayload,
      keyCheckBox.nonce,
      candidateKey
    );
    if (check.magic !== KEY_CHECK_MAGIC) {
      throw new Error("Invalid password");
    }
  } catch {
    await VaultRepository.logSecurityEvent("UNLOCK_FAILED_PASSWORD");
    throw new Error("Incorrect master password");
  }

  await VaultRepository.logSecurityEvent("UNLOCK_SUCCESS_PASSWORD");
  return candidateKey;
}

export async function unlockWithBiometrics(): Promise<Uint8Array> {
  const ok = await authenticateWithBiometrics();
  if (!ok) throw new Error("Biometric authentication cancelled");

  const storedB64 = await getVaultKeyFromKeystore();
  if (!storedB64) {
    throw new Error("Biometric key unavailable. Please unlock with master password.");
  }

  await VaultRepository.logSecurityEvent("UNLOCK_SUCCESS_BIOMETRIC");
  return base64ToBytes(storedB64);
}

export async function changeMasterPassword(
  currentPassword: string,
  newPassword: string
): Promise<Uint8Array> {
  const oldKey = await unlockWithMasterPassword(currentPassword);
  const row = await VaultRepository.getSettings();
  if (!row) throw new Error("Vault missing");

  const oldSettingsBox = JSON.parse(row.settingsPayload) as {
    encryptedPayload: string;
    nonce: string;
  };
  const currentSettings = decryptJson<VaultSettingsData>(
    oldSettingsBox.encryptedPayload,
    oldSettingsBox.nonce,
    oldKey
  );

  // Derive new key with fresh salt
  const newSalt = await generateRandomBytes(16);
  const newKey = await deriveKeyFromPassword(newPassword, newSalt, KDF_ITERATIONS);

  // Re-encrypt all vault items with new key
  const items = await VaultRepository.listItems();
  for (const item of items) {
    const decrypted = decryptJson(item.encryptedPayload, item.nonce, oldKey);
    const reEncrypted = await encryptJson(decrypted, newKey);
    await VaultRepository.upsertItem({
      ...item,
      encryptedPayload: reEncrypted.encryptedPayload,
      nonce: reEncrypted.nonce,
    });
  }

  const newKeyCheck = await encryptJson({ magic: KEY_CHECK_MAGIC }, newKey);
  const newSettingsEnc = await encryptJson(currentSettings, newKey);

  await VaultRepository.saveSettings({
    id: 1,
    kdfSalt: bytesToBase64(newSalt),
    kdfAlgorithm: KDF_ALGORITHM,
    kdfParameters: JSON.stringify({ iterations: KDF_ITERATIONS }),
    encryptedKeyCheck: JSON.stringify(newKeyCheck),
    settingsPayload: JSON.stringify(newSettingsEnc),
  });

  if (currentSettings.biometricsEnabled) {
    await storeVaultKeyInKeystore(bytesToBase64(newKey));
  } else {
    await clearVaultKeyFromKeystore();
  }

  await VaultRepository.logSecurityEvent("MASTER_PASSWORD_CHANGED");
  return newKey;
}
