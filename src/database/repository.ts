import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getDb } from "./sqlite-db";
import { deleteEncryptedAttachment } from "@/storage/file-storage";
import { SecurityEvent, VaultItemRecord } from "@/types/vault";

export interface VaultSettingsRow {
  id: number;
  kdfSalt: string;
  kdfAlgorithm: string;
  kdfParameters: string;
  encryptedKeyCheck: string; // JSON { encryptedPayload, nonce }
  settingsPayload: string; // JSON { encryptedPayload, nonce } or plain defaults before unlock
}

export interface VaultAttachmentRow {
  id: string;
  itemId: string;
  encryptedFilePath: string;
  encryptedFileSize: number;
  createdAt: number;
}

const WEB_KEYS = {
  settings: "sb_vault_settings",
  items: "sb_vault_items",
  attachments: "sb_vault_attachments",
  events: "sb_security_events",
  lockout: "sb_unlock_lockout",
};

export const VaultRepository = {
  async getSettings(): Promise<VaultSettingsRow | null> {
    if (Platform.OS === "web") {
      const raw = await AsyncStorage.getItem(WEB_KEYS.settings);
      return raw ? JSON.parse(raw) : null;
    }
    const db = await getDb();
    if (!db) return null;
    const row = await db.getFirstAsync<any>("SELECT * FROM vault_settings WHERE id = 1");
    if (!row) return null;
    return {
      id: row.id,
      kdfSalt: row.kdf_salt,
      kdfAlgorithm: row.kdf_algorithm,
      kdfParameters: row.kdf_parameters,
      encryptedKeyCheck: row.encrypted_key_check,
      settingsPayload: row.settings_payload,
    };
  },

  async saveSettings(row: VaultSettingsRow): Promise<void> {
    if (Platform.OS === "web") {
      await AsyncStorage.setItem(WEB_KEYS.settings, JSON.stringify(row));
      return;
    }
    const db = await getDb();
    if (!db) return;
    await db.runAsync(
      `INSERT OR REPLACE INTO vault_settings (id, kdf_salt, kdf_algorithm, kdf_parameters, encrypted_key_check, settings_payload)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        1,
        row.kdfSalt,
        row.kdfAlgorithm,
        row.kdfParameters,
        row.encryptedKeyCheck,
        row.settingsPayload,
      ]
    );
  },

  async listItems(): Promise<VaultItemRecord[]> {
    if (Platform.OS === "web") {
      const raw = await AsyncStorage.getItem(WEB_KEYS.items);
      return raw ? JSON.parse(raw) : [];
    }
    const db = await getDb();
    if (!db) return [];
    const rows = await db.getAllAsync<any>(
      "SELECT * FROM vault_items ORDER BY updated_at DESC"
    );
    return rows.map((r) => ({
      id: r.id,
      itemType: r.item_type,
      encryptedPayload: r.encrypted_payload,
      nonce: r.nonce,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  },

  async upsertItem(item: VaultItemRecord): Promise<void> {
    if (Platform.OS === "web") {
      const items = await this.listItems();
      const idx = items.findIndex((i) => i.id === item.id);
      if (idx >= 0) items[idx] = item;
      else items.unshift(item);
      await AsyncStorage.setItem(WEB_KEYS.items, JSON.stringify(items));
      return;
    }
    const db = await getDb();
    if (!db) return;
    await db.runAsync(
      `INSERT OR REPLACE INTO vault_items (id, item_type, encrypted_payload, nonce, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        item.id,
        item.itemType,
        item.encryptedPayload,
        item.nonce,
        item.createdAt,
        item.updatedAt,
      ]
    );
  },

  async deleteItem(id: string): Promise<void> {
    if (Platform.OS === "web") {
      const items = await this.listItems();
      await AsyncStorage.setItem(
        WEB_KEYS.items,
        JSON.stringify(items.filter((i) => i.id !== id))
      );
      const rawAtt = await AsyncStorage.getItem(WEB_KEYS.attachments);
      if (rawAtt) {
        const list: VaultAttachmentRow[] = JSON.parse(rawAtt);
        const toDelete = list.filter((a) => a.itemId === id);
        for (const att of toDelete) {
          await deleteEncryptedAttachment(att.encryptedFilePath);
        }
        await AsyncStorage.setItem(
          WEB_KEYS.attachments,
          JSON.stringify(list.filter((a) => a.itemId !== id))
        );
      }
      return;
    }
    const db = await getDb();
    if (!db) return;
    const atts = await db.getAllAsync<{ encrypted_file_path: string }>(
      "SELECT encrypted_file_path FROM vault_attachments WHERE item_id = ?",
      [id]
    );
    for (const att of atts) {
      await deleteEncryptedAttachment(att.encrypted_file_path);
    }
    await db.runAsync("DELETE FROM vault_items WHERE id = ?", [id]);
    await db.runAsync("DELETE FROM vault_attachments WHERE item_id = ?", [id]);
  },

  async saveAttachment(att: VaultAttachmentRow): Promise<void> {
    if (Platform.OS === "web") {
      const raw = await AsyncStorage.getItem(WEB_KEYS.attachments);
      const list: VaultAttachmentRow[] = raw ? JSON.parse(raw) : [];
      list.push(att);
      await AsyncStorage.setItem(WEB_KEYS.attachments, JSON.stringify(list));
      return;
    }
    const db = await getDb();
    if (!db) return;
    await db.runAsync(
      `INSERT OR REPLACE INTO vault_attachments (id, item_id, encrypted_file_path, encrypted_file_size, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [att.id, att.itemId, att.encryptedFilePath, att.encryptedFileSize, att.createdAt]
    );
  },

  async getAttachmentById(id: string): Promise<VaultAttachmentRow | null> {
    if (Platform.OS === "web") {
      const raw = await AsyncStorage.getItem(WEB_KEYS.attachments);
      const list: VaultAttachmentRow[] = raw ? JSON.parse(raw) : [];
      return list.find((a) => a.id === id) || null;
    }
    const db = await getDb();
    if (!db) return null;
    const r = await db.getFirstAsync<any>("SELECT * FROM vault_attachments WHERE id = ?", [id]);
    if (!r) return null;
    return {
      id: r.id,
      itemId: r.item_id,
      encryptedFilePath: r.encrypted_file_path,
      encryptedFileSize: r.encrypted_file_size,
      createdAt: r.created_at,
    };
  },

  async logSecurityEvent(eventType: string): Promise<void> {
    const evt: SecurityEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      eventType,
      createdAt: Date.now(),
    };
    if (Platform.OS === "web") {
      const raw = await AsyncStorage.getItem(WEB_KEYS.events);
      const list: SecurityEvent[] = raw ? JSON.parse(raw) : [];
      list.unshift(evt);
      await AsyncStorage.setItem(WEB_KEYS.events, JSON.stringify(list.slice(0, 50)));
      return;
    }
    const db = await getDb();
    if (!db) return;
    await db.runAsync(
      "INSERT INTO security_events (id, event_type, created_at) VALUES (?, ?, ?)",
      [evt.id, evt.eventType, evt.createdAt]
    );
  },

  async listSecurityEvents(): Promise<SecurityEvent[]> {
    if (Platform.OS === "web") {
      const raw = await AsyncStorage.getItem(WEB_KEYS.events);
      return raw ? JSON.parse(raw) : [];
    }
    const db = await getDb();
    if (!db) return [];
    const rows = await db.getAllAsync<any>(
      "SELECT * FROM security_events ORDER BY created_at DESC LIMIT 30"
    );
    return rows.map((r) => ({
      id: r.id,
      eventType: r.event_type,
      createdAt: r.created_at,
    }));
  },

  async getUnlockLockoutState(): Promise<{ failedCount: number; cooldownUntil: number }> {
    try {
      const raw = await AsyncStorage.getItem(WEB_KEYS.lockout);
      if (!raw) return { failedCount: 0, cooldownUntil: 0 };
      const parsed = JSON.parse(raw);
      return {
        failedCount: Number(parsed.failedCount) || 0,
        cooldownUntil: Number(parsed.cooldownUntil) || 0,
      };
    } catch {
      return { failedCount: 0, cooldownUntil: 0 };
    }
  },

  async saveUnlockLockoutState(failedCount: number, cooldownUntil: number): Promise<void> {
    await AsyncStorage.setItem(
      WEB_KEYS.lockout,
      JSON.stringify({ failedCount, cooldownUntil })
    );
  },
};
