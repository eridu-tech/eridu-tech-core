import { container } from "./container.js";
import { Database } from "./database.js";
import { UserProvider } from "./user-provider.js";

const databaseToken = container.registerFactory({
    label: "Database",
    factory: () => new Database(),
});

// `UserProvider` service requires `databaseToken` dependency
export const userProviderToken = container.registerFactory({
    label: "UserProvider",
    deps: { db: databaseToken },
    factory: ({ db }) => new UserProvider(db),
});
