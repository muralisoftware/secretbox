import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
} from "react-native";
import { router } from "expo-router";
import { Lock, Fingerprint, AlertCircle } from "lucide-react-native";
import { COLORS } from "@/constants/theme";
import { showAlert } from "@/utils/alert";
import {
  unlockWithMasterPassword,
  unlockWithBiometrics,
} from "@/crypto/key-management";
import {
  isBiometricKeyEnrolled,
  isBiometricsAvailable,
} from "@/storage/secure-storage";
import { VaultRepository } from "@/database/repository";
import { useVault } from "@/components/VaultContext";

export default function UnlockScreen() {
  const { unlockWithKey } = useVault();
  const [password, setPassword] = useState("");
  const [failedCount, setFailedCount] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [bioReady, setBioReady] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([isBiometricsAvailable(), isBiometricKeyEnrolled()]).then(
      ([avail, enrolled]) => setBioReady(avail && enrolled)
    );
    VaultRepository.getUnlockLockoutState().then(({ failedCount: fc, cooldownUntil: cu }) => {
      setFailedCount(fc);
      setCooldownUntil(cu);
    });
  }, []);

  const handlePasswordUnlock = async () => {
    const now = Date.now();
    if (now < cooldownUntil) {
      const waitSec = Math.ceil((cooldownUntil - now) / 1000);
      showAlert("Cooldown Active", `Too many attempts. Please wait ${waitSec}s.`);
      return;
    }

    setLoading(true);
    try {
      const key = await unlockWithMasterPassword(password);
      setFailedCount(0);
      setCooldownUntil(0);
      await VaultRepository.saveUnlockLockoutState(0, 0);
      setPassword("");
      await unlockWithKey(key);
      router.replace("/(tabs)/dashboard");
    } catch (err: any) {
      const nextFails = failedCount + 1;
      setFailedCount(nextFails);
      // Progressive delay persisted across restarts
      const nextCooldown =
        nextFails >= 3
          ? Date.now() + Math.min(60_000, (nextFails - 2) * 10_000)
          : 0;
      setCooldownUntil(nextCooldown);
      await VaultRepository.saveUnlockLockoutState(nextFails, nextCooldown);
      showAlert("Unlock Failed", err.message || "Incorrect master password.");
    } finally {
      setLoading(false);
    }
  };

  const handleBiometricUnlock = async () => {
    try {
      const key = await unlockWithBiometrics();
      setFailedCount(0);
      setCooldownUntil(0);
      await VaultRepository.saveUnlockLockoutState(0, 0);
      await unlockWithKey(key);
      router.replace("/(tabs)/dashboard");
    } catch (err: any) {
      showAlert("Biometric Notice", err.message || "Use master password.");
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.logoWrap}>
        <Image
          source={require("../../../assets/icon.png")}
          style={styles.logoImage}
          resizeMode="contain"
        />
        <Text style={styles.title}>Unlock Vault</Text>
        <Text style={styles.sub}>Your security starts here · Protected local access</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Master Password</Text>
        <View style={styles.inputRow}>
          <Lock size={16} color={COLORS.textSecondary} />
          <TextInput
            style={styles.input}
            secureTextEntry
            placeholder="Enter master password"
            placeholderTextColor={COLORS.textMuted}
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={handlePasswordUnlock}
          />
        </View>

        {failedCount > 0 && (
          <View style={styles.failRow}>
            <AlertCircle size={14} color={COLORS.danger} />
            <Text style={styles.failText}>
              {failedCount} failed attempt(s). Vault data remains encrypted &amp; intact.
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.btn, loading && { opacity: 0.7 }]}
          onPress={handlePasswordUnlock}
          disabled={loading}
        >
          {loading && <ActivityIndicator size="small" color={COLORS.bgPrimary} />}
          <Text style={styles.btnText}>
            {loading ? "Decrypting..." : "Unlock SecretBox"}
          </Text>
        </TouchableOpacity>

        {bioReady && (
          <TouchableOpacity style={styles.bioBtn} onPress={handleBiometricUnlock}>
            <Fingerprint size={20} color={COLORS.accentGreen} />
            <Text style={styles.bioBtnText}>Unlock with Fingerprint / Biometrics</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgPrimary, padding: 24, justifyContent: "center" },
  logoWrap: { alignItems: "center", marginBottom: 32 },
  logoImage: {
    width: 76,
    height: 76,
    borderRadius: 18,
    marginBottom: 14,
  },
  title: { fontSize: 28, fontWeight: "800", color: COLORS.textPrimary },
  sub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  card: {
    backgroundColor: COLORS.bgSecondary,
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  label: { fontSize: 11, fontWeight: "700", color: COLORS.textSecondary, textTransform: "uppercase", marginBottom: 8 },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.bgPrimary,
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  input: { flex: 1, paddingVertical: 14, paddingLeft: 10, color: COLORS.textPrimary, fontSize: 15 },
  failRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 },
  failText: { fontSize: 11, color: COLORS.danger },
  btn: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.accentGreen,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 18,
  },
  btnText: { color: COLORS.bgPrimary, fontSize: 15, fontWeight: "800" },
  bioBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  bioBtnText: { color: COLORS.accentGreen, fontSize: 13, fontWeight: "700" },
});
