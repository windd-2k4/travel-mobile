import { getAppLocale } from './localeService';

export const formatMoney = (value: number, locale = getAppLocale()) =>
  new Intl.NumberFormat(locale, { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(value);

export const formatDate = (value?: string | Date | null, locale = getAppLocale()) =>
  value ? new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(value)) : "—";

export const formatShortDate = (value?: string | Date | null, locale = getAppLocale()) =>
  value ? new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit" }).format(new Date(value)) : "—";
