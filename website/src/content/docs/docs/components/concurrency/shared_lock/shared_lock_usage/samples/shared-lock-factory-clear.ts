import { sharedLockFactory } from "./shared-lock-factory-initial-config.js";

// Removes every shared-lock entry managed by the factory's adapter.
await sharedLockFactory.clear();
