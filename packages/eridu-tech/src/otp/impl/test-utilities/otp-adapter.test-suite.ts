import type { IOtpAdapter, OtpAdapterCreateSettings } from "@/otp/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { ExpectStatic, SuiteAPI, TestAPI, beforeEach } from "vite-plus/test";

/**
 * Settings used by {@link otpAdapterTestSuite} to register the shared `vitest`
 * tests for a custom {@link IOtpAdapter} implementation.
 */
export type OtpAdapterTestSuiteSettings = {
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
     * Hook registration function used to prepare the adapter before every test.
     */
    beforeEach: typeof beforeEach;

    /**
     * Creates a fresh adapter instance before every test.
     */
    createAdapter: () => Promisable<IOtpAdapter>;
};

/**
 * Creates {@link OtpAdapterCreateSettings} with test defaults.
 *
 * @param overrides - Fields to override on the defaults.
 */
export function createOtpAdapterCreateSettings(
    overrides: Partial<OtpAdapterCreateSettings> = {},
): OtpAdapterCreateSettings {
    return {
        recipient: "recipient",
        purpose: "purpose",
        codeHash: "123456",
        maxAttempt: 3,
        expiresAt: new Date(Date.now() + 60_000),
        ...overrides,
    };
}

/**
 * The `otpAdapterTestSuite` function simplifies the process of testing your
 * custom implementation of {@link IOtpAdapter | `IOtpAdapter`}.
 */
export function otpAdapterTestSuite(settings: OtpAdapterTestSuiteSettings): void {
    const { expect, test, createAdapter, describe, beforeEach: beforeEach_ } = settings;
    let adapter: IOtpAdapter;
    beforeEach_(async () => {
        adapter = await createAdapter();
    });

    describe("IOtpAdapter tests:", () => {
        describe("method: create", () => {
            test("Should store the otp and return its state", async () => {
                const settings_ = createOtpAdapterCreateSettings();

                const state = await adapter.create(settings_);

                expect(state).toEqual({
                    recipient: settings_.recipient,
                    purpose: settings_.purpose,
                    consumed: false,
                    attempts: 0,
                    maxAttempt: settings_.maxAttempt,
                    expiresAt: settings_.expiresAt,
                });
            });
            test("Should replace an existing otp", async () => {
                const settings_ = createOtpAdapterCreateSettings();
                await adapter.create(settings_);
                await adapter.verify({
                    recipient: settings_.recipient,
                    purpose: settings_.purpose,
                    codeHash: "000000",
                });

                const replacement = createOtpAdapterCreateSettings({
                    codeHash: "654321",
                    maxAttempt: 5,
                });
                const state = await adapter.create(replacement);

                expect(state).toEqual({
                    recipient: replacement.recipient,
                    purpose: replacement.purpose,
                    consumed: false,
                    attempts: 0,
                    maxAttempt: replacement.maxAttempt,
                    expiresAt: replacement.expiresAt,
                });
            });
        });
        describe("method: verify", () => {
            test("Should return null when the otp does not exist", async () => {
                expect(
                    await adapter.verify({
                        recipient: "recipient",
                        purpose: "purpose",
                        codeHash: "123456",
                    }),
                ).toBeNull();
            });
            test("Should consume the otp when the code matches", async () => {
                const settings_ = createOtpAdapterCreateSettings();
                await adapter.create(settings_);

                const state = await adapter.verify({
                    recipient: settings_.recipient,
                    purpose: settings_.purpose,
                    codeHash: settings_.codeHash,
                });

                expect(state).toEqual({
                    recipient: settings_.recipient,
                    purpose: settings_.purpose,
                    consumed: true,
                    attempts: 0,
                    maxAttempt: settings_.maxAttempt,
                    expiresAt: settings_.expiresAt,
                });
            });
            test("Should increment the attempts when the code does not match", async () => {
                const settings_ = createOtpAdapterCreateSettings();
                await adapter.create(settings_);

                const state = await adapter.verify({
                    recipient: settings_.recipient,
                    purpose: settings_.purpose,
                    codeHash: "000000",
                });

                expect(state).toEqual({
                    recipient: settings_.recipient,
                    purpose: settings_.purpose,
                    consumed: false,
                    attempts: 1,
                    maxAttempt: settings_.maxAttempt,
                    expiresAt: settings_.expiresAt,
                });
            });
            test("Should not increment the attempts when the code matches", async () => {
                const settings_ = createOtpAdapterCreateSettings();
                await adapter.create(settings_);
                await adapter.verify({
                    recipient: settings_.recipient,
                    purpose: settings_.purpose,
                    codeHash: "000000",
                });

                const state = await adapter.verify({
                    recipient: settings_.recipient,
                    purpose: settings_.purpose,
                    codeHash: settings_.codeHash,
                });

                expect(state?.attempts).toBe(1);
                expect(state?.consumed).toBe(true);
            });
            test("Should not increment the attempts past maxAttempt", async () => {
                const settings_ = createOtpAdapterCreateSettings({ maxAttempt: 1 });
                await adapter.create(settings_);
                await adapter.verify({
                    recipient: settings_.recipient,
                    purpose: settings_.purpose,
                    codeHash: "000000",
                });

                const state = await adapter.verify({
                    recipient: settings_.recipient,
                    purpose: settings_.purpose,
                    codeHash: "000000",
                });

                expect(state).toEqual({
                    recipient: settings_.recipient,
                    purpose: settings_.purpose,
                    consumed: false,
                    attempts: 1,
                    maxAttempt: 1,
                    expiresAt: settings_.expiresAt,
                });
            });
            test("Should not consume the otp when the attempts reached maxAttempt", async () => {
                const settings_ = createOtpAdapterCreateSettings({ maxAttempt: 1 });
                await adapter.create(settings_);
                await adapter.verify({
                    recipient: settings_.recipient,
                    purpose: settings_.purpose,
                    codeHash: "000000",
                });

                const state = await adapter.verify({
                    recipient: settings_.recipient,
                    purpose: settings_.purpose,
                    codeHash: settings_.codeHash,
                });

                expect(state?.consumed).toBe(false);
                expect(state?.attempts).toBe(1);
            });
            test("Should return null when the otp was consumed", async () => {
                const settings_ = createOtpAdapterCreateSettings();
                await adapter.create(settings_);
                await adapter.verify({
                    recipient: settings_.recipient,
                    purpose: settings_.purpose,
                    codeHash: settings_.codeHash,
                });

                expect(
                    await adapter.verify({
                        recipient: settings_.recipient,
                        purpose: settings_.purpose,
                        codeHash: settings_.codeHash,
                    }),
                ).toBeNull();
            });
            test("Should verify only the otp of the recipient and purpose", async () => {
                const settings_ = createOtpAdapterCreateSettings();
                await adapter.create(settings_);

                expect(
                    await adapter.verify({
                        recipient: "other-recipient",
                        purpose: settings_.purpose,
                        codeHash: settings_.codeHash,
                    }),
                ).toBeNull();
                expect(
                    await adapter.verify({
                        recipient: settings_.recipient,
                        purpose: "other-purpose",
                        codeHash: settings_.codeHash,
                    }),
                ).toBeNull();
            });
        });
    });
}
