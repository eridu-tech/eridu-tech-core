/**
 * @module SharedLock
 */

import { v4 } from "uuid";

import { withPlugin } from "@/middleware/implementations/_module-exports.js";
import { NoOpSerde } from "@/serde/implementations/adapters/no-op-serde/_module-exports.js";
import { handleUnexpectedSharedLockAdapterError } from "@/shared-lock/implementations/derivables/shared-lock-factory/handle-unexpected-shared-lock-adapter-error.js";
import { SharedLockSerdeTransformer } from "@/shared-lock/implementations/derivables/shared-lock-factory/shared-lock-serde-transformer.js";
import { SharedLock } from "@/shared-lock/implementations/derivables/shared-lock-factory/shared-lock.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";
import {
    CORE,
    resolveOneOrMore,
    resolveSerializationId,
    callInvocable,
} from "@/utilities/_module-exports.js";

import type { ISerdeRegister } from "@/serde/contracts/_module-exports.js";
import type {
    ISharedLock,
    ISharedLockAdapter,
    SharedLockFactoryCreateSettings,
    ISharedLockFactory,
} from "@/shared-lock/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type {
    IInitizable,
    Invocable,
    OneOrMore,
} from "@/utilities/_module-exports.js";

/**
 * Base configuration shared by all `SharedLockFactory` variants.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock"`
 * @group Derivables
 */
export type SharedLockFactorySettingsBase = {
    /**
     * Optional prefix used to scope the serde transformer name for this shared lock factory.
     * This keeps multiple adapters with the same constructor name distinct.
     *
     * @default
     * ```ts
     * getConstructorName(adapter)
     * ```
     */
    serializationId?: string;

    /**
     * You can pass an {@link ISerdeRegister | `ISerderRegister`} instance to the {@link SharedLockFactory | `SharedLockFactory`} to register the shared lock's serialization and deserialization logic for the provided adapter.
     * @default
     * ```ts
     * import { NoOpSerde } from "eridu-tech/serde/no-op-serde";
     *
     * new NoOpSerde()
     * ```
     */
    serde?: OneOrMore<ISerdeRegister>;

    /**
     * You can pass your own lock id generator function.
     * @default
     * ```ts
     * import { v4 } from "uuid";
     *
     * () => v4()
     */
    createLockId?: Invocable<[], string>;

    /**
     * You can decide the default ttl value for {@link ISharedLock | `ISharedLock`} expiration. If null is passed then no ttl will be used by default.
     * @default
     * ```ts
     * import { TimeSpan } from "eridu-tech/time-span";
     *
     * TimeSpan.fromMinutes(5);
     * ```
     */
    defaultTtl?: ITimeSpan | null;

    /**
     * The default refresh time used in the {@link ISharedLock | `ISharedLock`} `refresh` method.
     * ```ts
     * import { TimeSpan } from "eridu-tech/time-span";
     *
     * TimeSpan.fromMinutes(5);
     * ```
     */
    defaultRefreshTime?: ITimeSpan;
};

/**
 * Configuration for `SharedLockFactory`.
 * Extends {@link SharedLockFactorySettingsBase | `SharedLockFactorySettingsBase`} with a required adapter.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock"`
 * @group Derivables
 */
export type SharedLockFactorySettings = SharedLockFactorySettingsBase & {
    /**
     * The underlying shared-lock adapter that handles the actual locking operations.
     */
    adapter: ISharedLockAdapter;
};

/**
 * `SharedLockFactory` class can be derived from any {@link ISharedLockAdapter | `ISharedLockAdapter`}.
 *
 * Unexpected errors thrown by the adapter are converted into the matching `UnableTo*` error
 * with the original error preserved as `cause`, so `ISharedLock` methods only reject with shared lock errors.
 *
 * Note the {@link ISharedLock | `ISharedLock`} instances created by the `SharedLockFactory` class are serializable and deserializable,
 * allowing them to be seamlessly transferred across different servers, processes, and databases.
 * This can be done directly using {@link ISerdeRegister | `ISerderRegister`} or indirectly through components that rely on {@link ISerdeRegister | `ISerderRegister`} internally.
 *
 * IMPORT_PATH: `"eridu-tech/shared-lock"`
 * @group Derivables
 */
export class SharedLockFactory implements ISharedLockFactory, IInitizable {
    readonly #adapter: ISharedLockAdapter;
    readonly #creatLockId: Invocable<[], string>;
    readonly #defaultTtl: TimeSpan | null;
    readonly #defaultRefreshTime: TimeSpan;
    readonly #serde: OneOrMore<ISerdeRegister>;
    readonly #serializationId: string;

    constructor(settings: SharedLockFactorySettings) {
        const {
            defaultTtl = TimeSpan.fromMinutes(5),
            defaultRefreshTime = TimeSpan.fromMinutes(5),
            createLockId = () => v4(),
            serde = new NoOpSerde(),
            adapter,
            serializationId,
        } = settings;

        this.#serde = serde;
        this.#defaultRefreshTime = TimeSpan.fromTimeSpan(defaultRefreshTime);
        this.#creatLockId = createLockId;
        this.#defaultTtl =
            defaultTtl === null ? null : TimeSpan.fromTimeSpan(defaultTtl);
        this.#serializationId = resolveSerializationId(
            serializationId,
            adapter,
        );

        this.#adapter = withPlugin(
            {
                acquireWriter: (key, lockId, ttl) =>
                    adapter.acquireWriter(key, lockId, ttl),
                releaseWriter: (key, lockId) =>
                    adapter.releaseWriter(key, lockId),
                refreshWriter: (key, lockId, ttl) =>
                    adapter.refreshWriter(key, lockId, ttl),
                acquireReader: (readerSettings) =>
                    adapter.acquireReader(readerSettings),
                releaseReader: (key, slotId) =>
                    adapter.releaseReader(key, slotId),
                refreshReader: (key, slotId, ttl) =>
                    adapter.refreshReader(key, slotId, ttl),
                forceRelease: (key) => adapter.forceRelease(key),
                getState: (key) => adapter.getState(key),
                removeByPrefix: (prefix) => adapter.removeByPrefix(prefix),
            },
            handleUnexpectedSharedLockAdapterError(),
        );
    }

    init(): void {
        const transformer = new SharedLockSerdeTransformer({
            adapter: this.#adapter,
            defaultRefreshTime: this.#defaultRefreshTime,
            serializationId: this.#serializationId,
        });
        for (const serde of resolveOneOrMore(this.#serde)) {
            serde.registerCustom(transformer, CORE);
        }
    }

    create(
        key: string,
        settings: SharedLockFactoryCreateSettings,
    ): ISharedLock {
        const {
            ttl = this.#defaultTtl,
            lockId = callInvocable(this.#creatLockId),
            limit,
        } = settings;

        return new SharedLock({
            limit,
            adapter: this.#adapter,
            key,
            lockId,
            ttl: ttl === null ? null : TimeSpan.fromTimeSpan(ttl),
            serializationId: this.#serializationId,
            defaultRefreshTime: this.#defaultRefreshTime,
        });
    }

    clear(): Promise<void> {
        return this.#adapter.removeByPrefix("");
    }
}
