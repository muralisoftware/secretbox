import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { VaultProvider } from "@/components/VaultContext";
import { COLORS } from "@/constants/theme";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <VaultProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: COLORS.bgPrimary },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="setup/master-password" />
          <Stack.Screen name="unlock/index" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="vault/add" />
          <Stack.Screen name="vault/details/[id]" />
          <Stack.Screen name="documents/add" />
          <Stack.Screen name="legal/privacy-policy" />
          <Stack.Screen name="legal/terms" />
        </Stack>
      </VaultProvider>
    </SafeAreaProvider>
  );
}
