import { container } from "./container.js";
import { Database } from "./database.js";

import type { IDatabase } from "./idatabase.js";

const databaseToken = container.registerFactory({
    label: "Database",
    factory: () => new Database(),
    deps: {},
});

export const configToken = container.registerValue({
    label: "AppConfig",
    value: { apiUrl: "https://api.example.com", timeout: 5000 },
});

class MockDatabase implements IDatabase {
    query(sql: string, params: Array<unknown>): Promise<unknown> {
        /* ... */
        return Promise.resolve();
    }

    connect(): Promise<void> {
        console.log("connected");
        return Promise.resolve();
    }

    disconnect(): Promise<void> {
        console.log("disconnected");
        return Promise.resolve();
    }
}

// Override a registered factory service
container.overrideFactory({
    token: databaseToken,
    factory: () => {
        // Return a mock database for testing
        return new MockDatabase();
    },
    deps: {},
});

// Override a registered value
container.overrideValue({
    token: configToken,
    value: { apiUrl: "http://localhost:9999", timeout: 100 },
});
