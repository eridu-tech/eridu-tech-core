import { lockFactory } from "./lock-factory-initial-config.js";

// Removes every lock entry managed by the factory's adapter
await lockFactory.clear();
