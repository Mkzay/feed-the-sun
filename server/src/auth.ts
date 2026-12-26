/**
 * Single swappable identity boundary on the server.
 * No accounts yet: maps a random device token to a stable opaque playerId
 * via SHA-256 so raw tokens are never persisted or broadcast.
 * Swap this module when real sign-in is added later.
 */
export interface ResolvedIdentity {
  playerId: string;
}

export async function resolveIdentity(rawToken: unknown): Promise<ResolvedIdentity | null> {
  if (typeof rawToken !== 'string') return null;
  const token = rawToken.trim();
  if (token.length < 16 || token.length > 256) return null;
  return { playerId: `p_${await hashOf(token)}` };
}

export async function hashOf(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest).slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function sanitizeNickname(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, 20);
}
