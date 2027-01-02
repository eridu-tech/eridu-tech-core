import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import {
    KyselyOtpAdapter,
    kyselyOtpProvider,
} from "@/otp/impl/adapters/kysely-otp-adapter/_module-exports.js";
import { createOtpAdapterCreateSettings } from "@/otp/impl/test-utilities/_module-exports.js";

import type { KyselyOtpTables } from "@/otp/impl/adapters/kysely-otp-adapter/_module-exports.js";

describe("function: kyselyOtpProvider", { tags: ["Memory", "Impl", "Otp"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should register and resolve a Kysely otp adapter", async () => {
        const sqlite = new Sqlite(":memory:");
        const database = new Kysely<KyselyOtpTables>({
            dialect: new SqliteDialect({
                database: sqlite,
            }),
        });
        const databaseToken = container.registerValue({
            label: "kysely",
            value: database,
        });
        const { kyselyOtp } = container.registerProvider(
            kyselyOtpProvider({
                database: databaseToken,
            }),
        );

        await container.init();

        const adapter = container.resolveOrFail(kyselyOtp);
        const settings = createOtpAdapterCreateSettings();
        await adapter.create(settings);

        expect(adapter).toBeInstanceOf(KyselyOtpAdapter);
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
