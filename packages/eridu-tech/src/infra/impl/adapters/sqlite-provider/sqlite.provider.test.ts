import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { sqliteProvider } from "@/infra/impl/adapters/sqlite-provider/_module-exports.js";

describe("function: sqliteProvider", { tags: ["Memory", "Implementations"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should resolve a working in-memory database", async () => {
        const { sqlite } = container.registerProvider(sqliteProvider({ filename: ":memory:" }));

        await container.init();

        const database = container.resolveOrFail(sqlite);

        expect(database.prepare("SELECT 1 AS value").get()).toEqual({
            value: 1,
        });

        await container.deInit();
    });
});
