/**
 * Device identity provider.
 * No accounts yet: each device keeps one random opaque code in storage.
 * Replace this provider when real sign-in is added later.
 */
export interface IdentityProvider {
  getToken(): Promise<string>;
  clearToken(): Promise<void>;
}

/** Works on both HTTPS and plain HTTP LAN addresses (unlike crypto.randomUUID). */
export function generateDeviceToken(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export function createMemoryIdentity(initialToken?: string): IdentityProvider {
  let token = initialToken && initialToken.length >= 16 ? initialToken : generateDeviceToken();
  return {
    async getToken() {
      return token;
    },
    async clearToken() {
      token = generateDeviceToken();
    },
  };
}

export function createLocalIdentity(storageKey = 'godmarket.playerToken'): IdentityProvider {
  const fallback = createMemoryIdentity();
  return {
    async getToken() {
      try {
        if (typeof localStorage === 'undefined') return fallback.getToken();
        const existing = localStorage.getItem(storageKey);
        if (existing && existing.length >= 16) return existing;
        const fresh = generateDeviceToken();
        localStorage.setItem(storageKey, fresh);
        return fresh;
      } catch {
        return fallback.getToken();
      }
    },
    async clearToken() {
      try {
        if (typeof localStorage !== 'undefined') localStorage.removeItem(storageKey);
      } catch {
        // ignore storage errors
      }
      await fallback.clearToken();
    },
  };
}

export const defaultIdentity: IdentityProvider = createLocalIdentity();
