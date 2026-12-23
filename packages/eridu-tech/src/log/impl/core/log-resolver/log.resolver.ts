/**
 * @module Log
 */

import { Log } from "@/log/impl/core/log/_module.js";
import { ComposedLog } from "@/log/impl/core/log-resolver/composed-log.js";
import {
    DefaultAdapterNotDefinedError,
    resolveOneOrMore,
    UnregisteredAdapterError,
} from "@/utilities/impl/core/_module-exports.js";

import type {
    FailureLogExtraInfo,
    ILog,
    ILogResolver,
    ILogAdapter,
    LogExtraInfo,
    RunLogSettings,
} from "@/log/contracts/_module-exports.js";
import type { LogSettingsBase } from "@/log/impl/core/log/_module.js";
import type { IInitizable } from "@/utilities/contracts/_module-exports.js";
import type { Lazy, OneOrMore } from "@/utilities/impl/core/_module-exports.js";

/**
 * Named registry of log adapters. Each key is an adapter alias and the
 * corresponding value is one adapter or an iterable of adapters that are
 * merged for that alias.
 *
 * IMPORT_PATH: `"eridu-tech/log"`
 * @group Derivables
 */
export type LogAdapters<TAdapters extends string = string> = Partial<
    Record<TAdapters, ILogAdapter>
>;

/**
 * Configuration for `LogResolver`.
 * Registers named log adapters and designates a default.
 *
 * IMPORT_PATH: `"eridu-tech/log"`
 * @group Derivables
 */
export type LogResolverSettings<TAdapters extends string = string> = LogSettingsBase & {
    /**
     * Named registry of log adapters.
     */
    adapters: LogAdapters<TAdapters>;

    /**
     * The alias to use when none is explicitly specified. Must be a key in
     * the `adapters` map.
     */
    defaultAdapter?: NoInfer<OneOrMore<TAdapters>>;

    /**
     * @default true
     */
    throwWhenAllFail?: boolean;
};

/**
 * Creates a log for each registered adapter alias.
 * Call `init()` before selecting a log.
 *
 * IMPORT_PATH: `"eridu-tech/log"`
 * @group Derivables
 */
export class LogResolver<TAdapters extends string = string>
    implements ILogResolver<TAdapters>, IInitizable
{
    readonly #factories = {} as Partial<Record<TAdapters, Log>>;

    readonly #settings: LogResolverSettings<TAdapters>;

    constructor(settings: LogResolverSettings<TAdapters>) {
        this.#settings = settings;
    }

    init(): void {
        const { adapters, ...rest } = this.#settings;
        for (const adapterName in adapters) {
            const adapter = this.#settings.adapters[adapterName];
            if (adapter === undefined) {
                continue;
            }
            const factory = new Log({
                ...rest,
                adapter,
            });
            this.#factories[adapterName] = factory;
        }
    }

    use(adapterNames: OneOrMore<TAdapters> | undefined = this.#settings.defaultAdapter): ILog {
        if (adapterNames === undefined) {
            throw DefaultAdapterNotDefinedError.create(
                Log.name,
                Object.keys(this.#settings.adapters),
            );
        }
        const resolvedAdapterNames = resolveOneOrMore(adapterNames);

        const logs = resolvedAdapterNames.map<ILog>((adapterName) => {
            const log = this.#factories[adapterName];
            if (log === undefined) {
                throw UnregisteredAdapterError.create(
                    adapterName,
                    Object.keys(this.#settings.adapters),
                );
            }
            return log;
        });
        const composedLog = new ComposedLog(logs, this.#settings.throwWhenAllFail ?? true);

        return composedLog;
    }

    debug(messages: Array<unknown>, extraInfo?: LogExtraInfo): void {
        this.use().debug(messages, extraInfo);
    }

    verbose(messages: Array<unknown>, extraInfo?: LogExtraInfo): void {
        this.use().verbose(messages, extraInfo);
    }

    info(messages: Array<unknown>, extraInfo?: LogExtraInfo): void {
        this.use().info(messages, extraInfo);
    }

    warn(messages: Array<unknown>, extraInfo?: FailureLogExtraInfo): void {
        this.use().warn(messages, extraInfo);
    }

    error(messages: Array<unknown>, extraInfo?: FailureLogExtraInfo): void {
        this.use().error(messages, extraInfo);
    }

    fatal(messages: Array<unknown>, extraInfo?: FailureLogExtraInfo): void {
        this.use().fatal(messages, extraInfo);
    }

    run<TValue = void>(invocable: Lazy<TValue>, settings?: RunLogSettings): TValue {
        return this.use().run(invocable, settings);
    }

    putMetadata(values: Partial<Record<string, unknown>>): void;
    putMetadata(key: string, value: unknown): void;
    putMetadata(keyOrValue: string | Partial<Record<string, unknown>>, value?: unknown): void {
        if (typeof keyOrValue === "string") {
            this.use().putMetadata(keyOrValue, value);
            return;
        }
        this.use().putMetadata(keyOrValue);
    }
}
