export interface LegalSection {
  heading: string;
  body: string;
}

export const LEGAL_META = {
  appName: "SecretBox",
  packageId: "com.secretbox.vault",
  developer: "Murali Software",
  contactEmail: "support@secretbox.app",
  repositoryUrl: "https://github.com/muralisoftware/secretbox",
  effectiveDate: "December 10, 2026",
  version: "1.0.0",
};

export const PRIVACY_POLICY_SECTIONS: LegalSection[] = [
  {
    heading: "1. Overview & Zero-Data-Collection Commitment",
    body:
      "SecretBox (package: com.secretbox.vault) is a 100% offline personal security vault developed by Murali Software. SecretBox does not collect, transmit, sell, or share any personal data, vault records, usage analytics, crash reports, or device identifiers. All operations occur strictly on your device.",
  },
  {
    heading: "2. Local Encryption & Storage",
    body:
      "Your passwords, notes, card references, emergency contacts, and attached documents are encrypted locally on your device using AES-256-GCM authenticated encryption before being written to storage. Your encryption key is derived from your Master Password using PBKDF2-HMAC-SHA256 (100,000 iterations) with a random 128-bit salt. Your Master Password is never stored in plain text.",
  },
  {
    heading: "3. Device Permissions & Why They Are Used",
    body:
      "• Biometric / Fingerprint (USE_BIOMETRIC, USE_FINGERPRINT): Used only when you opt in to Biometric Unlock. Your vault key is protected by the device Keystore (requireAuthentication: true, WHEN_UNLOCKED_THIS_DEVICE_ONLY) and biometric data never leaves your device.\n" +
      "• Storage / File & Photo Picker: Used only when you explicitly choose a document, photo, or .sbvault backup file to encrypt, import, or export.\n" +
      "• Screen Protection: On Android, SecretBox enables FLAG_SECURE to block screenshots, screen recording, and Recent Apps previews.\n" +
      "• Cloud Backup Disabled: android:allowBackup is set to false so vault databases are excluded from automatic cloud backups.",
  },
  {
    heading: "4. Third-Party Services, Ads & Analytics",
    body:
      "SecretBox contains no advertisements, no third-party analytics SDKs, no tracking pixels, and no cloud synchronization servers. Portable .sbvault backups are encrypted locally with your backup password and shared only when you explicitly initiate an export.",
  },
  {
    heading: "5. Data Retention & Deletion",
    body:
      "Because SecretBox stores all encrypted data exclusively on your device, you have complete control over retention and deletion. Deleting an item permanently removes both the record and any associated encrypted attachment files from local storage. Uninstalling the app removes all local app data.",
  },
  {
    heading: "6. Children's Privacy",
    body:
      "SecretBox does not knowingly collect personal information from anyone, including children under the age of 13, as the app operates offline without data collection.",
  },
  {
    heading: "7. Changes & Contact",
    body:
      "We may update this Privacy Policy to reflect app improvements or legal requirements. Updates will be published with a revised effective date.\n\n" +
      "Developer: Murali Software\n" +
      "Contact: support@secretbox.app\n" +
      "Source: https://github.com/muralisoftware/secretbox",
  },
];

export const TERMS_SECTIONS: LegalSection[] = [
  {
    heading: "1. Acceptance of Terms",
    body:
      "By downloading, installing, or using SecretBox (com.secretbox.vault), you agree to these Terms & Conditions. If you do not agree, do not use the application.",
  },
  {
    heading: "2. License & Permitted Use",
    body:
      "Murali Software grants you a personal, non-exclusive, non-transferable license to use SecretBox for lawful personal data storage and password management on devices you own or control.",
  },
  {
    heading: "3. Master Password & Zero-Recovery Responsibility",
    body:
      "SecretBox has zero cloud servers, zero backdoors, and zero password-recovery mechanisms. You are solely responsible for remembering your Master Password and any backup passwords. If you forget your Master Password, your encrypted vault cannot be decrypted or recovered.",
  },
  {
    heading: "4. Backups & Device Security",
    body:
      "You are responsible for maintaining your own device security (OS updates, lock screen, biometric enrollment) and for safely storing any exported .sbvault encrypted backups. Deleting the app or losing your device without an exported backup will result in permanent data loss.",
  },
  {
    heading: "5. Disclaimer of Warranties",
    body:
      "SecretBox is provided on an \"AS IS\" and \"AS AVAILABLE\" basis without warranties of any kind, express or implied, including merchantability, fitness for a particular purpose, or non-infringement.",
  },
  {
    heading: "6. Limitation of Liability",
    body:
      "To the maximum extent permitted by applicable law, Murali Software shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or any loss of data, arising from your use of or inability to use SecretBox, including forgotten Master Passwords or lost backups.",
  },
  {
    heading: "7. Updates & Contact",
    body:
      "We may update these Terms & Conditions from time to time. Continued use of SecretBox after updates constitutes acceptance of the revised terms.\n\n" +
      "Developer: Murali Software\n" +
      "Contact: support@secretbox.app\n" +
      "Source: https://github.com/muralisoftware/secretbox",
  },
];
