export type VaultItemType =
  | "password"
  | "document"
  | "note"
  | "card"
  | "emergency";

export interface PasswordPayload {
  title: string;
  websiteUrl?: string;
  username: string;
  password: string;
  notes?: string;
  passwordHistory?: Array<{ password: string; changedAt: number }>;
}

export interface DocumentPayload {
  title: string;
  docCategory: "Aadhaar" | "PAN" | "Driving Licence" | "Passport" | "Insurance" | "Certificate" | "Other";
  documentNumber?: string;
  notes?: string;
  fileName?: string;
  mimeType?: string;
  attachmentId?: string;
}

export interface NotePayload {
  title: string;
  body: string;
  secretQuestion?: string;
  secretAnswer?: string;
  recoveryCodes?: string;
  pinProtected?: boolean;
  notePin?: string;
}

/** Strictly excludes CVV and banking PINs per security rules */
export interface CardAccountPayload {
  title: string;
  cardholderName: string;
  cardNumber?: string;
  expiryDate?: string;
  bankName?: string;
  accountNumber?: string;
  customerId?: string;
  notes?: string;
}

export interface EmergencyPayload {
  title: string;
  contactName: string;
  phoneNumber: string;
  relationship?: string;
  bloodGroup?: string;
  insuranceRef?: string;
  instructions?: string;
  showOnEmergencyCard?: boolean;
}

export type DecryptedPayload =
  | PasswordPayload
  | DocumentPayload
  | NotePayload
  | CardAccountPayload
  | EmergencyPayload;

export interface VaultItemRecord {
  id: string;
  itemType: VaultItemType;
  encryptedPayload: string; // base64
  nonce: string; // base64
  createdAt: number;
  updatedAt: number;
}

export interface DecryptedVaultItem {
  id: string;
  itemType: VaultItemType;
  payload: DecryptedPayload;
  createdAt: number;
  updatedAt: number;
}

export interface VaultSettingsData {
  biometricsEnabled: boolean;
  autoLockSeconds: number;
  clipboardClearSeconds: number;
  hideSensitiveByDefault: boolean;
  failedAttempts: number;
  lockedUntil: number;
}

export interface SecurityEvent {
  id: string;
  eventType: string;
  createdAt: number;
}
