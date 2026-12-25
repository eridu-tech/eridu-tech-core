import { container } from "./container.js";
import { Database } from "./database.js";

export const databaseToken = container.registerFactory({
    label: "Database",
    deps: {},
    factory: () => new Database(),
    onAfterInit: async (db) => {
        // Runs when container.init() is called with the resolved instance
        await db.connect();
    },
    onBeforeDeInit: async (db) => {
        // Runs when container.deInit() is called with the resolved instance
        await db.disconnect();
    },
});
