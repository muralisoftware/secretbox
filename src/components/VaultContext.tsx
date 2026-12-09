import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { AppState, AppStateStatus } from "react-native";
import * as Clipboard from "expo-clipboard";
import * as ExpoCrypto from "expo-crypto";
import { router } from "expo-router";
import {
  DecryptedPayload,
  DecryptedVaultItem,
  VaultItemType,
  VaultSettingsData,
} from "@/types/vault";
import { DEFAULT_VAULT_SETTINGS } from "@/crypto/key-management";
import { decryptJson, encryptJson } from "@/crypto/encryption";
import { VaultRepository } from "@/database/repository";

interface VaultContextType {
  isUnlocked: boolean;
  items: DecryptedVaultItem[];
  settings: VaultSettingsData;
  vaultKey: Uint8Array | null;
  unlockWithKey: (key: Uint8Array) => Promise<void>;
  lockVault: () => void;
  refreshItems: (keyOverride?: Uint8Array) => Promise<void>;
  saveVaultItem: (
    itemType: VaultItemType,
    payload: DecryptedPayload,
    existingId?: string
  ) => Promise<string>;
  deleteVaultItem: (id: string) => Promise<void>;
  updateSettings: (next: Partial<VaultSettingsData>) => Promise<void>;
  copyWithAutoClear: (text: string, label?: string) => Promise<void>;
  clipboardNotice: string | null;
}

const VaultContext = createContext<VaultContextType | null>(null);

export function VaultProvider({ children }: { children: React.ReactNode }) {
  const [vaultKey, setVaultKey] = useState<Uint8Array | null>(null);
  const [items, setItems] = useState<DecryptedVaultItem[]>([]);
  const [settings, setSettings] = useState<VaultSettingsData>(DEFAULT_VAULT_SETTINGS);
  const [clipboardNotice, setClipboardNotice] = useState<string | null>(null);

  const backgroundTimestamp = useRef<number | null>(null);
  const clipboardTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const lockVault = () => {
    if (vaultKey) {
      vaultKey.fill(0);
    }
    setVaultKey(null);
    setItems([]);
    router.replace("/unlock");
  };

  // Auto-lock when app goes to background beyond configured timeout
  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState: AppStateStatus) => {
      if (nextState === "background" || nextState === "inactive") {
        backgroundTimestamp.current = Date.now();
      } else if (nextState === "active" && backgroundTimestamp.current && vaultKey) {
        const elapsedSec = (Date.now() - backgroundTimestamp.current) / 1000;
        backgroundTimestamp.current = null;
        if (elapsedSec >= settings.autoLockSeconds) {
          lockVault();
        }
      }
    });
    return () => sub.remove();
  }, [vaultKey, settings.autoLockSeconds]);

  const refreshItems = async (keyOverride?: Uint8Array) => {
    const activeKey = keyOverride || vaultKey;
    if (!activeKey) return;

    const rawRows = await VaultRepository.listItems();
    const decrypted: DecryptedVaultItem[] = [];
    for (const row of rawRows) {
      try {
        const payload = decryptJson<DecryptedPayload>(
          row.encryptedPayload,
          row.nonce,
          activeKey
        );
        decrypted.push({
          id: row.id,
          itemType: row.itemType,
          payload,
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
        });
      } catch {}
    }
    setItems(decrypted);

    const sRow = await VaultRepository.getSettings();
    if (sRow) {
      try {
        const sBox = JSON.parse(sRow.settingsPayload) as {
          encryptedPayload: string;
          nonce: string;
        };
        const decSettings = decryptJson<VaultSettingsData>(
          sBox.encryptedPayload,
          sBox.nonce,
          activeKey
        );
        setSettings(decSettings);
      } catch {}
    }
  };

  const unlockWithKey = async (key: Uint8Array) => {
    setVaultKey(key);
    await refreshItems(key);
  };

  const saveVaultItem = async (
    itemType: VaultItemType,
    payload: DecryptedPayload,
    existingId?: string
  ): Promise<string> => {
    if (!vaultKey) throw new Error("Vault is locked");
    const id = existingId || `sb_${ExpoCrypto.randomUUID()}`;
    const now = Date.now();
    const existing = items.find((i) => i.id === id);

    const { encryptedPayload, nonce } = await encryptJson(payload, vaultKey);
    await VaultRepository.upsertItem({
      id,
      itemType,
      encryptedPayload,
      nonce,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    });
    await refreshItems();
    return id;
  };

  const deleteVaultItem = async (id: string) => {
    await VaultRepository.deleteItem(id);
    await refreshItems();
  };

  const updateSettings = async (next: Partial<VaultSettingsData>) => {
    if (!vaultKey) return;
    const merged = { ...settings, ...next };
    setSettings(merged);
    const sRow = await VaultRepository.getSettings();
    if (sRow) {
      const enc = await encryptJson(merged, vaultKey);
      await VaultRepository.saveSettings({
        ...sRow,
        settingsPayload: JSON.stringify(enc),
      });
    }
  };

  const copyWithAutoClear = async (text: string, label = "Secret") => {
    await Clipboard.setStringAsync(text);
    const clearAfter = settings.clipboardClearSeconds || 30;
    setClipboardNotice(`${label} copied · Auto-clears in ${clearAfter}s`);

    if (clipboardTimer.current) clearTimeout(clipboardTimer.current);
    clipboardTimer.current = setTimeout(async () => {
      await Clipboard.setStringAsync("");
      setClipboardNotice(null);
    }, clearAfter * 1000);
  };

  return (
    <VaultContext.Provider
      value={{
        isUnlocked: Boolean(vaultKey),
        items,
        settings,
        vaultKey,
        unlockWithKey,
        lockVault,
        refreshItems,
        saveVaultItem,
        deleteVaultItem,
        updateSettings,
        copyWithAutoClear,
        clipboardNotice,
      }}
    >
      {children}
    </VaultContext.Provider>
  );
}

export function useVault() {
  const ctx = useContext(VaultContext);
  if (!ctx) throw new Error("useVault must be used within VaultProvider");
  return ctx;
}
