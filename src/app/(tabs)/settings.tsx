import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  ActivityIndicator,
  Platform,
  StyleSheet,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import { router } from "expo-router";
import {
  Lock,
  Download,
  Upload,
  KeyRound,
  Fingerprint,
  ShieldCheck,
  FileText,
  ChevronRight,
} from "lucide-react-native";
import { COLORS } from "@/constants/theme";
import { LEGAL_META } from "@/constants/legal";
import { ScreenHeader } from "@/components/ScreenHeader";
import { showAlert } from "@/utils/alert";
import { useVault } from "@/components/VaultContext";
import { bytesToBase64 } from "@/crypto/key-derivation";
import { changeMasterPassword } from "@/crypto/key-management";
import {
  authenticateWithBiometrics,
  clearVaultKeyFromKeystore,
  isBiometricsAvailable,
  storeVaultKeyInKeystore,
} from "@/storage/secure-storage";
import {
  exportEncryptedBackup,
  verifyAndDecryptBackup,
} from "@/features/backup/backup-service";
import { VaultRepository } from "@/database/repository";

export default function SettingsScreen() {
  const { items, settings, vaultKey, updateSettings, unlockWithKey, saveVaultItem, lockVault } =
    useVault();

  const [currPw, setCurrPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [backupPw, setBackupPw] = useState("");
  const [loadingPw, setLoadingPw] = useState(false);
  const [loadingBackup, setLoadingBackup] = useState(false);
  const [bioAvailable, setBioAvailable] = useState(false);
  const [loadingBio, setLoadingBio] = useState(false);

  useEffect(() => {
    isBiometricsAvailable().then(setBioAvailable);
  }, []);

  const handleToggleBiometrics = async (enabled: boolean) => {
    if (!bioAvailable || loadingBio) return;
    setLoadingBio(true);
    try {
      if (enabled) {
        if (!vaultKey) {
          showAlert("Vault Locked", "Unlock the vault before enabling biometrics.");
          return;
        }
        const ok = await authenticateWithBiometrics();
        if (!ok) {
          showAlert("Biometric Notice", "Biometric verification was cancelled or failed.");
          return;
        }
        await storeVaultKeyInKeystore(bytesToBase64(vaultKey));
        await updateSettings({ biometricsEnabled: true });
        await VaultRepository.logSecurityEvent("BIOMETRICS_ENABLED");
      } else {
        await clearVaultKeyFromKeystore();
        await updateSettings({ biometricsEnabled: false });
        await VaultRepository.logSecurityEvent("BIOMETRICS_DISABLED");
      }
    } catch (err: any) {
      showAlert("Biometric Error", err.message || "Could not update biometric setting.");
    } finally {
      setLoadingBio(false);
    }
  };

  const handlePasswordChange = async () => {
    if (!currPw) {
      showAlert("Required", "Enter your current master password.");
      return;
    }
    if (newPw.length < 8) {
      showAlert("Weak Password", "New master password must be at least 8 characters.");
      return;
    }
    setLoadingPw(true);
    try {
      const nextKey = await changeMasterPassword(currPw, newPw);
      await unlockWithKey(nextKey);
      setCurrPw("");
      setNewPw("");
      showAlert("Updated", "Master password changed and all vault records re-encrypted.");
    } catch (err: any) {
      showAlert("Error", err.message || "Could not change master password.");
    } finally {
      setLoadingPw(false);
    }
  };

  const handleExport = async () => {
    if (backupPw.length < 6) {
      showAlert("Backup Password Required", "Enter a backup password (min 6 chars).");
      return;
    }
    setLoadingBackup(true);
    try {
      await exportEncryptedBackup(items, backupPw);
      await VaultRepository.logSecurityEvent("BACKUP_EXPORTED");
      showAlert("Export Ready", "Encrypted .sbvault backup created.");
    } catch (err: any) {
      showAlert("Export Error", err.message);
    } finally {
      setLoadingBackup(false);
    }
  };

  const handleImport = async () => {
    if (backupPw.length < 6) {
      showAlert("Backup Password Required", "Enter the backup password to verify & decrypt.");
      return;
    }
    setLoadingBackup(true);
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: "*/*" });
      if (res.canceled || !res.assets?.[0]) return;
      const uri = res.assets[0].uri;
      let rawJson: string;
      if (Platform.OS === "web") {
        const resp = await fetch(uri);
        rawJson = await resp.text();
      } else {
        rawJson = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.UTF8,
        });
      }
      const restored = await verifyAndDecryptBackup(rawJson, backupPw);
      for (const item of restored) {
        await saveVaultItem(item.itemType, item.payload, item.id);
      }
      await VaultRepository.logSecurityEvent("BACKUP_RESTORED");
      showAlert("Restore Complete", `${restored.length} encrypted record(s) restored.`);
    } catch (err: any) {
      showAlert("Restore Failed", err.message || "Invalid backup or wrong password.");
    } finally {
      setLoadingBackup(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Privacy & Settings"
        subtitle="Offline Encryption, Backup & Vault Controls"
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {/* Privacy Toggles */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Privacy Controls</Text>
        <View style={styles.switchRow}>
          <Text style={styles.switchLbl}>Hide sensitive values by default</Text>
          <Switch
            value={settings.hideSensitiveByDefault}
            onValueChange={(v) => updateSettings({ hideSensitiveByDefault: v })}
            trackColor={{ false: COLORS.border, true: COLORS.accentGreen }}
          />
        </View>
        <View style={styles.switchRow}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
            <Fingerprint size={18} color={bioAvailable ? COLORS.accentGreen : COLORS.textMuted} />
            <View>
              <Text style={styles.switchLbl}>Biometric / Fingerprint Unlock</Text>
              <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>
                {bioAvailable
                  ? "Protected via device Keystore"
                  : "Unavailable on this device"}
              </Text>
            </View>
          </View>
          <Switch
            value={bioAvailable && settings.biometricsEnabled}
            onValueChange={handleToggleBiometrics}
            disabled={!bioAvailable || loadingBio}
            trackColor={{ false: COLORS.border, true: COLORS.accentGreen }}
          />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.switchLbl}>Auto-lock timeout (120s)</Text>
          <Text style={{ color: COLORS.accentGreen, fontWeight: "700", fontSize: 12 }}>
            {settings.autoLockSeconds}s
          </Text>
        </View>
      </View>

      {/* Change Master Password */}
      <View style={styles.card}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <KeyRound size={16} color={COLORS.accentGreen} />
          <Text style={styles.cardTitle}>Change Master Password</Text>
        </View>
        <TextInput
          style={styles.input}
          secureTextEntry
          placeholder="Current master password"
          placeholderTextColor={COLORS.textMuted}
          value={currPw}
          onChangeText={setCurrPw}
          editable={!loadingPw}
        />
        <TextInput
          style={styles.input}
          secureTextEntry
          placeholder="New master password (min 8 chars)"
          placeholderTextColor={COLORS.textMuted}
          value={newPw}
          onChangeText={setNewPw}
          editable={!loadingPw}
        />
        <TouchableOpacity
          style={[styles.btn, loadingPw && { opacity: 0.7 }]}
          onPress={handlePasswordChange}
          disabled={loadingPw}
        >
          {loadingPw && <ActivityIndicator size="small" color={COLORS.bgPrimary} />}
          <Text style={styles.btnText}>
            {loadingPw ? "Re-Encrypting Vault..." : "Re-Encrypt & Update Password"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Portable Encrypted Backup & Restore */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Portable Encrypted Backup (.sbvault)</Text>
        <TextInput
          style={styles.input}
          secureTextEntry
          placeholder="Backup encryption password"
          placeholderTextColor={COLORS.textMuted}
          value={backupPw}
          onChangeText={setBackupPw}
        />
        <View style={{ flexDirection: "row", gap: 10 }}>
          <TouchableOpacity
            style={[styles.btn, { flex: 1 }, loadingBackup && { opacity: 0.7 }]}
            onPress={handleExport}
            disabled={loadingBackup}
          >
            {loadingBackup ? (
              <ActivityIndicator size="small" color={COLORS.bgPrimary} />
            ) : (
              <Download size={15} color={COLORS.bgPrimary} />
            )}
            <Text style={styles.btnText}>{loadingBackup ? "Working..." : "Export"}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btnOutline, { flex: 1 }, loadingBackup && { opacity: 0.7 }]}
            onPress={handleImport}
            disabled={loadingBackup}
          >
            <Upload size={15} color={COLORS.accentGreen} />
            <Text style={styles.btnOutlineText}>Restore</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Legal & Play Store Compliance */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Legal &amp; About</Text>
        <TouchableOpacity
          style={styles.legalRow}
          onPress={() => router.push("/legal/privacy-policy")}
        >
          <View style={styles.legalLeft}>
            <ShieldCheck size={17} color={COLORS.accentGreen} />
            <Text style={styles.switchLbl}>Privacy Policy</Text>
          </View>
          <ChevronRight size={17} color={COLORS.textMuted} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.legalRow}
          onPress={() => router.push("/legal/terms")}
        >
          <View style={styles.legalLeft}>
            <FileText size={17} color={COLORS.accentGreen} />
            <Text style={styles.switchLbl}>Terms &amp; Conditions</Text>
          </View>
          <ChevronRight size={17} color={COLORS.textMuted} />
        </TouchableOpacity>
        <Text style={styles.versionText}>
          {LEGAL_META.appName} v{LEGAL_META.version} · {LEGAL_META.packageId} · 100% Offline
        </Text>
      </View>

      <TouchableOpacity style={styles.lockNowBtn} onPress={lockVault}>
        <Lock size={16} color={COLORS.danger} />
        <Text style={styles.lockNowText}>Lock Vault Immediately</Text>
      </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgPrimary },
  content: { padding: 20, paddingTop: 16, paddingBottom: 40 },
  card: {
    backgroundColor: COLORS.bgSecondary,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  cardTitle: { color: COLORS.textPrimary, fontSize: 14, fontWeight: "700", marginBottom: 10 },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },
  switchLbl: { color: COLORS.textSecondary, fontSize: 13 },
  input: {
    backgroundColor: COLORS.bgPrimary,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.accentGreen,
    borderRadius: 12,
    paddingVertical: 12,
  },
  btnText: { color: COLORS.bgPrimary, fontSize: 13, fontWeight: "800" },
  btnOutline: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.accentGreen,
  },
  btnOutlineText: { color: COLORS.accentGreen, fontSize: 13, fontWeight: "800" },
  lockNowBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.dangerDim,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  lockNowText: { color: COLORS.danger, fontSize: 14, fontWeight: "800" },
  legalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  legalLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  versionText: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 10,
    textAlign: "center",
  },
});
