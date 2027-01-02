import { vi } from "vite-plus/test";

import {
    OTP_STATE,
    OtpVerifyMaxAttemptError,
    OtpVerifyMismatchError,
    OtpVerifyMissingError,
} from "@/otp/contracts/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

import type { IOtp } from "@/otp/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { ExpectStatic, SuiteAPI, TestAPI, beforeEach } from "vite-plus/test";

/**
 * Settings used by {@link otpTestSuite} to register the shared `vitest` tests
 * for a custom {@link IOtp} implementation.
 */
export type OtpTestSuiteSettings = {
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
     * Hook registration function used to prepare the otp instance before every
     * test.
     */
    beforeEach: typeof beforeEach;

    /**
     * Creates a fresh otp instance before every test.
     */
    createOtp: () => Promisable<IOtp>;
};

const RECIPIENT = "recipient";
const PURPOSE = "purpose";

function toWrongCode(code: string): string {
    return code === "000000" ? "111111" : "000000";
}

/**
 * The `otpTestSuite` function simplifies the process of testing your custom
 * implementation of {@link IOtp | `IOtp`}.
 */
export function otpTestSuite(settings: OtpTestSuiteSettings): void {
    const { expect, test, createOtp, describe, beforeEach: beforeEach_ } = settings;
    let otp: IOtp;
    beforeEach_(async () => {
        otp = await createOtp();
    });

    describe("IOtp tests:", () => {
        describe("method: create", () => {
            test("Should return the generated code and its ttl", async () => {
                const result = await otp.create({ recipient: RECIPIENT, purpose: PURPOSE });

                expect(result.code).toEqual(expect.any(String));
                expect(result.code).not.toBe("");
                expect(result.ttl).toBeInstanceOf(TimeSpan);
            });
        });
        describe("method: verify", () => {
            test("Should return a success state when the code matches", async () => {
                const { code } = await otp.create({ recipient: RECIPIENT, purpose: PURPOSE });

                const state = await otp.verify({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code,
                });

                expect(state).toEqual({
                    type: OTP_STATE.SUCCESS,
                });
            });
            test("Should return a missing state when no otp is stored", async () => {
                const state = await otp.verify({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code: "123456",
                });

                expect(state).toEqual({
                    type: OTP_STATE.MISSING,
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                });
            });
            test("Should return a missing state when the otp was already consumed", async () => {
                const { code } = await otp.create({ recipient: RECIPIENT, purpose: PURPOSE });
                await otp.verify({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code,
                });

                const state = await otp.verify({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code,
                });

                expect(state).toEqual({
                    type: OTP_STATE.MISSING,
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                });
            });
            test("Should return a mismatch state when the code does not match", async () => {
                const { code } = await otp.create({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    maxAttempt: 3,
                });

                const state = await otp.verify({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code: toWrongCode(code),
                });

                expect(state).toEqual({
                    type: OTP_STATE.MISMATCH,
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    attempts: 1,
                    maxAttempt: 3,
                });
            });
            test("Should return a max attempt state when the failed attempt limit is reached", async () => {
                const { code } = await otp.create({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    maxAttempt: 1,
                });
                await otp.verify({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code: toWrongCode(code),
                });

                const state = await otp.verify({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code,
                });

                expect(state).toEqual({
                    type: OTP_STATE.MAX_ATTEMPT,
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    attempts: 1,
                    maxAttempt: 1,
                });
            });
            test("Should verify only the otp of the recipient and purpose", async () => {
                const { code } = await otp.create({ recipient: RECIPIENT, purpose: PURPOSE });

                expect(
                    await otp.verify({
                        recipient: "other-recipient",
                        purpose: PURPOSE,
                        code,
                    }),
                ).toEqual({
                    type: OTP_STATE.MISSING,
                    recipient: "other-recipient",
                    purpose: PURPOSE,
                });
                expect(
                    await otp.verify({
                        recipient: RECIPIENT,
                        purpose: "other-purpose",
                        code,
                    }),
                ).toEqual({
                    type: OTP_STATE.MISSING,
                    recipient: RECIPIENT,
                    purpose: "other-purpose",
                });
            });
        });
        describe("method: verifyOrFail", () => {
            test("Should resolve when the code matches", async () => {
                const { code } = await otp.create({ recipient: RECIPIENT, purpose: PURPOSE });

                const promise = otp.verifyOrFail({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code,
                });

                await expect(promise).resolves.toBeUndefined();
            });
            test("Should throw OtpVerifyMissingError when no otp is stored", async () => {
                const promise = otp.verifyOrFail({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code: "123456",
                });

                await expect(promise).rejects.toThrow(OtpVerifyMissingError);
                await expect(promise).rejects.toMatchObject({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                });
            });
            test("Should throw OtpVerifyMaxAttemptError when the failed attempt limit is reached", async () => {
                const { code } = await otp.create({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    maxAttempt: 1,
                });
                await otp.verify({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code: toWrongCode(code),
                });

                const promise = otp.verifyOrFail({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code,
                });

                await expect(promise).rejects.toThrow(OtpVerifyMaxAttemptError);
                await expect(promise).rejects.toMatchObject({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    attempt: 1,
                    maxAttempt: 1,
                });
            });
            test("Should throw OtpVerifyMismatchError when the code does not match", async () => {
                const { code } = await otp.create({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    maxAttempt: 3,
                });

                const promise = otp.verifyOrFail({
                    recipient: RECIPIENT,
                    purpose: PURPOSE,
                    code: toWrongCode(code),
                });

                await expect(promise).rejects.toThrow(OtpVerifyMismatchError);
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
                const { code } = await otp.create({ recipient: RECIPIENT, purpose: PURPOSE });
                const callback = vi.fn<() => string>(() => "value");

                const result = await otp.runOrFail(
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
                const { code } = await otp.create({ recipient: RECIPIENT, purpose: PURPOSE });
                const callback = vi.fn<() => string>(() => "value");

                const promise = otp.runOrFail(
                    {
                        recipient: RECIPIENT,
                        purpose: PURPOSE,
                        code: toWrongCode(code),
                    },
                    callback,
                );

                await expect(promise).rejects.toThrow(OtpVerifyMismatchError);
                expect(callback).not.toHaveBeenCalled();
            });
        });
    });
}
