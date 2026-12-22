import { container } from "./container.js";
import { Database } from "./database.js";
import { UserProvider } from "./user-provider.js";

const databaseToken = container.registerFactory({
    label: "Database",
    factory: () => new Database(),
    deps: {},
});

container.registerFactory({
    label: "UserProvider",
    factory: ({ db }) => new UserProvider(db),
    deps: { db: databaseToken },
});

await container.init();
