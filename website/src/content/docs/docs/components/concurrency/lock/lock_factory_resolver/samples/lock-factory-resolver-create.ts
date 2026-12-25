import { lockFactoryResolver } from "./lock-factory-resolver-initial-config.js";

await lockFactoryResolver.create("shared-resource").runOrFail(async () => {
    // code to run
});

// Removes every lock entry from the default adapter
await lockFactoryResolver.clear();
