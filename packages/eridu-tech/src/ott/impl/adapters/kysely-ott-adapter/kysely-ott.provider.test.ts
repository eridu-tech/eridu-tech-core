import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import {
    KyselyOttAdapter,
    kyselyOttProvider,
} from "@/ott/impl/adapters/kysely-ott-adapter/_module-exports.js";
import { createOttAdapterCreateSettings } from "@/ott/impl/test-utilities/_module-exports.js";

import type { KyselyOttTables } from "@/ott/impl/adapters/kysely-ott-adapter/_module-exports.js";

describe("function: kyselyOttProvider", { tags: ["Memory", "Impl", "Ott"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should register and resolve a Kysely ott adapter", async () => {
        const sqlite = new Sqlite(":memory:");
        const database = new Kysely<KyselyOttTables>({
            dialect: new SqliteDialect({
                database: sqlite,
            }),
        });
        const databaseToken = container.registerValue({
            label: "kysely",
            value: database,
        });
        const { kyselyOtt } = container.registerProvider(
            kyselyOttProvider({
                database: databaseToken,
            }),
        );

        await container.init();

        const adapter = container.resolveOrFail(kyselyOtt);
        const settings = createOttAdapterCreateSettings();
        await adapter.create(settings);

        expect(adapter).toBeInstanceOf(KyselyOttAdapter);
        expect(
            await adapter.verify({
                recipient: settings.recipient,
                purpose: settings.purpose,
                codeHash: settings.codeHash,
            }),
        ).toEqual({
            recipient: settings.recipient,
            purpose: settings.purpose,
            consumed: true,
            attempts: 0,
            maxAttempt: settings.maxAttempt,
            expiresAt: settings.expiresAt,
        });

        await container.deInit();
        await database.destroy();
        sqlite.close();
    });
});
