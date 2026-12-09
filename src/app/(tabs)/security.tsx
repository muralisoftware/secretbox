import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
} from "react-native";
import { RefreshCw, Copy, ShieldAlert, CheckCircle2 } from "lucide-react-native";
import { COLORS } from "@/constants/theme";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useVault } from "@/components/VaultContext";
import {
  generateRandomPassword,
  generateRandomPin,
  evaluatePasswordStrength,
  analyzeVaultSecurityHealth,
} from "@/features/security/password-tools";
import { VaultRepository } from "@/database/repository";
import { SecurityEvent } from "@/types/vault";

export default function SecurityToolsScreen() {
  const { items, copyWithAutoClear, clipboardNotice } = useVault();
  const [genLength, setGenLength] = useState(16);
  const [generatedPw, setGeneratedPw] = useState(() =>
    generateRandomPassword({
      length: 16,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
    })
  );
  const [generatedPin, setGeneratedPin] = useState(() => generateRandomPin(6));
  const [checkInput, setCheckInput] = useState("");
  const [events, setEvents] = useState<SecurityEvent[]>([]);

  useEffect(() => {
    VaultRepository.listSecurityEvents().then(setEvents);
  }, [items]);

  const regenerate = (len = genLength) => {
    setGeneratedPw(
      generateRandomPassword({
        length: len,
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: true,
      })
    );
  };

  const strength = evaluatePasswordStrength(checkInput);
  const health = analyzeVaultSecurityHealth(items);

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Security Center"
        subtitle="100% Local Audit · Password & PIN Generators"
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {clipboardNotice && (
        <View style={styles.clipBanner}>
          <Text style={styles.clipText}>{clipboardNotice}</Text>
        </View>
      )}

      {/* Password Generator */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Random Password Generator ({genLength} chars)</Text>
        <View style={styles.outputBox}>
          <Text style={styles.outputText} selectable>{generatedPw}</Text>
        </View>
        <View style={styles.row}>
          {[12, 16, 20].map((len) => (
            <TouchableOpacity
              key={len}
              style={[styles.lenBtn, genLength === len && styles.lenBtnActive]}
              onPress={() => {
                setGenLength(len);
                regenerate(len);
              }}
            >
              <Text style={[styles.lenText, genLength === len && styles.lenTextActive]}>
                {len}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.actionBtn} onPress={() => regenerate()}>
            <RefreshCw size={15} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.copyBtn}
            onPress={() => copyWithAutoClear(generatedPw, "Generated Password")}
          >
            <Copy size={15} color={COLORS.bgPrimary} />
            <Text style={styles.copyText}>Copy</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* PIN Generator */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Random 6-Digit PIN Generator</Text>
        <View style={styles.pinRow}>
          <Text style={styles.pinText} selectable>
            {generatedPin}
          </Text>
          <View style={styles.pinActions}>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => setGeneratedPin(generateRandomPin(6))}
            >
              <RefreshCw size={15} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.pinCopyBtn}
              onPress={() => copyWithAutoClear(generatedPin, "PIN")}
            >
              <Copy size={15} color={COLORS.bgPrimary} />
              <Text style={styles.copyText}>Copy</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Strength Checker */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Offline Password Strength Checker</Text>
        <TextInput
          style={styles.input}
          placeholder="Type any password to test..."
          placeholderTextColor={COLORS.textMuted}
          value={checkInput}
          onChangeText={setCheckInput}
        />
        {checkInput.length > 0 && (
          <Text style={{ color: strength.color, fontSize: 12, fontWeight: "700", marginTop: 8 }}>
            Strength: {strength.label}
          </Text>
        )}
      </View>

      {/* Local Health Report */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Vault Security Health ({health.healthScore}%)</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 }}>
          {health.weakCount === 0 && health.reusedCount === 0 ? (
            <CheckCircle2 size={16} color={COLORS.accentGreen} />
          ) : (
            <ShieldAlert size={16} color={COLORS.warning} />
          )}
          <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>
            {health.totalPasswords} passwords audited · {health.weakCount} weak · {health.reusedCount} reused
          </Text>
        </View>
      </View>

      {/* Security Events */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Recent Security Events</Text>
        {events.slice(0, 6).map((ev) => (
          <View key={ev.id} style={styles.eventRow}>
            <Text style={styles.eventType}>{ev.eventType}</Text>
            <Text style={styles.eventTime}>
              {new Date(ev.createdAt).toLocaleTimeString()}
            </Text>
          </View>
        ))}
      </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgPrimary },
  content: { padding: 20, paddingTop: 16, paddingBottom: 40 },
  clipBanner: {
    backgroundColor: COLORS.accentGreenDim,
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.accentGreen,
  },
  clipText: { color: COLORS.accentGreen, fontSize: 12, fontWeight: "700", textAlign: "center" },
  card: {
    backgroundColor: COLORS.bgSecondary,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  cardTitle: { color: COLORS.textPrimary, fontSize: 14, fontWeight: "700", marginBottom: 10 },
  outputBox: {
    backgroundColor: COLORS.bgPrimary,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  outputText: { color: COLORS.accentGreen, fontSize: 15, fontWeight: "700", fontFamily: "monospace" },
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  lenBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.bgPrimary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  lenBtnActive: { borderColor: COLORS.accentGreen },
  lenText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: "700" },
  lenTextActive: { color: COLORS.accentGreen },
  actionBtn: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: COLORS.bgPrimary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  copyBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: COLORS.accentGreen,
  },
  copyText: { color: COLORS.bgPrimary, fontSize: 12, fontWeight: "800" },
  pinRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 12,
  },
  pinText: {
    color: COLORS.accentGreen,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: 4,
    flexShrink: 1,
  },
  pinActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 0,
  },
  pinCopyBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: COLORS.accentGreen,
  },
  input: {
    backgroundColor: COLORS.bgPrimary,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  eventRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  eventType: { color: COLORS.textPrimary, fontSize: 11, fontWeight: "600" },
  eventTime: { color: COLORS.textMuted, fontSize: 11 },
});
