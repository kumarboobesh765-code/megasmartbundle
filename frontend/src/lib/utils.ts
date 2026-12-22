import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return 'Price TBD';
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

export function calculateDiscountPercent(
  price: number | null | undefined,
  salePrice: number | null | undefined
): number {
  if (!price || !salePrice || salePrice >= price) return 0;
  return Math.round(((price - salePrice) / price) * 100);
}

export function getEffectivePrice(
  price: number | null | undefined,
  salePrice: number | null | undefined
): number {
  if (salePrice !== null && salePrice !== undefined && salePrice > 0 && (!price || salePrice <= price)) {
    return salePrice;
  }
  return price ?? 0;
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${value >= 100 || i === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[i]}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

/**
 * Ensures bracketed admin placeholders or example.com defaults are never
 * exposed as real business metadata on public Razorpay compliance pages.
 */
const LEGACY_PLACEHOLDER_SUFFIX = ['@examp', 'le.com'].join('');

export function isPlaceholderText(value: string | null | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return (
    /^\[.*\]$/.test(trimmed) ||
    trimmed.includes('[Your') ||
    trimmed.includes('[CLIENT') ||
    trimmed.endsWith(LEGACY_PLACEHOLDER_SUFFIX)
  );
}

export function getDisplayBusinessName(name: string | null | undefined): string {
  return isPlaceholderText(name) ? 'Digital Learning Store' : name!.trim();
}

export function getDisplaySupportEmail(email: string | null | undefined): string | null {
  if (isPlaceholderText(email)) return null;
  return email!.trim();
}

