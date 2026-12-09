import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  ActivityIndicator,
  Image,
} from "react-native";
import { router } from "expo-router";
import { Shield, Lock, Fingerprint, AlertTriangle, CheckCircle2 } from "lucide-react-native";
import { COLORS } from "@/constants/theme";
import { showAlert } from "@/utils/alert";
import { initializeVault } from "@/crypto/key-management";
import { evaluatePasswordStrength } from "@/features/security/password-tools";
import { isBiometricsAvailable } from "@/storage/secure-storage";
import { useVault } from "@/components/VaultContext";

export default function MasterPasswordSetupScreen() {
  const { unlockWithKey } = useVault();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [bioAvailable, setBioAvailable] = useState(false);
  const [enableBio, setEnableBio] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    isBiometricsAvailable().then((avail) => {
      setBioAvailable(avail);
      setEnableBio(avail);
    });
  }, []);

  const strength = evaluatePasswordStrength(password);

  const handleCreateVault = async () => {
    if (password.length < 8) {
      showAlert("Weak Password", "Master password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      showAlert("Mismatch", "Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const key = await initializeVault(password, enableBio);
      await unlockWithKey(key);
      router.replace("/(tabs)/dashboard");
    } catch (err: any) {
      showAlert("Setup Error", err.message || "Could not initialize vault.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Image
        source={require("../../../assets/icon.png")}
        style={styles.logoImage}
        resizeMode="contain"
      />
      <View style={styles.badge}>
        <Shield size={14} color={COLORS.accentGreen} />
        <Text style={styles.badgeText}>100% Offline · Zero Cloud</Text>
      </View>

      <Text style={styles.title}>Create Your SecretBox</Text>
      <Text style={styles.subtitle}>
        Your privacy. Your device. Your control. All records are encrypted locally with AES-256-GCM.
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>Master Password</Text>
        <View style={styles.inputRow}>
          <Lock size={16} color={COLORS.textSecondary} />
          <TextInput
            style={styles.input}
            secureTextEntry
            placeholder="Minimum 8 characters"
            placeholderTextColor={COLORS.textMuted}
            value={password}
            onChangeText={setPassword}
            editable={!loading}
          />
        </View>

        {/* Strength Indicator */}
        {password.length > 0 && (
          <View style={styles.strengthRow}>
            <View style={styles.strengthBarBg}>
              <View
                style={[
                  styles.strengthBarFill,
                  {
                    width: `${(strength.score / 4) * 100}%`,
                    backgroundColor: strength.color,
                  },
                ]}
              />
            </View>
            <Text style={[styles.strengthLabel, { color: strength.color }]}>
              {strength.label}
            </Text>
          </View>
        )}

        <Text style={[styles.label, { marginTop: 16 }]}>Confirm Master Password</Text>
        <View style={styles.inputRow}>
          <CheckCircle2 size={16} color={COLORS.textSecondary} />
          <TextInput
            style={styles.input}
            secureTextEntry
            placeholder="Re-enter master password"
            placeholderTextColor={COLORS.textMuted}
            value={confirm}
            onChangeText={setConfirm}
            editable={!loading}
          />
        </View>

        {bioAvailable && (
          <View style={styles.bioRow}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Fingerprint size={20} color={COLORS.accentGreen} />
              <View>
                <Text style={styles.bioTitle}>Enable Fingerprint Unlock</Text>
                <Text style={styles.bioSub}>Protected via Android Keystore</Text>
              </View>
            </View>
            <Switch
              value={enableBio}
              onValueChange={setEnableBio}
              disabled={loading}
              trackColor={{ false: COLORS.border, true: COLORS.accentGreen }}
            />
          </View>
        )}
      </View>

      <View style={styles.warningBox}>
        <AlertTriangle size={18} color={COLORS.warning} />
        <Text style={styles.warningText}>
          No backdoor or online password reset exists. If you forget your master password, your encrypted vault cannot be recovered.
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.btn, loading && { opacity: 0.7 }]}
        onPress={handleCreateVault}
        disabled={loading}
      >
        {loading && <ActivityIndicator size="small" color={COLORS.bgPrimary} />}
        <Text style={styles.btnText}>
          {loading ? "Deriving 256-Bit Key..." : "Initialize Encrypted Vault"}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgPrimary },
  content: { padding: 24, paddingTop: 64, paddingBottom: 40 },
  logoImage: {
    width: 64,
    height: 64,
    borderRadius: 16,
    marginBottom: 16,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    backgroundColor: COLORS.accentGreenDim,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 14,
  },
  badgeText: { color: COLORS.accentGreen, fontSize: 11, fontWeight: "700" },
  title: { fontSize: 30, fontWeight: "800", color: COLORS.textPrimary },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 6, lineHeight: 20, marginBottom: 24 },
  card: {
    backgroundColor: COLORS.bgSecondary,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  label: { fontSize: 12, fontWeight: "700", color: COLORS.textSecondary, marginBottom: 8, textTransform: "uppercase" },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.bgPrimary,
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  input: { flex: 1, paddingVertical: 13, paddingLeft: 10, color: COLORS.textPrimary, fontSize: 14 },
  strengthRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
  strengthBarBg: { flex: 1, height: 6, borderRadius: 3, backgroundColor: COLORS.bgPrimary, overflow: "hidden" },
  strengthBarFill: { height: "100%", borderRadius: 3 },
  strengthLabel: { fontSize: 11, fontWeight: "700" },
  bioRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  bioTitle: { color: COLORS.textPrimary, fontSize: 14, fontWeight: "600" },
  bioSub: { color: COLORS.textMuted, fontSize: 11 },
  warningBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: COLORS.warningDim,
    borderRadius: 16,
    padding: 14,
    marginTop: 20,
    borderWidth: 1,
    borderColor: "rgba(245, 185, 66, 0.3)",
  },
  warningText: { flex: 1, fontSize: 12, color: COLORS.warning, lineHeight: 18 },
  btn: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.accentGreen,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 24,
  },
  btnText: { color: COLORS.bgPrimary, fontSize: 15, fontWeight: "800" },
});
