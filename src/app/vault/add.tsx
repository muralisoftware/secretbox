import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  StyleSheet,
} from "react-native";
import { router } from "expo-router";
import { ArrowLeft, RefreshCw } from "lucide-react-native";
import { COLORS } from "@/constants/theme";
import { showAlert } from "@/utils/alert";
import { useVault } from "@/components/VaultContext";
import { VaultItemType } from "@/types/vault";
import {
  generateRandomPassword,
  evaluatePasswordStrength,
} from "@/features/security/password-tools";

const TYPES: Array<{ key: VaultItemType; label: string }> = [
  { key: "password", label: "Password" },
  { key: "note", label: "Private Note" },
  { key: "card", label: "Card / Bank" },
  { key: "emergency", label: "Emergency" },
];

export default function AddVaultItemScreen() {
  const { saveVaultItem } = useVault();
  const [type, setType] = useState<VaultItemType>("password");

  // Shared
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");

  // Password fields
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  // Note fields
  const [secretQ, setSecretQ] = useState("");
  const [secretA, setSecretA] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState("");
  const [pinProtected, setPinProtected] = useState(false);
  const [notePin, setNotePin] = useState("");

  // Card / Bank fields (NO CVV or banking PIN!)
  const [cardholderName, setCardholderName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [bankName, setBankName] = useState("");
  const [customerId, setCustomerId] = useState("");

  // Emergency fields
  const [contactName, setContactName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [relationship, setRelationship] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [insuranceRef, setInsuranceRef] = useState("");

  const strength = evaluatePasswordStrength(password);

  const handleSave = async () => {
    if (!title.trim()) {
      showAlert("Required", "Please enter a title.");
      return;
    }

    try {
      if (type === "password") {
        await saveVaultItem("password", {
          title,
          websiteUrl,
          username,
          password,
          notes,
        });
      } else if (type === "note") {
        await saveVaultItem("note", {
          title,
          body: notes,
          secretQuestion: secretQ,
          secretAnswer: secretA,
          recoveryCodes,
          pinProtected,
          notePin: pinProtected ? notePin : undefined,
        });
      } else if (type === "card") {
        await saveVaultItem("card", {
          title,
          cardholderName,
          cardNumber,
          expiryDate,
          bankName,
          customerId,
          notes,
        });
      } else if (type === "emergency") {
        await saveVaultItem("emergency", {
          title,
          contactName,
          phoneNumber,
          relationship,
          bloodGroup,
          insuranceRef,
          instructions: notes,
        });
      }
      router.back();
    } catch (err: any) {
      showAlert("Save Failed", err.message);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity style={styles.backRow} onPress={() => router.back()}>
        <ArrowLeft size={18} color={COLORS.accentGreen} />
        <Text style={styles.backText}>Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>New Encrypted Record</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 14 }}>
        {TYPES.map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.pill, type === t.key && styles.pillActive]}
            onPress={() => setType(t.key)}
          >
            <Text style={[styles.pillText, type === t.key && styles.pillTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.card}>
        <Text style={styles.label}>Title *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. HDFC NetBanking / Recovery Codes"
          placeholderTextColor={COLORS.textMuted}
          value={title}
          onChangeText={setTitle}
        />

        {type === "password" && (
          <>
            <Text style={styles.label}>Website URL</Text>
            <TextInput
              style={styles.input}
              placeholder="https://..."
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="none"
              value={websiteUrl}
              onChangeText={setWebsiteUrl}
            />
            <Text style={styles.label}>Username / Email</Text>
            <TextInput
              style={styles.input}
              autoCapitalize="none"
              placeholder="user@domain.com"
              placeholderTextColor={COLORS.textMuted}
              value={username}
              onChangeText={setUsername}
            />
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={styles.label}>Password</Text>
              <TouchableOpacity
                style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
                onPress={() =>
                  setPassword(
                    generateRandomPassword({
                      length: 16,
                      uppercase: true,
                      lowercase: true,
                      numbers: true,
                      symbols: true,
                    })
                  )
                }
              >
                <RefreshCw size={12} color={COLORS.accentGreen} />
                <Text style={{ color: COLORS.accentGreen, fontSize: 11, fontWeight: "700" }}>
                  Generate
                </Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor={COLORS.textMuted}
              value={password}
              onChangeText={setPassword}
            />
            {password.length > 0 && (
              <Text style={{ color: strength.color, fontSize: 11, fontWeight: "700", marginBottom: 10 }}>
                Strength: {strength.label}
              </Text>
            )}
          </>
        )}

        {type === "note" && (
          <>
            <Text style={styles.label}>Secret Question</Text>
            <TextInput
              style={styles.input}
              placeholder="Optional security question"
              placeholderTextColor={COLORS.textMuted}
              value={secretQ}
              onChangeText={setSecretQ}
            />
            <Text style={styles.label}>Secret Answer</Text>
            <TextInput
              style={styles.input}
              placeholder="Answer"
              placeholderTextColor={COLORS.textMuted}
              value={secretA}
              onChangeText={setSecretA}
            />
            <Text style={styles.label}>Recovery Codes</Text>
            <TextInput
              style={styles.input}
              placeholder="Backup / 2FA recovery codes"
              placeholderTextColor={COLORS.textMuted}
              value={recoveryCodes}
              onChangeText={setRecoveryCodes}
            />
            <View style={styles.switchRow}>
              <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>PIN-protect this note</Text>
              <Switch
                value={pinProtected}
                onValueChange={setPinProtected}
                trackColor={{ false: COLORS.border, true: COLORS.accentGreen }}
              />
            </View>
            {pinProtected && (
              <TextInput
                style={styles.input}
                secureTextEntry
                keyboardType="number-pad"
                placeholder="Enter 4-6 digit Note PIN"
                placeholderTextColor={COLORS.textMuted}
                value={notePin}
                onChangeText={setNotePin}
              />
            )}
          </>
        )}

        {type === "card" && (
          <>
            <Text style={styles.notice}>
              Security Policy: SecretBox never stores CVV or banking PINs.
            </Text>
            <Text style={styles.label}>Cardholder Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Full Name"
              placeholderTextColor={COLORS.textMuted}
              value={cardholderName}
              onChangeText={setCardholderName}
            />
            <Text style={styles.label}>Card Number (Reference)</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              placeholder="XXXX XXXX XXXX 1234"
              placeholderTextColor={COLORS.textMuted}
              value={cardNumber}
              onChangeText={setCardNumber}
            />
            <Text style={styles.label}>Expiry Date</Text>
            <TextInput
              style={styles.input}
              placeholder="MM/YY"
              placeholderTextColor={COLORS.textMuted}
              value={expiryDate}
              onChangeText={setExpiryDate}
            />
            <Text style={styles.label}>Bank Name &amp; Customer ID</Text>
            <TextInput
              style={styles.input}
              placeholder="Bank Name"
              placeholderTextColor={COLORS.textMuted}
              value={bankName}
              onChangeText={setBankName}
            />
            <TextInput
              style={styles.input}
              placeholder="Customer ID"
              placeholderTextColor={COLORS.textMuted}
              value={customerId}
              onChangeText={setCustomerId}
            />
          </>
        )}

        {type === "emergency" && (
          <>
            <Text style={styles.label}>Emergency Contact Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Contact Name"
              placeholderTextColor={COLORS.textMuted}
              value={contactName}
              onChangeText={setContactName}
            />
            <Text style={styles.label}>Phone Number</Text>
            <TextInput
              style={styles.input}
              keyboardType="phone-pad"
              placeholder="+91 ..."
              placeholderTextColor={COLORS.textMuted}
              value={phoneNumber}
              onChangeText={setPhoneNumber}
            />
            <Text style={styles.label}>Relationship &amp; Blood Group</Text>
            <TextInput
              style={styles.input}
              placeholder="Relationship"
              placeholderTextColor={COLORS.textMuted}
              value={relationship}
              onChangeText={setRelationship}
            />
            <TextInput
              style={styles.input}
              placeholder="Blood Group (e.g. O+)"
              placeholderTextColor={COLORS.textMuted}
              value={bloodGroup}
              onChangeText={setBloodGroup}
            />
            <Text style={styles.label}>Insurance Reference</Text>
            <TextInput
              style={styles.input}
              placeholder="Policy Number"
              placeholderTextColor={COLORS.textMuted}
              value={insuranceRef}
              onChangeText={setInsuranceRef}
            />
          </>
        )}

        <Text style={styles.label}>Notes / Instructions</Text>
        <TextInput
          style={[styles.input, { height: 90, textAlignVertical: "top" }]}
          multiline
          placeholder="Encrypted notes..."
          placeholderTextColor={COLORS.textMuted}
          value={notes}
          onChangeText={setNotes}
        />

        <TouchableOpacity style={styles.btn} onPress={handleSave}>
          <Text style={styles.btnText}>Encrypt &amp; Save Locally</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgPrimary },
  content: { padding: 20, paddingTop: 54, paddingBottom: 40 },
  backRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 12 },
  backText: { color: COLORS.accentGreen, fontSize: 13, fontWeight: "700" },
  title: { fontSize: 26, fontWeight: "800", color: COLORS.textPrimary },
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
  card: {
    backgroundColor: COLORS.bgSecondary,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  label: { color: COLORS.textSecondary, fontSize: 11, fontWeight: "700", textTransform: "uppercase", marginBottom: 6 },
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
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  notice: { color: COLORS.warning, fontSize: 11, marginBottom: 12, fontWeight: "600" },
  btn: { backgroundColor: COLORS.accentGreen, borderRadius: 14, paddingVertical: 15, alignItems: "center", marginTop: 6 },
  btnText: { color: COLORS.bgPrimary, fontSize: 14, fontWeight: "800" },
});
