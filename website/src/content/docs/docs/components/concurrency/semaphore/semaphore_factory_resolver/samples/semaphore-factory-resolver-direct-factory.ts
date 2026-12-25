import { semaphoreFactoryResolver } from "./semaphore-factory-resolver-initial-config.js";

// The resolver is used directly as a factory and delegates to its default adapter
await semaphoreFactoryResolver
    .create("shared-resource", {
        limit: 2,
    })
    .runOrFail(async () => {
        // code to run
    });
