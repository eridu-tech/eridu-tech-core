import { container } from "./container.js";
import { Database } from "./database.js";

const databaseToken = container.registerFactory({
    label: "Database",
    factory: () => new Database(),
});

// An alternative token for the same database service
export const DATABASE_ALIAS = container.alias("Alias for the database service", databaseToken);
