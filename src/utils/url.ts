const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

export function normalizeAppUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('//')) return '';

  // Allow explicit safe protocols
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (ALLOWED_PROTOCOLS.has(parsed.protocol)) {
        return trimmed;
      }
      return '';
    } catch {
      return '';
    }
  }

  // Allow root-relative paths on the hospital intranet
  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  // Default bare domains/intranet hosts to https://
  return `https://${trimmed}`;
}

export function isValidAppUrl(raw: string): boolean {
  const normalized = normalizeAppUrl(raw);
  if (!normalized) return false;
  if (normalized.startsWith('/')) return normalized.length > 1;
  try {
    const parsed = new URL(normalized);
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) return false;
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return Boolean(parsed.hostname && parsed.hostname.length > 0);
    }
    return true;
  } catch {
    return false;
  }
}

export function getDisplayHost(raw: string): string {
  const normalized = normalizeAppUrl(raw);
  if (!normalized) return '';
  if (normalized.startsWith('/')) return normalized;
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol === 'mailto:') return parsed.pathname;
    if (parsed.protocol === 'tel:') return parsed.pathname;
    const host = parsed.hostname.replace(/^www\./, '');
    const path = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '';
    const combined = `${host}${path}`;
    return combined.length > 36 ? `${combined.slice(0, 35)}…` : combined;
  } catch {
    return raw;
  }
}

export function formatRelativeTime(timestamp?: number): string {
  if (!timestamp) return '';
  const diffMs = Date.now() - timestamp;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}
