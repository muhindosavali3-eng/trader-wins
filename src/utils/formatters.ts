import { ALL_SYMBOLS, TIMEZONE } from '../data/tradingData';
import { SymbolCode } from '../types/trading';

/**
 * Formats a number in French notation with spaces as thousands separators
 * and a comma as decimal separator (e.g., 12 480,65).
 */
export function formatFrenchNumber(value: number, decimals = 2): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  const fixed = Math.abs(safeValue).toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  const sign = safeValue < 0 ? '-' : '';
  return decPart !== undefined ? `${sign}${formattedInt},${decPart}` : `${sign}${formattedInt}`;
}

export function formatCurrency(value: number, currency: 'USD' | 'USDT', showPlus = false): string {
  const absFormatted = formatFrenchNumber(Math.abs(value), 2);
  const unit = currency === 'USDT' ? '\u00a0USDT' : '\u00a0$';
  if (value < 0) return `-${absFormatted}${unit}`;
  if (value > 0 && showPlus) return `+${absFormatted}${unit}`;
  return `${absFormatted}${unit}`;
}

export function formatPriceBySymbol(symbol: SymbolCode, price: number): string {
  const info = ALL_SYMBOLS.find((s) => s.code === symbol);
  const decimals = info ? info.decimals : 2;
  return formatFrenchNumber(price, decimals);
}

export function getLubumbashiDateKey(date: Date): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const y = parts.find((p) => p.type === 'year')?.value ?? '';
    const m = parts.find((p) => p.type === 'month')?.value ?? '';
    const d = parts.find((p) => p.type === 'day')?.value ?? '';
    return `${y}-${m}-${d}`;
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function formatFullDateFrench(date: Date): string {
  try {
    const text = new Intl.DateTimeFormat('fr-FR', {
      timeZone: TIMEZONE,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
    return text.charAt(0).toUpperCase() + text.slice(1);
  } catch {
    return date.toLocaleDateString('fr-FR');
  }
}

export function formatClockHMS(date: Date): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      timeZone: TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    const s = String(date.getSeconds()).padStart(2, '0');
    return `${h}:${m}:${s}`;
  }
}

export function formatTimeHM(date: Date): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      timeZone: TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  }
}

export function formatCountdown(targetMs: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
