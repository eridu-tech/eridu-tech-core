import { vi } from "vite-plus/test";

import {
    OTT_STATE,
    OttVerifyMaxAttemptError,
    OttVerifyMismatchError,
    OttVerifyMissingError,
} from "@/ott/contracts/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

import type { IOtt } from "@/ott/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { ExpectStatic, SuiteAPI, TestAPI, beforeEach } from "vite-plus/test";

/**
 * Settings used by {@link ottTestSuite} to register the shared `vitest` tests
 * for a custom {@link IOtt} implementation.
 */
export type OttTestSuiteSettings = {
    /**
     * Assertion function used by the generated tests.
     */
    expect: ExpectStatic;

    /**
     * Test registration function used to declare individual test cases.
     */
    test: TestAPI;

    /**
     * Suite registration function used to group related test cases.
     */
    describe: SuiteAPI;

    /**
     * Hook registration function used to prepare the ott instance before every
     * test.
     */
    beforeEach: typeof beforeEach;

    /**
     * Creates a fresh ott instance before every test.
     */
    createOtt: () => Promisable<IOtt>;
};

const RECIPIENT = "recipient";
const PURPOSE = "purpose";

function toWrongCode(code: string): string {
    return code === "000000" ? "111111" : "000000";
}

/**
 * The `ottTestSuite` function simplifies the process of testing your custom
 * implementation of {@link IOtt | `IOtt`}.
 */
export function ottTestSuite(settings: OttTestSuiteSettings): void {
    const { expect, test, createOtt, describe, beforeEach: beforeEach_ } = settings;
    let ott: IOtt;
    beforeEach_(async () => {
        ott = await createOtt();
    });

    describe("IOtt tests:", () => {
        describe("method: create", () => {
            test("Should return the generated code and its ttl", async () => {
                const result = await ott.create({ recipient: RECIPIENT, purpose: PURPOSE });

                expect(result.code).toEqual(expect.any(String));
                expect(result.code).not.toBe("");
                expect(result.ttl).toBeInstanceOf(TimeSpan);
            });
        });
        describe("method: verify", () => {
            test("Should return a success state when the code matches", async () => {
                const { code } = await ott.create({ recipient: RECIPIENT, purpose: PURPOSE });

                const state = await ott.verify({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code,
                });

                expect(state).toEqual({
                    type: OTT_STATE.SUCCESS,
                });
            });
            test("Should return a missing state when no ott is stored", async () => {
                const state = await ott.verify({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code: "123456",
                });

                expect(state).toEqual({
                    type: OTT_STATE.MISSING,
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                });
            });
            test("Should return a missing state when the ott was already consumed", async () => {
                const { code } = await ott.create({ recipient: RECIPIENT, purpose: PURPOSE });
                await ott.verify({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code,
                });

                const state = await ott.verify({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code,
                });

                expect(state).toEqual({
                    type: OTT_STATE.MISSING,
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                });
            });
            test("Should return a mismatch state when the code does not match", async () => {
                const { code } = await ott.create({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    maxAttempt: 3,
                });

                const state = await ott.verify({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code: toWrongCode(code),
                });

                expect(state).toEqual({
                    type: OTT_STATE.MISMATCH,
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    attempts: 1,
                    maxAttempt: 3,
                });
            });
            test("Should return a max attempt state when the failed attempt limit is reached", async () => {
                const { code } = await ott.create({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    maxAttempt: 1,
                });
                await ott.verify({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code: toWrongCode(code),
                });

                const state = await ott.verify({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code,
                });

                expect(state).toEqual({
                    type: OTT_STATE.MAX_ATTEMPT,
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    attempts: 1,
                    maxAttempt: 1,
                });
            });
            test("Should verify only the ott of the recipient and purpose", async () => {
                const { code } = await ott.create({ recipient: RECIPIENT, purpose: PURPOSE });

                expect(
                    await ott.verify({
                        recipient: "other-recipient",
                        purpose: PURPOSE,
                        code,
                    }),
                ).toEqual({
                    type: OTT_STATE.MISSING,
                    recipient: "other-recipient",
                    purpose: PURPOSE,
                });
                expect(
                    await ott.verify({
                        recipient: RECIPIENT,
                        purpose: "other-purpose",
                        code,
                    }),
                ).toEqual({
                    type: OTT_STATE.MISSING,
                    recipient: RECIPIENT,
                    purpose: "other-purpose",
                });
            });
        });
        describe("method: verifyOrFail", () => {
            test("Should resolve when the code matches", async () => {
                const { code } = await ott.create({ recipient: RECIPIENT, purpose: PURPOSE });

                const promise = ott.verifyOrFail({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code,
                });

                await expect(promise).resolves.toBeUndefined();
            });
            test("Should throw OttVerifyMissingError when no ott is stored", async () => {
                const promise = ott.verifyOrFail({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code: "123456",
                });

                await expect(promise).rejects.toThrow(OttVerifyMissingError);
                await expect(promise).rejects.toMatchObject({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                });
            });
            test("Should throw OttVerifyMaxAttemptError when the failed attempt limit is reached", async () => {
                const { code } = await ott.create({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    maxAttempt: 1,
                });
                await ott.verify({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code: toWrongCode(code),
                });

                const promise = ott.verifyOrFail({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code,
                });

                await expect(promise).rejects.toThrow(OttVerifyMaxAttemptError);
                await expect(promise).rejects.toMatchObject({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    attempt: 1,
                    maxAttempt: 1,
                });
            });
            test("Should throw OttVerifyMismatchError when the code does not match", async () => {
                const { code } = await ott.create({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    maxAttempt: 3,
                });

                const promise = ott.verifyOrFail({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code: toWrongCode(code),
                });

                await expect(promise).rejects.toThrow(OttVerifyMismatchError);
                await expect(promise).rejects.toMatchObject({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    attempt: 1,
                    maxAttempt: 3,
                });
            });
        });
        describe("method: runOrFail", () => {
            test("Should return the callback value when the code matches", async () => {
                const { code } = await ott.create({ recipient: RECIPIENT, purpose: PURPOSE });
                const callback = vi.fn<() => string>(() => "value");

                const result = await ott.runOrFail(
                    {
                        recipient: RECIPIENT,
                        purpose: PURPOSE,
                        code,
                    },
                    callback,
                );

                expect(result).toBe("value");
                expect(callback).toHaveBeenCalledOnce();
            });
            test("Should not call the callback when the code does not match", async () => {
                const { code } = await ott.create({ recipient: RECIPIENT, purpose: PURPOSE });
                const callback = vi.fn<() => string>(() => "value");

                const promise = ott.runOrFail(
                    {
                        recipient: RECIPIENT,
                        purpose: PURPOSE,
                        code: toWrongCode(code),
                    },
                    callback,
                );

                await expect(promise).rejects.toThrow(OttVerifyMismatchError);
                expect(callback).not.toHaveBeenCalled();
            });
        });
    });
}
