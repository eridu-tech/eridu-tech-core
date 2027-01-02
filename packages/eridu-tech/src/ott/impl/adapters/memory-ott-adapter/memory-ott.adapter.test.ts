import { beforeEach, describe, expect, test } from "vite-plus/test";

import { MemoryOttAdapter } from "@/ott/impl/adapters/memory-ott-adapter/_module-exports.js";
import {
    createOttAdapterCreateSettings,
    ottAdapterTestSuite,
} from "@/ott/impl/test-utilities/_module-exports.js";

describe("class: MemoryOttAdapter", { tags: ["Memory", "Adapters", "Impl", "Ott"] }, () => {
    let adapter: MemoryOttAdapter;

    beforeEach(() => {
        adapter = new MemoryOttAdapter();
        return Promise.resolve();
    });

    ottAdapterTestSuite({
        createAdapter: () => adapter,
        test,
        beforeEach,
        expect,
        describe,
    });
    describe("method: deInit", () => {
        test("Should remove all otts", async () => {
            await adapter.create(createOttAdapterCreateSettings());

            await adapter.deInit();

            expect(
                await adapter.verify({
                    recipient: "recipient",
                    purpose: "purpose",
                    codeHash: "123456",
                }),
            ).toBeNull();
        });
    });
    describe("method: removeAllExpired", () => {
        test("Should remove expired otts", async () => {
            await adapter.create(
                createOttAdapterCreateSettings({
                    recipient: "expired",
                    expiresAt: new Date(Date.now() - 1000),
                }),
            );
            await adapter.create(
                createOttAdapterCreateSettings({
                    recipient: "live",
                    expiresAt: new Date(Date.now() + 60_000),
                }),
            );

            await adapter.removeAllExpired();

            expect(
                await adapter.verify({
                    recipient: "expired",
                    purpose: "purpose",
                    codeHash: "123456",
                }),
            ).toBeNull();
            expect(
                await adapter.verify({
                    recipient: "live",
                    purpose: "purpose",
                    codeHash: "123456",
                }),
            ).not.toBeNull();
        });
    });
});
