import React from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { ShieldCheck } from "lucide-react-native";
import { COLORS } from "@/constants/theme";
import { ScreenHeader } from "@/components/ScreenHeader";
import { LEGAL_META, PRIVACY_POLICY_SECTIONS } from "@/constants/legal";

export default function PrivacyPolicyScreen() {
  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Privacy Policy"
        subtitle={`Effective ${LEGAL_META.effectiveDate} · Zero Data Collection`}
        subtitleColor={COLORS.accentGreen}
        showBack
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.banner}>
          <ShieldCheck size={18} color={COLORS.accentGreen} />
          <Text style={styles.bannerText}>
            Google Play Data Safety: SecretBox collects 0 bytes of personal data and shares nothing with third parties.
          </Text>
        </View>

        {PRIVACY_POLICY_SECTIONS.map((sec) => (
          <View key={sec.heading} style={styles.card}>
            <Text style={styles.heading}>{sec.heading}</Text>
            <Text style={styles.body}>{sec.body}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgPrimary },
  content: { padding: 20, paddingTop: 16, paddingBottom: 40 },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.accentGreenDim,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.accentGreen,
  },
  bannerText: { flex: 1, color: COLORS.accentGreen, fontSize: 12, fontWeight: "700", lineHeight: 18 },
  card: {
    backgroundColor: COLORS.bgSecondary,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  heading: { color: COLORS.textPrimary, fontSize: 14, fontWeight: "800", marginBottom: 8 },
  body: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 20 },
});
