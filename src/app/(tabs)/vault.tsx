import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { router } from "expo-router";
import { Plus, Copy, FileText } from "lucide-react-native";
import { COLORS } from "@/constants/theme";
import { useVault } from "@/components/VaultContext";
import { VaultItemType } from "@/types/vault";

const FILTERS: Array<{ key: "all" | VaultItemType; label: string }> = [
  { key: "all", label: "All" },
  { key: "password", label: "Passwords" },
  { key: "document", label: "Documents" },
  { key: "note", label: "Notes" },
  { key: "card", label: "Cards" },
  { key: "emergency", label: "Emergency" },
];

export default function VaultScreen() {
  const { items, copyWithAutoClear, clipboardNotice } = useVault();
  const [activeFilter, setActiveFilter] = useState<"all" | VaultItemType>("all");

  const filtered =
    activeFilter === "all"
      ? items
      : items.filter((i) => i.itemType === activeFilter);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Encrypted Vault</Text>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <TouchableOpacity
            style={styles.docBtn}
            onPress={() => router.push("/documents/add")}
          >
            <FileText size={16} color={COLORS.accentGreen} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => router.push("/vault/add")}
          >
            <Plus size={18} color={COLORS.bgPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      {clipboardNotice && (
        <View style={styles.clipBanner}>
          <Text style={styles.clipText}>{clipboardNotice}</Text>
        </View>
      )}

      {/* Filter Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterBar}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[styles.pill, activeFilter === f.key && styles.pillActive]}
            onPress={() => setActiveFilter(f.key)}
          >
            <Text style={[styles.pillText, activeFilter === f.key && styles.pillTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {filtered.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No encrypted records in this category.</Text>
        </View>
      ) : (
        filtered.map((item) => {
          const payload = item.payload as any;
          return (
            <TouchableOpacity
              key={item.id}
              style={styles.card}
              onPress={() => router.push(`/vault/details/${item.id}`)}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.typeTag}>{item.itemType.toUpperCase()}</Text>
                <Text style={styles.cardTitle}>{payload.title}</Text>
                {payload.username && (
                  <Text style={styles.cardSub}>{payload.username}</Text>
                )}
                {payload.docCategory && (
                  <Text style={styles.cardSub}>
                    {payload.docCategory} {payload.fileName ? `· ${payload.fileName}` : ""}
                  </Text>
                )}
                {payload.contactName && (
                  <Text style={styles.cardSub}>
                    {payload.contactName} · {payload.phoneNumber}
                  </Text>
                )}
              </View>

              {item.itemType === "password" && (
                <TouchableOpacity
                  style={styles.copyBtn}
                  onPress={() => copyWithAutoClear(payload.password, "Password")}
                >
                  <Copy size={16} color={COLORS.accentGreen} />
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgPrimary },
  content: { padding: 20, paddingTop: 54, paddingBottom: 40 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  title: { fontSize: 26, fontWeight: "800", color: COLORS.textPrimary },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.accentGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  docBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.bgSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  clipBanner: {
    backgroundColor: COLORS.accentGreenDim,
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.accentGreen,
  },
  clipText: { color: COLORS.accentGreen, fontSize: 12, fontWeight: "700", textAlign: "center" },
  filterBar: { marginBottom: 16 },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: COLORS.bgSecondary,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillActive: { backgroundColor: COLORS.accentGreen, borderColor: COLORS.accentGreen },
  pillText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: "700" },
  pillTextActive: { color: COLORS.bgPrimary },
  emptyCard: { backgroundColor: COLORS.bgSecondary, borderRadius: 16, padding: 24, alignItems: "center" },
  emptyText: { color: COLORS.textSecondary, fontSize: 13 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.bgSecondary,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  typeTag: { color: COLORS.accentGreen, fontSize: 10, fontWeight: "800", marginBottom: 3 },
  cardTitle: { color: COLORS.textPrimary, fontSize: 16, fontWeight: "700" },
  cardSub: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  copyBtn: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: COLORS.accentGreenDim,
  },
});
