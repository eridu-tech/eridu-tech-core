import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { OTT_STATE, OttVerifyExpiredError } from "@/ott/contracts/_module-exports.js";
import { MemoryOttAdapter } from "@/ott/impl/adapters/memory-ott-adapter/_module-exports.js";
import { Ott, NbrCodeGenerator } from "@/ott/impl/core/_module-exports.js";
import { ottTestSuite } from "@/ott/impl/test-utilities/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

const SECRET = "secret";
const CODE = "123456";
const CODE_HASH = "not-the-code-hash";
const RECIPIENT = "recipient";
const PURPOSE = "purpose";

describe("class: Ott", { tags: ["Memory", "Core", "Impl", "Ott"] }, () => {
    let adapter: MemoryOttAdapter;
    let codeGenerator: NbrCodeGenerator;
    let ott: Ott;

    beforeEach(() => {
        adapter = new MemoryOttAdapter();
        codeGenerator = new NbrCodeGenerator({ secret: SECRET });
        ott = new Ott({ adapter, codeGenerator });
    });

    ottTestSuite({
        createOtt: () => ott,
        beforeEach,
        describe,
        expect,
        test,
    });

    describe("setting: ttl", () => {
        test("Should return the default ttl when not configured", async () => {
            const result = await ott.create({ recipient: RECIPIENT, purpose: PURPOSE });

            expect(result.ttl.equals(TimeSpan.fromMinutes(5))).toBe(true);
        });
        test("Should return the configured ttl", async () => {
            ott = new Ott({
                adapter,
                codeGenerator,
                ttl: TimeSpan.fromMinutes(10),
            });

            const result = await ott.create({ recipient: RECIPIENT, purpose: PURPOSE });

            expect(result.ttl.equals(TimeSpan.fromMinutes(10))).toBe(true);
        });
    });

    describe("setting: codeGenerator", () => {
        test("Should await a code generator that generates codes asynchronously", async () => {
            ott = new Ott({
                adapter,
                codeGenerator: {
                    generate: () => Promise.resolve(CODE),
                    hash: (code) => Promise.resolve(code),
                },
            });

            const result = await ott.create({ recipient: RECIPIENT, purpose: PURPOSE });

            expect(result.code).toBe(CODE);
        });
    });

    describe("setting: maxAttempt", () => {
        test("Should store the default maxAttempt when not configured", async () => {
            await ott.create({ recipient: RECIPIENT, purpose: PURPOSE });

            const state = await adapter.verify({
                recipient: RECIPIENT,
                purpose: PURPOSE,
                codeHash: CODE_HASH,
            });

            expect(state?.maxAttempt).toBe(5);
        });
        test("Should store the configured default maxAttempt", async () => {
            ott = new Ott({
                adapter,
                codeGenerator,
                maxAttempt: 2,
            });

            await ott.create({ recipient: RECIPIENT, purpose: PURPOSE });

            const state = await adapter.verify({
                recipient: RECIPIENT,
                purpose: PURPOSE,
                codeHash: CODE_HASH,
            });

            expect(state?.maxAttempt).toBe(2);
        });
        test("Should store the maxAttempt from the create settings", async () => {
            await ott.create({ recipient: RECIPIENT, purpose: PURPOSE, maxAttempt: 7 });

            const state = await adapter.verify({
                recipient: RECIPIENT,
                purpose: PURPOSE,
                codeHash: CODE_HASH,
            });

            expect(state?.maxAttempt).toBe(7);
        });
    });

    describe("storing:", () => {
        test("Should store the hashed code", async () => {
            const { code } = await ott.create({ recipient: RECIPIENT, purpose: PURPOSE });

            const state = await adapter.verify({
                recipient: RECIPIENT,
                purpose: PURPOSE,
                codeHash: await codeGenerator.hash(code),
            });

            expect(state?.consumed).toBe(true);
        });
    });

    describe("method: create with fake timers", () => {
        beforeEach(() => {
            vi.useFakeTimers();
            vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
        });
        afterEach(() => {
            vi.useRealTimers();
        });

        test("Should store the expiration from the ttl", async () => {
            await ott.create({ recipient: RECIPIENT, purpose: PURPOSE });

            const state = await adapter.verify({
                recipient: RECIPIENT,
                purpose: PURPOSE,
                codeHash: CODE_HASH,
            });

            expect(state?.expiresAt).toEqual(new Date("2026-01-01T00:05:00.000Z"));
        });
    });

    describe("expired otts:", () => {
        let expiresAt: Date;

        beforeEach(async () => {
            expiresAt = new Date(Date.now() - 60_000);
            await adapter.create({
                recipient: RECIPIENT,
                purpose: PURPOSE,
                codeHash: await codeGenerator.hash(CODE),
                maxAttempt: 3,
                expiresAt,
            });
        });

        test("Should return an expired state when verifying", async () => {
            const state = await ott.verify({
                recipient: RECIPIENT,
                purpose: PURPOSE,
                code: CODE,
            });

            expect(state).toEqual({
                type: OTT_STATE.EXPIRED,
                recipient: RECIPIENT,
                purpose: PURPOSE,
                attempts: 0,
                maxAttempt: 3,
                expiresAt,
            });
        });
        test("Should throw OttVerifyExpiredError during verifyOrFail", async () => {
            const promise = ott.verifyOrFail({
                recipient: RECIPIENT,
                purpose: PURPOSE,
                code: CODE,
            });

            await expect(promise).rejects.toThrow(OttVerifyExpiredError);
            await expect(promise).rejects.toMatchObject({
                recipient: RECIPIENT,
                purpose: PURPOSE,
                attempt: 0,
                maxAttempt: 3,
                expiresAt,
            });
        });
    });
});
