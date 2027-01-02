// oxlint-disable-next-line @typescript-eslint/no-unused-vars
import type { IOtp } from "@/otp/contracts/otp.contract.js";

/**
 * Snapshot of a stored otp state.
 */
export type IOtpAdapterState = {
    /**
     * Recipient the code was issued to.
     */
    recipient?: string;

    /**
     * Purpose the code was issued for.
     */
    purpose?: string;

    /**
     * Whether the code was already consumed by a successful verification.
     */
    consumed: boolean;

    /**
     * Verification attempts that failed.
     */
    attempts?: number;

    /**
     * Maximum number of failed attempts allowed.
     */
    maxAttempt?: number;

    /**
     * When the code expires.
     */
    expiresAt?: Date;
};

/**
 * Settings for creating an otp through {@link IOtpAdapter.create}.
 */
export type OtpAdapterCreateSettings = {
    /**
     * Recipient the code is issued to.
     */
    recipient: string;

    /**
     * Purpose the code is issued for.
     */
    purpose: string;

    /**
     * Code hash to store for verification.
     */
    codeHash: string;

    /**
     * Maximum number of failed verification attempts allowed for the code.
     */
    maxAttempt: number;

    /**
     * When the code expires.
     */
    expiresAt: Date;
};

/**
 * Settings for verifying an otp through {@link IOtpAdapter.verify}.
 */
export type OtpAdapterVerifySettings = {
    /**
     * Recipient the code was issued to.
     */
    recipient: string;

    /**
     * Purpose the code was issued for.
     */
    purpose: string;

    /**
     * Code hash to verify against the stored otp.
     */
    codeHash: string;
};

/**
 * Low-level storage contract for one-time passwords.
 *
 * Otps are keyed by recipient and purpose and receive the code hash from the
 * caller. Prefer {@link IOtp} for issuing and verifying codes.
 */
export type IOtpAdapter = {
    /**
     * Creates and stores the otp for the configured recipient and purpose,
     * replacing any existing otp for the same pair.
     *
     * @param settings - Recipient, purpose, code hash, and limits of the otp.
     * @returns The created otp state.
     */
    create(settings: OtpAdapterCreateSettings): Promise<IOtpAdapterState>;

    /**
     * Verifies `codeHash` against the stored otp atomically. A matching code
     * hash marks the otp as consumed. A non matching code hash increments
     * `attempts` while the limit is not reached. Expiration is enforced by
     * {@link IOtp}.
     *
     * @param settings - Recipient, purpose, and code hash to verify.
     * @returns The otp state after the attempt, or `null` when no usable otp
     * exists for the recipient and purpose because it is missing or was already
     * consumed.
     */
    verify(settings: OtpAdapterVerifySettings): Promise<IOtpAdapterState | null>;
};
