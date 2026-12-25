import { memorySharedLockAdapter } from "./memory-shared-lock-adapter.js";

// Removes every key that starts with the literal prefix.
await memorySharedLockAdapter.removeByPrefix("tenant-a:");

// An empty prefix removes every key.
await memorySharedLockAdapter.removeByPrefix("");
