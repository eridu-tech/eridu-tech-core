import { sharedLockFactoryResolver } from "./shared-lock-factory-resolver-initial-config.js";

// Delegates to the default adapter (memory)
await sharedLockFactoryResolver
    .create("shared-resource", {
        limit: 4,
    })
    .runWriterOrFail(async () => {
        // code to run
    });

// Removes every shared-lock entry managed by the default adapter
await sharedLockFactoryResolver.clear();
