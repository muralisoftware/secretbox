import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { router } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { ArrowLeft, FileUp, ImagePlus, CheckCircle2 } from "lucide-react-native";
import { COLORS } from "@/constants/theme";
import { showAlert } from "@/utils/alert";
import { useVault } from "@/components/VaultContext";
import { saveEncryptedAttachment } from "@/storage/file-storage";
import { VaultRepository } from "@/database/repository";
import { DocumentPayload } from "@/types/vault";

const DOC_CATEGORIES: DocumentPayload["docCategory"][] = [
  "Aadhaar",
  "PAN",
  "Driving Licence",
  "Passport",
  "Insurance",
  "Certificate",
  "Other",
];

export default function AddDocumentScreen() {
  const { vaultKey, saveVaultItem } = useVault();
  const [title, setTitle] = useState("");
  const [docCategory, setDocCategory] = useState<DocumentPayload["docCategory"]>("Aadhaar");
  const [docNumber, setDocNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [pickedFile, setPickedFile] = useState<{ uri: string; name: string; mime?: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const pickFile = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: "*/*" });
    if (!res.canceled && res.assets?.[0]) {
      const a = res.assets[0];
      setPickedFile({ uri: a.uri, name: a.name, mime: a.mimeType });
    }
  };

  const pickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ quality: 0.9 });
    if (!res.canceled && res.assets?.[0]) {
      const a = res.assets[0];
      setPickedFile({
        uri: a.uri,
        name: a.fileName || `document_${Date.now()}.jpg`,
        mime: a.mimeType || "image/jpeg",
      });
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      showAlert("Required", "Please enter a document title.");
      return;
    }
    if (!vaultKey) {
      showAlert("Locked", "Vault is locked.");
      return;
    }

    setSaving(true);
    try {
      let attachmentId: string | undefined;
      if (pickedFile) {
        attachmentId = `att_${Date.now()}`;
        const savedFile = await saveEncryptedAttachment(attachmentId, pickedFile.uri, vaultKey);
        const itemId = await saveVaultItem("document", {
          title,
          docCategory,
          documentNumber: docNumber,
          notes,
          fileName: pickedFile.name,
          mimeType: pickedFile.mime,
          attachmentId,
        });
        await VaultRepository.saveAttachment({
          id: attachmentId,
          itemId,
          encryptedFilePath: savedFile.encryptedFilePath,
          encryptedFileSize: savedFile.encryptedFileSize,
          createdAt: Date.now(),
        });
      } else {
        await saveVaultItem("document", {
          title,
          docCategory,
          documentNumber: docNumber,
          notes,
        });
      }
      router.back();
    } catch (err: any) {
      showAlert("Encryption Failed", err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity style={styles.backRow} onPress={() => router.back()}>
        <ArrowLeft size={18} color={COLORS.accentGreen} />
        <Text style={styles.backText}>Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Encrypt Personal Document</Text>
      <Text style={styles.sub}>Files are encrypted with AES-256-GCM before saving locally.</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 14 }}>
        {DOC_CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[styles.pill, docCategory === cat && styles.pillActive]}
            onPress={() => setDocCategory(cat)}
          >
            <Text style={[styles.pillText, docCategory === cat && styles.pillTextActive]}>
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.card}>
        <Text style={styles.label}>Document Title *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Aadhaar Card / Passport"
          placeholderTextColor={COLORS.textMuted}
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Document Number</Text>
        <TextInput
          style={styles.input}
          placeholder="ID / Policy Number"
          placeholderTextColor={COLORS.textMuted}
          value={docNumber}
          onChangeText={setDocNumber}
        />

        <Text style={styles.label}>Attach PDF or Photo</Text>
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 14 }}>
          <TouchableOpacity style={styles.pickBtn} onPress={pickFile}>
            <FileUp size={16} color={COLORS.accentGreen} />
            <Text style={styles.pickText}>Pick PDF / File</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.pickBtn} onPress={pickImage}>
            <ImagePlus size={16} color={COLORS.accentGreen} />
            <Text style={styles.pickText}>Pick Image</Text>
          </TouchableOpacity>
        </View>

        {pickedFile && (
          <View style={styles.filePicked}>
            <CheckCircle2 size={15} color={COLORS.accentGreen} />
            <Text style={{ color: COLORS.textPrimary, fontSize: 12, flex: 1 }}>
              {pickedFile.name} (ready to encrypt)
            </Text>
          </View>
        )}

        <Text style={styles.label}>Notes</Text>
        <TextInput
          style={[styles.input, { height: 80, textAlignVertical: "top" }]}
          multiline
          placeholder="Issuing authority, renewal date..."
          placeholderTextColor={COLORS.textMuted}
          value={notes}
          onChangeText={setNotes}
        />

        <TouchableOpacity style={styles.btn} onPress={handleSave} disabled={saving}>
          <Text style={styles.btnText}>
            {saving ? "Encrypting File..." : "Encrypt & Store Document"}
          </Text>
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
  sub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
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
  pickBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.bgPrimary,
    borderRadius: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pickText: { color: COLORS.accentGreen, fontSize: 12, fontWeight: "700" },
  filePicked: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.accentGreenDim,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  btn: { backgroundColor: COLORS.accentGreen, borderRadius: 14, paddingVertical: 15, alignItems: "center", marginTop: 6 },
  btnText: { color: COLORS.bgPrimary, fontSize: 14, fontWeight: "800" },
});
