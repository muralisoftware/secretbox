import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { ArrowLeft, Eye, EyeOff, Copy, Trash2, Lock } from "lucide-react-native";
import { COLORS } from "@/constants/theme";
import { showAlert } from "@/utils/alert";
import { useVault } from "@/components/VaultContext";

export default function VaultDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, settings, copyWithAutoClear, clipboardNotice, deleteVaultItem } =
    useVault();

  const item = items.find((i) => i.id === id);
  const [revealed, setRevealed] = useState(!settings.hideSensitiveByDefault);
  const [pinInput, setPinInput] = useState("");
  const [noteUnlocked, setNoteUnlocked] = useState(false);

  if (!item) {
    return (
      <View style={styles.container}>
        <Text style={{ color: COLORS.textSecondary, padding: 30 }}>Record not found.</Text>
      </View>
    );
  }

  const p = item.payload as any;
  const needsNotePin = item.itemType === "note" && p.pinProtected && !noteUnlocked;

  const handleDelete = () => {
    showAlert("Delete Record", "Permanently remove this encrypted record?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteVaultItem(item.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topRow}>
        <TouchableOpacity style={styles.backRow} onPress={() => router.back()}>
          <ArrowLeft size={18} color={COLORS.accentGreen} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleDelete}>
          <Trash2 size={18} color={COLORS.danger} />
        </TouchableOpacity>
      </View>

      {clipboardNotice && (
        <View style={styles.clipBanner}>
          <Text style={styles.clipText}>{clipboardNotice}</Text>
        </View>
      )}

      <Text style={styles.typeTag}>{item.itemType.toUpperCase()}</Text>
      <Text style={styles.title}>{p.title}</Text>

      {needsNotePin ? (
        <View style={styles.card}>
          <Lock size={24} color={COLORS.warning} style={{ marginBottom: 10 }} />
          <Text style={{ color: COLORS.textPrimary, fontSize: 15, fontWeight: "700", marginBottom: 10 }}>
            PIN-Protected Private Note
          </Text>
          <TextInput
            style={styles.input}
            secureTextEntry
            keyboardType="number-pad"
            placeholder="Enter Note PIN"
            placeholderTextColor={COLORS.textMuted}
            value={pinInput}
            onChangeText={setPinInput}
          />
          <TouchableOpacity
            style={styles.btn}
            onPress={() => {
              if (pinInput === p.notePin) setNoteUnlocked(true);
              else showAlert("Invalid PIN", "Incorrect note PIN.");
            }}
          >
            <Text style={styles.btnText}>Unlock Note</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.revealBtn}
            onPress={() => setRevealed(!revealed)}
          >
            {revealed ? <EyeOff size={15} color={COLORS.accentGreen} /> : <Eye size={15} color={COLORS.accentGreen} />}
            <Text style={{ color: COLORS.accentGreen, fontSize: 12, fontWeight: "700" }}>
              {revealed ? "Hide Sensitive Values" : "Reveal Sensitive Values"}
            </Text>
          </TouchableOpacity>

          {Object.entries(p).map(([key, val]) => {
            if (!val || key === "title" || key === "pinProtected" || key === "notePin" || key === "passwordHistory") {
              return null;
            }
            const strVal = String(val);
            const isSensitive = ["password", "cardNumber", "secretAnswer", "recoveryCodes", "body"].includes(key);
            const displayVal = isSensitive && !revealed ? "••••••••••••" : strVal;

            return (
              <View key={key} style={styles.fieldRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldKey}>{key}</Text>
                  <Text style={styles.fieldVal} selectable>{displayVal}</Text>
                </View>
                <TouchableOpacity
                  style={styles.copyIcon}
                  onPress={() => copyWithAutoClear(strVal, key)}
                >
                  <Copy size={15} color={COLORS.accentGreen} />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgPrimary },
  content: { padding: 20, paddingTop: 54, paddingBottom: 40 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  backRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  backText: { color: COLORS.accentGreen, fontSize: 13, fontWeight: "700" },
  clipBanner: {
    backgroundColor: COLORS.accentGreenDim,
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.accentGreen,
  },
  clipText: { color: COLORS.accentGreen, fontSize: 12, fontWeight: "700", textAlign: "center" },
  typeTag: { color: COLORS.accentGreen, fontSize: 11, fontWeight: "800" },
  title: { fontSize: 28, fontWeight: "800", color: COLORS.textPrimary, marginBottom: 18 },
  card: {
    backgroundColor: COLORS.bgSecondary,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  revealBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingBottom: 14,
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  fieldKey: { color: COLORS.textMuted, fontSize: 10, fontWeight: "700", textTransform: "uppercase" },
  fieldVal: { color: COLORS.textPrimary, fontSize: 14, fontWeight: "600", marginTop: 3 },
  copyIcon: { padding: 8, borderRadius: 10, backgroundColor: COLORS.accentGreenDim },
  input: {
    backgroundColor: COLORS.bgPrimary,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  btn: { backgroundColor: COLORS.accentGreen, borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  btnText: { color: COLORS.bgPrimary, fontSize: 13, fontWeight: "800" },
});
