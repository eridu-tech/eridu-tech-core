import { Ott } from "@/ott/impl/core/ott/_module.js";
import {
    DefaultAdapterNotDefinedError,
    UnregisteredAdapterError,
} from "@/utilities/impl/core/_module-exports.js";

import type {
    IOtt,
    IOttAdapter,
    IOttResolver,
    IOttState,
    OttCreateResult,
    OttCreateSettings,
    OttVerifySettings,
} from "@/ott/contracts/_module-exports.js";
import type { OttSettingsBase } from "@/ott/impl/core/ott/_module.js";
import type { IInitizable, Promisable } from "@/utilities/contracts/_module-exports.js";

/**
 * Named registry of ott adapters.
 *
 * @typeParam TAdapters - The adapter aliases.
 */
export type OttAdapters<TAdapters extends string = string> = Partial<
    Record<TAdapters, IOttAdapter>
>;

/**
 * Settings for `OttResolver`.
 * Registers named ott adapters and optionally designates a default.
 */
export type OttResolverSettings<TAdapters extends string = string> = OttSettingsBase & {
    /**
     * Named registry of ott adapters. Each key is an adapter alias and the
     * corresponding value is the adapter instance.
     */
    adapters: OttAdapters<TAdapters>;

    /**
     * The alias of the adapter used when none is explicitly specified. Must be
     * a key in `adapters`; when omitted, calling `use()` without a name throws
     * `DefaultAdapterNotDefinedError`.
     */
    defaultAdapter?: NoInfer<TAdapters>;
};

/**
 * Ott resolver that creates one `Ott` per registered adapter during `init()`
 * and delegates ott operations to the default adapter.
 *
 * Call `init()` before `use()` or any ott method.
 */
export class OttResolver<TAdapters extends string = string>
    implements IOttResolver<TAdapters>, IInitizable
{
    readonly #settings: OttResolverSettings<TAdapters>;
    readonly #otts = {} as Partial<Record<TAdapters, Ott>>;

    constructor(settings: OttResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    /**
     * Creates an `Ott` instance for each registered adapter.
     */
    init(): void {
        const { adapters, ...rest } = this.#settings;
        for (const adapterName in adapters) {
            const adapter = adapters[adapterName];
            if (adapter === undefined) {
                continue;
            }
            this.#otts[adapterName] = new Ott({
                ...rest,
                adapter,
            });
        }
    }

    /**
     * Returns the ott for `adapterName`, or for the default adapter when
     * omitted.
     */
    use(adapterName: TAdapters | undefined = this.#settings.defaultAdapter): IOtt {
        if (adapterName === undefined) {
            throw DefaultAdapterNotDefinedError.create(
                Ott.name,
                Object.keys(this.#settings.adapters),
            );
        }
        const ott = this.#otts[adapterName];
        if (ott === undefined) {
            throw UnregisteredAdapterError.create(
                adapterName,
                Object.keys(this.#settings.adapters),
            );
        }
        return ott;
    }

    create(settings: OttCreateSettings): Promise<OttCreateResult> {
        return this.use().create(settings);
    }

    verify(settings: OttVerifySettings): Promise<IOttState> {
        return this.use().verify(settings);
    }

    verifyOrFail(settings: OttVerifySettings): Promise<void> {
        return this.use().verifyOrFail(settings);
    }

    runOrFail<TValue>(
        settings: OttVerifySettings,
        callback: () => Promisable<TValue>,
    ): Promise<TValue> {
        return this.use().runOrFail(settings, callback);
    }
}
