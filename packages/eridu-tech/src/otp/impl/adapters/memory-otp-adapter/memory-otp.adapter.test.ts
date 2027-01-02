import { beforeEach, describe, expect, test } from "vite-plus/test";

import { MemoryOtpAdapter } from "@/otp/impl/adapters/memory-otp-adapter/_module-exports.js";
import {
    createOtpAdapterCreateSettings,
    otpAdapterTestSuite,
} from "@/otp/impl/test-utilities/_module-exports.js";

describe("class: MemoryOtpAdapter", { tags: ["Memory", "Adapters", "Impl", "Otp"] }, () => {
    let adapter: MemoryOtpAdapter;

    beforeEach(() => {
        adapter = new MemoryOtpAdapter();
        return Promise.resolve();
    });

    otpAdapterTestSuite({
        createAdapter: () => adapter,
        test,
        beforeEach,
        expect,
        describe,
    });
    describe("method: deInit", () => {
        test("Should remove all otps", async () => {
            await adapter.create(createOtpAdapterCreateSettings());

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
        test("Should remove expired otps", async () => {
            await adapter.create(
                createOtpAdapterCreateSettings({
                    recipient: "expired",
                    expiresAt: new Date(Date.now() - 1000),
                }),
            );
            await adapter.create(
                createOtpAdapterCreateSettings({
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
