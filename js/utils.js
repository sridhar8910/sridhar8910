/**
 * Pure utility functions: strict HTML/URL sanitization, deep cloning, and formatting.
 * Zero side effects; safe to run in both browser and Node.js test environments.
 */

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

const ALLOWED_PROTOCOLS = new Set(['https:', 'http:', 'mailto:', 'tel:']);

export function sanitizeUrl(rawUrl, fallback = '#') {
  if (typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('#') || trimmed.startsWith('./') || trimmed.startsWith('../')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    return ALLOWED_PROTOCOLS.has(parsed.protocol) ? trimmed : fallback;
  } catch {
    return fallback;
  }
}

export function sanitizeIconClass(rawClass, fallback = 'fa-solid fa-sparkles') {
  if (typeof rawClass !== 'string') return fallback;
  const cleaned = rawClass.trim().replace(/[^a-zA-Z0-9\s-]/g, '');
  return cleaned.length > 0 ? cleaned : fallback;
}

export function deepClone(obj) {
  if (typeof structuredClone === 'function') {
    return structuredClone(obj);
  }
  return JSON.parse(JSON.stringify(obj));
}

export function slugify(text, prefix = 'item') {
  const base = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${base || 'custom'}-${rand}`;
}

export function clamp(num, min, max) {
  const n = Number(num);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function formatIstTime(date = new Date(), timeZone = 'Asia/Kolkata') {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
      timeZone,
    }).format(date);
  } catch {
    return date.toTimeString().slice(0, 8);
  }
}

export function formatRelativeDate(isoString) {
  if (!isoString) return 'Recently';
  const parsed = Date.parse(isoString);
  if (Number.isNaN(parsed)) return 'Recently';
  const diffDays = Math.max(0, Math.floor((Date.now() - parsed) / 86_400_000));
  if (diffDays === 0) return 'Updated today';
  if (diffDays === 1) return 'Updated yesterday';
  if (diffDays < 30) return `Updated ${diffDays}d ago`;
  const months = Math.floor(diffDays / 30);
  if (months < 12) return `Updated ${months}mo ago`;
  return `Updated ${Math.floor(months / 12)}y ago`;
}
