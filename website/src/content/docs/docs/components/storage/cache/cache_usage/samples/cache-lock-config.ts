import { Cache } from "eridu-tech/cache";
import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";
import { LockFactory } from "eridu-tech/lock";
import { NoOpLockAdapter } from "eridu-tech/lock/no-op-lock-adapter";
import { TimeSpan } from "eridu-tech/time-span";

export const cache = new Cache({
    adapter: new MemoryCacheAdapter(),

    // Default TTL for the lock taken around function-valued getOrPut misses.
    // The default is 30 seconds; null means the lock never expires.
    defaultLockTtl: TimeSpan.fromSeconds(30),

    // Use a shared lock adapter, e.g. Redis, to serialize getOrPut misses
    // across processes. The default is a LockFactory backed by NoOpLockAdapter.
    lockFactory: new LockFactory({
        adapter: new NoOpLockAdapter(),
    }),
});
