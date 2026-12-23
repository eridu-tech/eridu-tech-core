/**
 * @module GenericPool
 */

import { callInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { IGenericPool } from "@/generic-pool/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Settings for a pool that always returns the same client.
 *
 * IMPORT_PATH: `"eridu-tech/generic-pool"`
 * @group Implementations
 */
export type NoOpPoolSettings<TClient = unknown> = {
    client: TClient;

    /**
     * Destroys a resource.
     */
    destroy(resource: TClient): Promisable<void>;
};

/**
 * A pool that gives every caller the same client and ignores releases.
 *
 * IMPORT_PATH: `"eridu-tech/generic-pool"`
 * @group Implementations
 */
export class NoOpPool<TClient> implements IGenericPool<TClient> {
    readonly #settings: NoOpPoolSettings<TClient>;

    constructor(settings: NoOpPoolSettings<TClient>) {
        this.#settings = settings;
    }

    runStream<TValue>(stream: AsyncIterable<TValue>, _client: TClient): ReadableStream<TValue> {
        return ReadableStream.from(stream);
    }

    acquireOrFail(): Promise<TClient> {
        return Promise.resolve(this.#settings.client);
    }

    release(_client: TClient): Promise<void> {
        return Promise.resolve();
    }

    async run<TReturn>(fn: Invocable<[client: TClient], Promisable<TReturn>>): Promise<TReturn> {
        return callInvocable(fn, this.#settings.client);
    }

    async close(): Promise<void> {
        return this.#settings.destroy(this.#settings.client);
    }
}
