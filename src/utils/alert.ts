import { Alert, AlertButton, Platform } from "react-native";

/**
 * Displays an alert or confirmation dialog on both Native and Web
 * (react-native-web's Alert.alert is a no-op).
 */
export function showAlert(
  title: string,
  message?: string,
  buttons?: AlertButton[]
): void {
  if (Platform.OS !== "web") {
    Alert.alert(title, message, buttons);
    return;
  }

  const text = message ? `${title}\n\n${message}` : title;
  const actionButton = buttons?.find((b) => b.style !== "cancel" && b.onPress);

  if (buttons && buttons.length > 1 && actionButton) {
    if (typeof window !== "undefined" && window.confirm(text)) {
      actionButton.onPress?.();
    }
    return;
  }

  if (typeof window !== "undefined") {
    window.alert(text);
    buttons?.[0]?.onPress?.();
  }
}
