// -----------------------------------------------------------------------------
// Minimal in-memory cache + in-flight request de-dupe.
//
// Scope decision: no TTL / invalidation here. This is a demo-scope SDK -
// a production version would add expiry and a way to force-refresh. Keeping
// it to "don't fetch the same thing twice in one session" keeps the code
// small and easy to reason about.
// -----------------------------------------------------------------------------

export class SimpleCache<T> {
  private store = new Map<string, T>();
  private inFlight = new Map<string, Promise<T>>();

  constructor(private enabled: boolean = true) {}

  get(key: string): T | undefined {
    if (!this.enabled) return undefined;
    return this.store.get(key);
  }

  set(key: string, value: T): void {
    if (!this.enabled) return;
    this.store.set(key, value);
  }

  /**
   * Wraps a fetcher so that concurrent calls for the same key share one
   * in-flight request, and completed results are served from cache.
   */
  async dedupe(key: string, fetcher: () => Promise<T>): Promise<T> {
    if (this.enabled) {
      const cached = this.store.get(key);
      if (cached !== undefined) return cached;

      const pending = this.inFlight.get(key);
      if (pending) return pending;
    }

    const promise = fetcher()
      .then((result) => {
        if (this.enabled) this.store.set(key, result);
        this.inFlight.delete(key);
        return result;
      })
      .catch((err) => {
        this.inFlight.delete(key);
        throw err;
      });

    if (this.enabled) this.inFlight.set(key, promise);
    return promise;
  }

  clear(): void {
    this.store.clear();
    this.inFlight.clear();
  }
}
