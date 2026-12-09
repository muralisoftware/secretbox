import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
} from "react-native";
import { router } from "expo-router";
import {
  ShieldCheck,
  KeyRound,
  FileText,
  StickyNote,
  CreditCard,
  PhoneCall,
  Plus,
  Search,
  Lock,
} from "lucide-react-native";
import { COLORS } from "@/constants/theme";
import { useVault } from "@/components/VaultContext";
import { analyzeVaultSecurityHealth } from "@/features/security/password-tools";

export default function DashboardScreen() {
  const { items, lockVault } = useVault();
  const [search, setSearch] = useState("");

  const passwordsCount = items.filter((i) => i.itemType === "password").length;
  const docsCount = items.filter((i) => i.itemType === "document").length;
  const notesCount = items.filter((i) => i.itemType === "note").length;
  const cardsCount = items.filter((i) => i.itemType === "card").length;
  const emergencyCount = items.filter((i) => i.itemType === "emergency").length;

  const health = analyzeVaultSecurityHealth(items);

  const filtered = search.trim()
    ? items.filter((i) =>
        (i.payload as any).title
          ?.toLowerCase()
          .includes(search.trim().toLowerCase())
      )
    : items.slice(0, 5);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Top Bar */}
      <View style={styles.topRow}>
        <View>
          <Text style={styles.brand}>SecretBox</Text>
          <Text style={styles.status}>● Protected · AES-256-GCM Offline</Text>
        </View>
        <TouchableOpacity style={styles.lockBtn} onPress={lockVault}>
          <Lock size={15} color={COLORS.textPrimary} />
          <Text style={styles.lockText}>Lock</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchBox}>
        <Search size={16} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search decrypted vault..."
          placeholderTextColor={COLORS.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Security Health Banner */}
      <TouchableOpacity
        style={styles.healthCard}
        onPress={() => router.push("/(tabs)/security")}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={styles.healthIcon}>
            <ShieldCheck size={24} color={COLORS.accentGreen} />
          </View>
          <View>
            <Text style={styles.healthTitle}>Security Health: {health.healthScore}%</Text>
            <Text style={styles.healthSub}>
              {health.weakCount} weak · {health.reusedCount} reused passwords
            </Text>
          </View>
        </View>
        <Text style={styles.healthAction}>Audit →</Text>
      </TouchableOpacity>

      {/* Counts Grid */}
      <View style={styles.statsGrid}>
        <View style={styles.statBox}>
          <KeyRound size={18} color={COLORS.accentGreen} />
          <Text style={styles.statNum}>{passwordsCount}</Text>
          <Text style={styles.statLbl}>Passwords</Text>
        </View>
        <View style={styles.statBox}>
          <FileText size={18} color={COLORS.accentGreen} />
          <Text style={styles.statNum}>{docsCount}</Text>
          <Text style={styles.statLbl}>Documents</Text>
        </View>
        <View style={styles.statBox}>
          <StickyNote size={18} color={COLORS.accentGreen} />
          <Text style={styles.statNum}>{notesCount}</Text>
          <Text style={styles.statLbl}>Notes</Text>
        </View>
        <View style={styles.statBox}>
          <CreditCard size={18} color={COLORS.warning} />
          <Text style={styles.statNum}>{cardsCount}</Text>
          <Text style={styles.statLbl}>Cards</Text>
        </View>
        <View style={styles.statBox}>
          <PhoneCall size={18} color={COLORS.danger} />
          <Text style={styles.statNum}>{emergencyCount}</Text>
          <Text style={styles.statLbl}>Emergency</Text>
        </View>
      </View>

      {/* Quick Add Actions */}
      <View style={styles.quickRow}>
        <TouchableOpacity
          style={styles.quickPrimary}
          onPress={() => router.push("/vault/add")}
        >
          <Plus size={16} color={COLORS.bgPrimary} />
          <Text style={styles.quickPrimaryText}>Add Record</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickSecondary}
          onPress={() => router.push("/documents/add")}
        >
          <FileText size={16} color={COLORS.accentGreen} />
          <Text style={styles.quickSecondaryText}>Encrypt Document</Text>
        </TouchableOpacity>
      </View>

      {/* Recent / Search Results */}
      <Text style={styles.sectionTitle}>
        {search.trim() ? "Search Results" : "Recently Updated Records"}
      </Text>
      {filtered.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            No records yet. Tap "Add Record" or "Encrypt Document" to store your first item securely offline.
          </Text>
        </View>
      ) : (
        filtered.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.itemRow}
            onPress={() => router.push(`/vault/details/${item.id}`)}
          >
            <View>
              <Text style={styles.itemTitle}>{(item.payload as any).title}</Text>
              <Text style={styles.itemType}>{item.itemType.toUpperCase()}</Text>
            </View>
            <Text style={styles.itemArrow}>View →</Text>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgPrimary },
  content: { padding: 20, paddingTop: 54, paddingBottom: 40 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 18 },
  brand: { fontSize: 26, fontWeight: "800", color: COLORS.textPrimary },
  status: { fontSize: 11, color: COLORS.accentGreen, fontWeight: "600", marginTop: 2 },
  lockBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.bgSecondary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  lockText: { color: COLORS.textPrimary, fontSize: 12, fontWeight: "700" },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.bgSecondary,
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  searchInput: { flex: 1, paddingVertical: 12, paddingLeft: 10, color: COLORS.textPrimary, fontSize: 14 },
  healthCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.bgSecondary,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  healthIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.accentGreenDim,
    alignItems: "center",
    justifyContent: "center",
  },
  healthTitle: { color: COLORS.textPrimary, fontSize: 15, fontWeight: "700" },
  healthSub: { color: COLORS.textSecondary, fontSize: 11, marginTop: 2 },
  healthAction: { color: COLORS.accentGreen, fontSize: 12, fontWeight: "700" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 18 },
  statBox: {
    width: "31.5%",
    backgroundColor: COLORS.bgSecondary,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  statNum: { fontSize: 20, fontWeight: "800", color: COLORS.textPrimary, marginTop: 6 },
  statLbl: { fontSize: 10, color: COLORS.textSecondary, marginTop: 2 },
  quickRow: { flexDirection: "row", gap: 10, marginBottom: 24 },
  quickPrimary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.accentGreen,
    borderRadius: 14,
    paddingVertical: 13,
  },
  quickPrimaryText: { color: COLORS.bgPrimary, fontSize: 13, fontWeight: "800" },
  quickSecondary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.bgSecondary,
    borderRadius: 14,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickSecondaryText: { color: COLORS.accentGreen, fontSize: 13, fontWeight: "700" },
  sectionTitle: { fontSize: 14, fontWeight: "700", color: COLORS.textSecondary, textTransform: "uppercase", marginBottom: 10 },
  emptyCard: { backgroundColor: COLORS.bgSecondary, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: COLORS.border },
  emptyText: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19 },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.bgSecondary,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  itemTitle: { color: COLORS.textPrimary, fontSize: 15, fontWeight: "700" },
  itemType: { color: COLORS.accentGreen, fontSize: 10, fontWeight: "700", marginTop: 2 },
  itemArrow: { color: COLORS.textSecondary, fontSize: 12, fontWeight: "600" },
});
