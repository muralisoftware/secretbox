import { Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { encryptBytes, decryptBytes } from "@/crypto/encryption";
import { base64ToBytes, bytesToBase64 } from "@/crypto/key-derivation";

const VAULT_FILES_DIR = `${FileSystem.documentDirectory || ""}secretbox_files/`;

async function ensureDir(): Promise<void> {
  if (Platform.OS === "web" || !FileSystem.documentDirectory) return;
  const info = await FileSystem.getInfoAsync(VAULT_FILES_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(VAULT_FILES_DIR, { intermediates: true });
  }
}

/**
 * Encrypts a file's bytes with AES-256-GCM BEFORE writing to local storage.
 */
export async function saveEncryptedAttachment(
  attachmentId: string,
  sourceUri: string,
  key: Uint8Array
): Promise<{ encryptedFilePath: string; encryptedFileSize: number }> {
  let rawBytes: Uint8Array;

  if (Platform.OS === "web") {
    const resp = await fetch(sourceUri);
    const buf = await resp.arrayBuffer();
    rawBytes = new Uint8Array(buf);
  } else {
    const b64 = await FileSystem.readAsStringAsync(sourceUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    rawBytes = base64ToBytes(b64);
  }

  const { ciphertextB64, nonceB64 } = await encryptBytes(rawBytes, key);
  const packed = JSON.stringify({ nonce: nonceB64, data: ciphertextB64 });

  if (Platform.OS === "web") {
    await AsyncStorage.setItem(`sb_file_${attachmentId}`, packed);
    return {
      encryptedFilePath: `web://sb_file_${attachmentId}`,
      encryptedFileSize: packed.length,
    };
  }

  await ensureDir();
  const destPath = `${VAULT_FILES_DIR}${attachmentId}.sbx`;
  await FileSystem.writeAsStringAsync(destPath, packed, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  return {
    encryptedFilePath: destPath,
    encryptedFileSize: packed.length,
  };
}

export async function readDecryptedAttachmentBase64(
  encryptedFilePath: string,
  key: Uint8Array
): Promise<string> {
  let packed: string;
  if (Platform.OS === "web" || encryptedFilePath.startsWith("web://")) {
    const storageKey = encryptedFilePath.replace("web://", "");
    const raw = await AsyncStorage.getItem(storageKey);
    if (!raw) throw new Error("Encrypted attachment not found");
    packed = raw;
  } else {
    packed = await FileSystem.readAsStringAsync(encryptedFilePath, {
      encoding: FileSystem.EncodingType.UTF8,
    });
  }

  const parsed = JSON.parse(packed) as { nonce: string; data: string };
  const decryptedBytes = decryptBytes(parsed.data, parsed.nonce, key);
  return bytesToBase64(decryptedBytes);
}

export async function deleteEncryptedAttachment(encryptedFilePath: string): Promise<void> {
  if (!encryptedFilePath) return;
  try {
    if (Platform.OS === "web" || encryptedFilePath.startsWith("web://")) {
      const storageKey = encryptedFilePath.replace("web://", "");
      await AsyncStorage.removeItem(storageKey);
      return;
    }
    await FileSystem.deleteAsync(encryptedFilePath, { idempotent: true });
  } catch {}
}
