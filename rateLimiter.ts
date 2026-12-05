export interface Clock {
  now(): number;
}

interface Bucket {
  tokens: number;
  updatedAt: number;
  lastSeen: number; // timestamp of last request for eviction
}

export class RateLimiter {
  private buckets = new Map<string, Bucket>();
  // Eviction parameters
  private readonly idleMs = 60_000; // 1 minute of inactivity -> safe to drop

  constructor(
    private capacity = 20,
    private refillPerSec = 5,
    private clock: Clock = { now: () => Date.now() }
  ) {}

  /** Return current number of tracked client buckets */
  get trackedKeys(): number {
    return this.buckets.size;
  }

  /** Clean up buckets that have been idle longer than idleMs */
  private evictIdle(): void {
    const now = this.clock.now();
    for (const [key, bucket] of this.buckets) {
      if (now - bucket.lastSeen > this.idleMs) {
        this.buckets.delete(key);
      }
    }
  }

  allow(key: string): boolean {
    // First, purge stale entries to bound memory usage
    this.evictIdle();

    const now = this.clock.now();
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = { tokens: this.capacity, updatedAt: now, lastSeen: now };
      this.buckets.set(key, bucket);
    } else {
      bucket.lastSeen = now; // update activity timestamp
    }
    const elapsedSec = (now - bucket.updatedAt) / 1000;
    bucket.tokens = Math.min(this.capacity, bucket.tokens + elapsedSec * this.refillPerSec);
    bucket.updatedAt = now;
    if (bucket.tokens >= 1) {
      bucket.tokens -= 1;
      return true;
    }
    return false;
  }
}
