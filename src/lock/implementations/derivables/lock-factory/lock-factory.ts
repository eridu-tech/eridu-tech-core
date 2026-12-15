/**
 * @module Lock
 */

import { v4 } from "uuid";

import { handleUnexpectedLockAdapterError } from "@/lock/implementations/derivables/lock-factory/handle-unexpected-lock-adapter-error.js";
import { LockSerdeTransformer } from "@/lock/implementations/derivables/lock-factory/lock-serde-transformer.js";
import { Lock } from "@/lock/implementations/derivables/lock-factory/lock.js";
import { withPlugin } from "@/middleware/implementations/_module-exports.js";
import { NoOpSerde } from "@/serde/implementations/adapters/no-op-serde/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";
import {
    CORE,
    resolveOneOrMore,
    resolveSerializationId,
    callInvocable,
} from "@/utilities/_module-exports.js";

import type {
    ILock,
    LockFactoryCreateSettings,
    ILockFactory,
    ILockAdapter,
} from "@/lock/contracts/_module-exports.js";
import type { ISerdeRegister } from "@/serde/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/_module-exports.js";
import type {
    OneOrMore,
    Invocable,
    IInitizable,
} from "@/utilities/_module-exports.js";

/**
 * Base configuration shared by all `LockFactory` variants.
 *
 * IMPORT_PATH: `"eridu-tech/lock"`
 * @group Derivables
 */
export type LockFactorySettingsBase = {
    /**
     * Optional prefix used to scope the serde transformer name for this lock factory.
     * This keeps multiple adapters with the same constructor name distinct.
     *
     * @default
     * ```ts
     * getConstructorName(adapter)
     * ```
     */
    serializationId?: string;

    /**
     * You can pass an {@link ISerdeRegister | `ISerderRegister`} instance to the {@link LockFactory | `LockFactory`} to register the lock's serialization and deserialization logic for the provided adapter.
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
     * You can decide the default ttl value for {@link ILock | `ILock`} expiration. If null is passed then no ttl will be used by default.
     * @default
     * ```ts
     * import { TimeSpan } from "eridu-tech/time-span";
     *
     * TimeSpan.fromMinutes(5);
     * ```
     */
    defaultTtl?: ITimeSpan | null;

    /**
     * The default refresh time used in the {@link ILock | `ILock`} `refresh` method.
     * ```ts
     * import { TimeSpan } from "eridu-tech/time-span";
     *
     * TimeSpan.fromMinutes(5);
     * ```
     */
    defaultRefreshTime?: ITimeSpan;
};

/**
 * Configuration for `LockFactory`.
 * Extends {@link LockFactorySettingsBase | `LockFactorySettingsBase`} with a required adapter.
 *
 * IMPORT_PATH: `"eridu-tech/lock"`
 * @group Derivables
 */
export type LockFactorySettings = LockFactorySettingsBase & {
    /**
     * The underlying lock adapter that handles the actual locking operations.
     */
    adapter: ILockAdapter;
};

/**
 * `LockFactory` class can be derived from any {@link ILockAdapter | `ILockAdapter`}.
 *
 * Unexpected errors thrown by the adapter are converted into the matching `UnableTo*LockError`
 * with the original error preserved as `cause`, so `ILock` methods only reject with lock errors.
 *
 * Note the {@link ILock | `ILock`} instances created by the `LockFactory` class are serializable and deserializable,
 * allowing them to be seamlessly transferred across different servers, processes, and databases.
 * This can be done directly using {@link ISerdeRegister | `ISerderRegister`} or indirectly through components that rely on {@link ISerdeRegister | `ISerderRegister`} internally.
 *
 * IMPORT_PATH: `"eridu-tech/lock"`
 * @group Derivables
 */
export class LockFactory implements ILockFactory, IInitizable {
    readonly #adapter: ILockAdapter;
    readonly #creatLockId: Invocable<[], string>;
    readonly #defaultTtl: TimeSpan | null;
    readonly #defaultRefreshTime: TimeSpan;
    readonly #serde: OneOrMore<ISerdeRegister>;
    readonly #serializationId: string;

    constructor(settings: LockFactorySettings) {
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
                acquire: (key, lockId, ttl) =>
                    adapter.acquire(key, lockId, ttl),
                release: (key, lockId) => adapter.release(key, lockId),
                forceRelease: (key) => adapter.forceRelease(key),
                refresh: (key, lockId, ttl) =>
                    adapter.refresh(key, lockId, ttl),
                getState: (key) => adapter.getState(key),
                removeByPrefix: (prefix) => adapter.removeByPrefix(prefix),
            },
            handleUnexpectedLockAdapterError(),
        );
    }

    init(): void {
        const transformer = new LockSerdeTransformer({
            adapter: this.#adapter,
            defaultRefreshTime: this.#defaultRefreshTime,
            serializationId: this.#serializationId,
        });
        for (const serde of resolveOneOrMore(this.#serde)) {
            serde.registerCustom(transformer, CORE);
        }
    }

    create(key: string, settings: LockFactoryCreateSettings = {}): ILock {
        const {
            ttl = this.#defaultTtl,
            lockId = callInvocable(this.#creatLockId),
        } = settings;

        return new Lock({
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
