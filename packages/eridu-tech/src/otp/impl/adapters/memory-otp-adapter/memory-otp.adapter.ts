import type {
    IOtpAdapter,
    IOtpAdapterState,
    OtpAdapterCreateSettings,
    OtpAdapterVerifySettings,
} from "@/otp/contracts/_module-exports.js";
import type { IAsyncDeinitizable, IAsyncPrunable } from "@/utilities/contracts/_module-exports.js";

/**
 * A one-time password entry stored in the memory adapter.
 */
export type MemoryOtpEntryData = {
    /**
     * Recipient the code was issued to.
     */
    recipient: string;

    /**
     * Purpose the code was issued for.
     */
    purpose: string;

    /**
     * The code hash.
     */
    codeHash: string;

    /**
     * Whether the code was already consumed.
     */
    consumed: boolean;

    /**
     * Number of failed verification attempts recorded for the code.
     */
    attempts: number;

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
 * In-memory {@link IOtpAdapter | `IOtpAdapter`} backed by a `Map`.
 *
 * Useful for tests and local workflows. `deInit()` clears all entries and
 * `removeAllExpired()` removes only expired entries.
 */
export class MemoryOtpAdapter implements IOtpAdapter, IAsyncDeinitizable, IAsyncPrunable {
    readonly #map: Map<string, MemoryOtpEntryData>;

    /**
     * @param map - Optional `Map` used to store entries; defaults to a new
     * `Map`.
     */
    constructor(map = new Map<string, MemoryOtpEntryData>()) {
        this.#map = map;
    }

    static #toKey(recipient: string, purpose: string): string {
        return `${encodeURIComponent(recipient)}:${encodeURIComponent(purpose)}`;
    }

    static #toOtpAdapterState(entry: MemoryOtpEntryData): IOtpAdapterState {
        return {
            recipient: entry.recipient,
            purpose: entry.purpose,
            consumed: entry.consumed,
            attempts: entry.attempts,
            maxAttempt: entry.maxAttempt,
            expiresAt: entry.expiresAt,
        };
    }

    /**
     * Removes all in-memory one-time password data.
     */
    deInit(): Promise<void> {
        this.#map.clear();
        return Promise.resolve();
    }

    /**
     * Removes all expired in-memory one-time passwords.
     */
    removeAllExpired(): Promise<void> {
        const now = Date.now();
        for (const [key, entry] of this.#map) {
            if (entry.expiresAt.getTime() > now) {
                continue;
            }

            this.#map.delete(key);
        }
        return Promise.resolve();
    }

    create(settings: OtpAdapterCreateSettings): Promise<IOtpAdapterState> {
        const entry: MemoryOtpEntryData = {
            recipient: settings.recipient,
            purpose: settings.purpose,
            codeHash: settings.codeHash,
            consumed: false,
            attempts: 0,
            maxAttempt: settings.maxAttempt,
            expiresAt: settings.expiresAt,
        };
        this.#map.set(MemoryOtpAdapter.#toKey(entry.recipient, entry.purpose), entry);
        return Promise.resolve(MemoryOtpAdapter.#toOtpAdapterState(entry));
    }

    verify(settings: OtpAdapterVerifySettings): Promise<IOtpAdapterState | null> {
        const entry = this.#map.get(MemoryOtpAdapter.#toKey(settings.recipient, settings.purpose));
        if (entry === undefined || entry.consumed) {
            return Promise.resolve(null);
        }
        if (entry.attempts < entry.maxAttempt) {
            if (entry.codeHash === settings.codeHash) {
                entry.consumed = true;
            } else {
                entry.attempts += 1;
            }
        }
        return Promise.resolve(MemoryOtpAdapter.#toOtpAdapterState(entry));
    }
}
