import { Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import {
  KDF_ITERATIONS,
  base64ToBytes,
  bytesToBase64,
  deriveKeyFromPassword,
  generateRandomBytes,
} from "@/crypto/key-derivation";
import { decryptJson, encryptJson } from "@/crypto/encryption";
import { DecryptedVaultItem, VaultItemType } from "@/types/vault";

export interface EncryptedBackupEnvelope {
  format: "SECRETBOX_BACKUP_V1";
  createdAt: number;
  kdfSalt: string;
  iterations: number;
  nonce: string;
  ciphertext: string;
}

interface BackupInnerPayload {
  checksum: string;
  items: Array<{
    id: string;
    itemType: VaultItemType;
    payload: any;
    createdAt: number;
    updatedAt: number;
  }>;
}

function computeSimpleChecksum(items: any[]): string {
  return `${items.length}:${items.map((i) => i.id).join(",")}`;
}

export async function exportEncryptedBackup(
  items: DecryptedVaultItem[],
  backupPassword: string
): Promise<string> {
  const salt = await generateRandomBytes(16);
  const backupKey = await deriveKeyFromPassword(backupPassword, salt, KDF_ITERATIONS);

  const inner: BackupInnerPayload = {
    checksum: computeSimpleChecksum(items),
    items: items.map((i) => ({
      id: i.id,
      itemType: i.itemType,
      payload: i.payload,
      createdAt: i.createdAt,
      updatedAt: i.updatedAt,
    })),
  };

  const { encryptedPayload, nonce } = await encryptJson(inner, backupKey);
  const envelope: EncryptedBackupEnvelope = {
    format: "SECRETBOX_BACKUP_V1",
    createdAt: Date.now(),
    kdfSalt: bytesToBase64(salt),
    iterations: KDF_ITERATIONS,
    nonce,
    ciphertext: encryptedPayload,
  };

  const serialized = JSON.stringify(envelope, null, 2);

  if (Platform.OS === "web") {
    if (typeof document !== "undefined") {
      const blob = new Blob([serialized], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `SecretBox_Backup_${Date.now()}.sbvault`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
    return serialized;
  }

  const fileUri = `${FileSystem.cacheDirectory}SecretBox_Backup_${Date.now()}.sbvault`;
  await FileSystem.writeAsStringAsync(fileUri, serialized, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri, {
      mimeType: "application/json",
      dialogTitle: "Export Encrypted SecretBox Backup",
    });
  }
  return fileUri;
}

export async function verifyAndDecryptBackup(
  rawJson: string,
  backupPassword: string
): Promise<BackupInnerPayload["items"]> {
  const envelope = JSON.parse(rawJson) as EncryptedBackupEnvelope;
  if (envelope.format !== "SECRETBOX_BACKUP_V1") {
    throw new Error("Unsupported backup format");
  }

  const salt = base64ToBytes(envelope.kdfSalt);
  const key = await deriveKeyFromPassword(backupPassword, salt, envelope.iterations);

  const inner = decryptJson<BackupInnerPayload>(
    envelope.ciphertext,
    envelope.nonce,
    key
  );

  if (inner.checksum !== computeSimpleChecksum(inner.items)) {
    throw new Error("Backup integrity check failed");
  }
  return inner.items;
}
