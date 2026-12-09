# SecretBox — Offline Personal Security Vault

**Your privacy. Your device. Your control.**

SecretBox is a 100% offline, privacy-focused React Native + Expo application for storing passwords, personal documents, private notes, card/bank references, and emergency information locally on your device with **AES-256-GCM** authenticated encryption.

---

## Security Architecture

SecretBox encrypts all sensitive data locally before it is written to storage. No account, server, or internet connection is required.

- **Zero Backend / Zero Cloud**: No online accounts, no cloud sync, no telemetry, and `android:allowBackup="false"`.
- **Key Derivation (`PBKDF2-HMAC-SHA256`)**: Derives a 256-bit key from your master password and a 16-byte random salt using `100,000` iterations (`WebCrypto` on Web, non-blocking `pbkdf2Async` on native). The master password is never stored—only an encrypted verification check.
- **Authenticated Encryption (`AES-256-GCM`)**: Uses `@noble/ciphers` (`gcm`) with a fresh 12-byte random nonce (`expo-crypto`) for every vault record, file attachment, and `.sbvault` backup.
- **Hardware-Bound Biometric Keystore**: When biometric unlock is enabled, the vault key is stored in `expo-secure-store` with `WHEN_UNLOCKED_THIS_DEVICE_ONLY` and `requireAuthentication: true` (Android Keystore / biometric prompt enforcement).
- **Screen & Task-Switcher Protection (`FLAG_SECURE`)**: On Android, `MainActivity` sets `WindowManager.LayoutParams.FLAG_SECURE` to block screenshots, screen recording, and Recent Apps previews.
- **Persistent Brute-Force Cooldown**: Failed unlock attempts trigger progressive delays (`10s`, `20s`, ..., up to `60s`) persisted across app restarts.
- **Memory & File Hygiene**:
  - Locking the vault zeroes the in-memory key buffer (`vaultKey.fill(0)`) and clears decrypted items from state.
  - Background auto-lock (`120s` default) and automatic clipboard clearing (`30s` default).
  - Deleting a vault item also deletes its encrypted `.sbx` attachment files from local storage.
  - Unnecessary permissions (`RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW`) are blocked in `app.json` and `AndroidManifest.xml`.

> [!NOTE]
> **Platform Note (Native vs. Web)**: On Android/iOS, encrypted records are stored in local SQLite (`secretbox_vault.db`) and biometric keys are protected by the device Keystore. On Web, encrypted records are stored in browser `AsyncStorage` (`localStorage`) and hardware biometrics / `FLAG_SECURE` are unavailable.

---

## How to Use

### 1. First-Time Setup
1. Launch SecretBox to open **Create Your SecretBox**.
2. Enter a **Master Password** (minimum 8 characters; aim for **Strong** or **Fortress**) and confirm it.
3. Optionally enable **Fingerprint / Biometric Unlock** (on supported devices).
4. Tap **Initialize Encrypted Vault**.
   - **Important**: There is no password reset or backdoor. If you forget your master password, your encrypted data cannot be recovered.

### 2. Unlocking Your Vault
- Enter your **Master Password** and tap **Unlock SecretBox**, or tap **Unlock with Fingerprint / Biometrics** if enabled.
- After 3 or more failed password attempts, a progressive cooldown timer activates and persists even if the app is restarted.

### 3. Managing Secrets & Documents
- **Vault / Dashboard**: View your encrypted records, search decrypted items, or tap **+** to add passwords, private notes (with optional note PIN), cards, or emergency info.
- **Documents**: Attach files or images; file bytes are encrypted with `AES-256-GCM` before being saved locally.
- **Reveal & Copy**: Sensitive fields are hidden by default (`••••••••••••`). Tap **Reveal Sensitive Values** to view or **Copy** to copy with automatic clipboard clearing.

### 4. Security Tools
- Open the **Security** tab to generate cryptographically random passwords and PINs (`expo-crypto`) and audit your vault for weak or reused passwords.

### 5. Privacy, Biometrics & Backups (Settings Tab)
- **Privacy Controls**: Toggle hiding sensitive values by default, or enable/disable **Biometric / Fingerprint Unlock** at any time (requires biometric verification to enable and immediately clears the Keystore entry when disabled).
- **Change Master Password**: Enter your current and new master password to derive a new key, re-encrypt every vault record, and update the Keystore.
- **Portable Encrypted Backup (`.sbvault`)**:
  - **Export**: Enter a backup password (min 6 characters) to generate and share/download an encrypted `.sbvault` file.
  - **Restore**: Enter the backup password and select a `.sbvault` file to verify integrity, decrypt, and import records.
- **Lock Vault Immediately**: Tap at the bottom of Settings to zero the key from memory and return to the unlock screen.

---

## How to Run & Build

```bash
npm install

# Run on Android device/emulator
npm run android

# Start Expo dev server (Android / Web)
npm start

# Run TypeScript typecheck
npm run typecheck
```

If a Gradle build fails with an `executionHistory.lock` daemon error on Android, stop the stale daemon and retry:

```bash
cd android && ./gradlew --stop
```
