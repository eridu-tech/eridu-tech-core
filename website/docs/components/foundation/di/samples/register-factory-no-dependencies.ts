import { container } from "./container.js";
import { Database } from "./database.js";

// The database service requires no dependencies
export const databaseToken = container.registerFactory({
    label: "Database",
    deps: {}, // No dependencies
    factory: () => new Database(),
});
