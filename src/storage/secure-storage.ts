import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import * as LocalAuthentication from "expo-local-authentication";

const BIOMETRIC_KEY_ALIAS = "secretbox_vault_key_b64";
const BIOMETRIC_ENROLLED_FLAG = "sb_biometrics_enrolled";

export async function isBiometricsAvailable(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    return hasHardware && isEnrolled;
  } catch {
    return false;
  }
}

export async function authenticateWithBiometrics(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: "Unlock SecretBox Vault",
      cancelLabel: "Use Master Password",
      disableDeviceFallback: true,
    });
    return res.success;
  } catch {
    return false;
  }
}

export async function storeVaultKeyInKeystore(keyB64: string): Promise<void> {
  if (Platform.OS === "web") return;
  const canRequireAuth = SecureStore.canUseBiometricAuthentication?.() ?? false;
  await SecureStore.setItemAsync(BIOMETRIC_KEY_ALIAS, keyB64, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    ...(canRequireAuth
      ? {
          requireAuthentication: true,
          authenticationPrompt: "Authenticate to protect SecretBox key",
        }
      : {}),
  });
  await AsyncStorage.setItem(BIOMETRIC_ENROLLED_FLAG, "1");
}

export async function isBiometricKeyEnrolled(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    return (await AsyncStorage.getItem(BIOMETRIC_ENROLLED_FLAG)) === "1";
  } catch {
    return false;
  }
}

export async function getVaultKeyFromKeystore(): Promise<string | null> {
  if (Platform.OS === "web") return null;
  try {
    const canRequireAuth = SecureStore.canUseBiometricAuthentication?.() ?? false;
    return await SecureStore.getItemAsync(BIOMETRIC_KEY_ALIAS, {
      ...(canRequireAuth
        ? {
            requireAuthentication: true,
            authenticationPrompt: "Unlock SecretBox Vault",
          }
        : {}),
    });
  } catch {
    return null;
  }
}

export async function clearVaultKeyFromKeystore(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await SecureStore.deleteItemAsync(BIOMETRIC_KEY_ALIAS);
    await AsyncStorage.removeItem(BIOMETRIC_ENROLLED_FLAG);
  } catch {}
}
