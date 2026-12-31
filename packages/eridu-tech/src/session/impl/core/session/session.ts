import { UnableDecryptError } from "@/cipher/contracts/_module-exports.js";
import { SessionNotFoundError } from "@/session/contracts/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { resolveAsyncLazyable } from "@/utilities/impl/core/_module-exports.js";

import type { ICipher } from "@/cipher/contracts/_module-exports.js";
import type {
    ISession,
    ISessionAdapter,
    SessionData,
} from "@/session/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/time-span.contract.js";
import type { AsyncLazyable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Configuration for the {@link Session} class.
 */
export type SessionSettings = {
    /**
     * The session adapter that handles persistence.
     */
    adapter: ISessionAdapter;

    /**
     * Cipher used to encrypt the whole session object before persistence and
     * decrypt it when the session is loaded.
     */
    cipher?: ICipher;
};

/**
 * Core implementation of the session module.
 */
export class Session implements ISession {
    readonly #adapter: ISessionAdapter;
    readonly #cipher: ICipher | undefined;

    constructor(settings: SessionSettings) {
        this.#adapter = settings.adapter;
        this.#cipher = settings.cipher;
    }

    async put(id: string, data: SessionData, expiration: ITimeSpan): Promise<void> {
        const storedData = await this.#encrypt(data);
        await this.#adapter.put(id, storedData, TimeSpan.fromTimeSpan(expiration));
    }

    remove(id: string): Promise<void> {
        return this.#adapter.remove(id);
    }

    async get(id: string): Promise<SessionData | null> {
        const storedData = await this.#adapter.get(id);
        if (storedData === null) {
            return null;
        }
        return this.#decrypt(storedData);
    }

    async getOr(id: string, defaultValue: AsyncLazyable<SessionData>): Promise<SessionData> {
        const data = await this.get(id);
        if (data !== null) {
            return data;
        }
        return resolveAsyncLazyable(defaultValue);
    }

    async getOrFail(id: string): Promise<SessionData> {
        const data = await this.get(id);
        if (data === null) {
            throw SessionNotFoundError.create(id);
        }
        return data;
    }

    async exists(id: string): Promise<boolean> {
        return (await this.get(id)) !== null;
    }

    async missing(id: string): Promise<boolean> {
        return !(await this.exists(id));
    }

    async #encrypt(data: SessionData): Promise<SessionData | string> {
        if (this.#cipher === undefined) {
            return data;
        }
        return this.#cipher.encrypt(JSON.stringify(data));
    }

    async #decrypt(storedData: SessionData | string): Promise<SessionData> {
        if (typeof storedData !== "string" && this.#cipher === undefined) {
            return storedData;
        }
        if (typeof storedData !== "string") {
            throw UnableDecryptError.create("Session data is not encrypted");
        }
        if (this.#cipher === undefined) {
            throw UnableDecryptError.create("Session cipher is not configured");
        }
        const decryptedData = await this.#cipher.decrypt(storedData);
        return JSON.parse(decryptedData) as SessionData;
    }
}
