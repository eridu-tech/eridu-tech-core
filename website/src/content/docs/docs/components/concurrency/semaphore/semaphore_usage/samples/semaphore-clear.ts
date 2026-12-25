import { semaphoreFactory } from "./semaphore-factory-initial-config.js";

// Removes every semaphore entry from the factory's adapter
await semaphoreFactory.clear();
