// oxlint-disable-next-line @typescript-eslint/no-unused-vars
import type { IOtt } from "@/ott/contracts/ott.contract.js";

/**
 * Snapshot of a stored ott state.
 */
export type IOttAdapterState = {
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
 * Settings for creating an ott through {@link IOttAdapter.create}.
 */
export type OttAdapterCreateSettings = {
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
 * Settings for verifying an ott through {@link IOttAdapter.verify}.
 */
export type OttAdapterVerifySettings = {
    /**
     * Recipient the code was issued to.
     */
    recipient: string;

    /**
     * Purpose the code was issued for.
     */
    purpose: string;

    /**
     * Code hash to verify against the stored ott.
     */
    codeHash: string;
};

/**
 * Low-level storage contract for one-time passwords.
 *
 * Otts are keyed by recipient and purpose and receive the code hash from the
 * caller. Prefer {@link IOtt} for issuing and verifying codes.
 */
export type IOttAdapter = {
    /**
     * Creates and stores the ott for the configured recipient and purpose,
     * replacing any existing ott for the same pair.
     *
     * @param settings - Recipient, purpose, code hash, and limits of the ott.
     * @returns The created ott state.
     */
    create(settings: OttAdapterCreateSettings): Promise<IOttAdapterState>;

    /**
     * Verifies `codeHash` against the stored ott atomically. A matching code
     * hash marks the ott as consumed. A non matching code hash increments
     * `attempts` while the limit is not reached. Expiration is enforced by
     * {@link IOtt}.
     *
     * @param settings - Recipient, purpose, and code hash to verify.
     * @returns The ott state after the attempt, or `null` when no usable ott
     * exists for the recipient and purpose because it is missing or was already
     * consumed.
     */
    verify(settings: OttAdapterVerifySettings): Promise<IOttAdapterState | null>;
};
