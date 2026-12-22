import { container } from "./container.js";
import { Database } from "./database.js";

const databaseToken = container.registerFactory({
    label: "Database",
    factory: () => new Database(),
    deps: {},
});

container.onAfterInit({ db: databaseToken }, async ({ db }) => {
    // Runs when container.init() is called
    // The container resolves the tokens passed as deps before the hook runs
    await db.connect();
    console.log("Container initialized");
});

container.onBeforeDeInit({ db: databaseToken }, async ({ db }) => {
    // Runs when container.deInit() is called
    await db.disconnect();
    console.log("Container deinitialized");
});

// Trigger the lifecycle
await container.init();
// ... application runs ...
await container.deInit();
