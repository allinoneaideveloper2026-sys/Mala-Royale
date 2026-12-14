// Customer profile: an automatic Customer ID, the Gmail they signed in with, their name and WhatsApp number,
// and which saved address is their primary one. Pure helpers, shared by the app and the tests.
import { isEmail, normalizeWhatsAppNumber } from './notifications';
import type { SavedDeliveryAddress } from './types';

export interface CustomerProfile {
  /** Made once, on the first Gmail sign-in, and never changed. For example CUST-7K3Q9MXA. */
  customerId: string;
  /** Copied from the Google sign-in. */
  gmail: string;
  name: string;
  /** Digits with country code (for example 919876543210), or empty. */
  whatsappNumber: string;
  createdAt: string;
  updatedAt: string;
}

// No 0/O or 1/I so an ID read out over the phone is not mistaken.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const CUSTOMER_ID_PATTERN = /^CUST-[A-Z0-9]{8}$/;
export const isCustomerId = (value: string): boolean => CUSTOMER_ID_PATTERN.test(value);

/** CUST- followed by 8 characters. `randomBytes` is only replaced in tests. */
export function generateCustomerId(randomBytes: (length: number) => Uint8Array = length => crypto.getRandomValues(new Uint8Array(length))): string {
  const bytes = randomBytes(8);
  return `CUST-${Array.from(bytes, byte => ALPHABET[byte % ALPHABET.length]).join('')}`;
}

export interface ProfileFields {
  name: string;
  whatsappNumber: string;
}

/** Returns a short message when something is wrong, otherwise an empty string. */
export function validateProfileFields(fields: ProfileFields): string {
  const name = fields.name.trim();
  if (name.length > 0 && name.length < 2) return 'Enter your full name (at least 2 letters).';
  if (name.length > 60) return 'The name is too long (60 characters at most).';
  const number = fields.whatsappNumber.trim();
  if (number && !normalizeWhatsAppNumber(number)) return 'Enter a valid WhatsApp number: 10 digits, or with the country code.';
  return '';
}

export const cleanWhatsApp = (value: string): string => normalizeWhatsAppNumber(value);

/** "98765 43210" style, for showing a stored number. */
export function showWhatsApp(value: string): string {
  if (value.length === 12 && value.startsWith('91')) return `+91 ${value.slice(2, 7)} ${value.slice(7)}`;
  return value ? `+${value}` : '';
}

export const profileIsComplete = (profile: Pick<CustomerProfile, 'name' | 'whatsappNumber'>): boolean => profile.name.trim().length >= 2 && Boolean(profile.whatsappNumber);

export const canUseProfile = (email: string | null | undefined, isAnonymous: boolean | undefined): email is string => Boolean(email) && isEmail(email) && !isAnonymous;

/** Primary address first, then the rest by label. */
export function sortAddresses(list: SavedDeliveryAddress[]): SavedDeliveryAddress[] {
  return [...list].sort((left, right) => Number(Boolean(right.isPrimary)) - Number(Boolean(left.isPrimary)) || (left.label || '').localeCompare(right.label || ''));
}

/** The address to pre-select at checkout: the primary one, otherwise the first. */
export function defaultAddress(list: SavedDeliveryAddress[]): SavedDeliveryAddress | null {
  return list.find(address => address.isPrimary) || sortAddresses(list)[0] || null;
}

/** Exactly one address is primary: the chosen one. */
export function withPrimary(list: SavedDeliveryAddress[], addressId: string): SavedDeliveryAddress[] {
  return list.map(address => ({ ...address, isPrimary: address.id === addressId }));
}

/** After deleting an address, makes sure a primary still exists (the first remaining one if needed). */
export function ensurePrimary(list: SavedDeliveryAddress[]): SavedDeliveryAddress[] {
  if (list.length === 0 || list.some(address => address.isPrimary)) return list;
  return withPrimary(list, sortAddresses(list)[0].id);
}

export function nextAddressLabel(list: SavedDeliveryAddress[]): string {
  const used = new Set(list.map(address => (address.label || '').toLowerCase()));
  for (const candidate of ['Home', 'Work']) if (!used.has(candidate.toLowerCase())) return candidate;
  return `Address ${list.length + 1}`;
}
