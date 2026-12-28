import type { NoteDef } from '../shared/types';

interface CacheEntry {
  notes: NoteDef[];
  expiresAt: number; // 0 for positive LRU entries; epoch ms for negative-hit TTL entries
}

const SESSION_KEY = 'odh_lookup_cache_v1';
const MAX_POSITIVE_ENTRIES = 150;
const NEGATIVE_TTL_MS = 60_000;

/**
 * Bounded LRU lookup cache with short negative-hit TTL, backed by `chrome.storage.session`
 * so entries survive MV3 service worker sleep without a keep-alive interval hack.
 */
export class LookupCache {
  private entries = new Map<string, CacheEntry>();
  private hydrated = false;
  private hydrateInFlight: Promise<void> | null = null;
  private persistTimer: ReturnType<typeof setTimeout> | null = null;

  private get sessionStorage(): chrome.storage.SessionStorageArea | null {
    try {
      return chrome?.storage?.session ?? null;
    } catch {
      return null;
    }
  }

  async ensureHydrated(): Promise<void> {
    if (this.hydrated) return;
    if (this.hydrateInFlight) {
      await this.hydrateInFlight;
      return;
    }
    const store = this.sessionStorage;
    if (!store) {
      this.hydrated = true;
      return;
    }
    this.hydrateInFlight = new Promise<void>((resolve) => {
      try {
        store.get(SESSION_KEY, (data) => {
          const saved = data?.[SESSION_KEY];
          if (Array.isArray(saved)) {
            const now = Date.now();
            for (const item of saved) {
              if (!Array.isArray(item) || item.length !== 2) continue;
              const [key, entry] = item as [string, CacheEntry];
              if (typeof key !== 'string' || !entry || !Array.isArray(entry.notes)) continue;
              if (entry.expiresAt > 0 && entry.expiresAt <= now) continue;
              this.entries.set(key, entry);
            }
          }
          this.hydrated = true;
          resolve();
        });
      } catch {
        this.hydrated = true;
        resolve();
      }
    }).finally(() => {
      this.hydrateInFlight = null;
    });
    await this.hydrateInFlight;
  }

  get(key: string): NoteDef[] | undefined {
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt > 0 && entry.expiresAt <= Date.now()) {
      this.entries.delete(key);
      this.schedulePersist();
      return undefined;
    }
    // Refresh recency.
    this.entries.delete(key);
    this.entries.set(key, entry);
    return entry.notes;
  }

  set(key: string, notes: NoteDef[]): void {
    const isNegative = notes.length === 0;
    const entry: CacheEntry = {
      notes,
      expiresAt: isNegative ? Date.now() + NEGATIVE_TTL_MS : 0,
    };
    this.entries.delete(key);
    this.entries.set(key, entry);
    while (this.entries.size > MAX_POSITIVE_ENTRIES) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
    this.schedulePersist();
  }

  clear(): void {
    this.entries.clear();
    if (this.persistTimer !== null) {
      clearTimeout(this.persistTimer);
      this.persistTimer = null;
    }
    const store = this.sessionStorage;
    if (store) {
      try {
        void store.remove(SESSION_KEY);
      } catch {
        // Ignore session storage unavailability.
      }
    }
  }

  private schedulePersist(): void {
    const store = this.sessionStorage;
    if (!store) return;
    if (this.persistTimer !== null) clearTimeout(this.persistTimer);
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      const now = Date.now();
      const serializable: Array<[string, CacheEntry]> = [];
      for (const [k, v] of this.entries) {
        if (v.expiresAt > 0 && v.expiresAt <= now) continue;
        serializable.push([k, v]);
      }
      try {
        void store.set({ [SESSION_KEY]: serializable });
      } catch {
        // Ignore session storage quota/availability errors.
      }
    }, 150);
  }
}
