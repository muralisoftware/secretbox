import { useEffect } from "react";
import { View, ActivityIndicator, Text, Image, StyleSheet } from "react-native";
import { router } from "expo-router";
import { isVaultInitialized } from "@/crypto/key-management";
import { COLORS } from "@/constants/theme";

export default function EntryScreen() {
  useEffect(() => {
    (async () => {
      const initialized = await isVaultInitialized();
      if (initialized) {
        router.replace("/unlock");
      } else {
        router.replace("/setup/master-password");
      }
    })();
  }, []);

  return (
    <View style={styles.container}>
      <Image
        source={require("../../assets/icon.png")}
        style={styles.logo}
        resizeMode="contain"
      />
      <Text style={styles.title}>SecretBox</Text>
      <Text style={styles.sub}>100% Offline Encrypted Vault</Text>
      <ActivityIndicator color={COLORS.accentGreen} style={{ marginTop: 24 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: COLORS.textPrimary,
    marginTop: 14,
  },
  sub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
});
