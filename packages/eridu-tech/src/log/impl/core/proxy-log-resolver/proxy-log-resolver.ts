/**
 * @module Log
 */

import { ProxyLog } from "@/log/impl/core/proxy-log-resolver/proxy-log.js";

import type {
    FailureLogExtraInfo,
    ILog,
    ILogResolver,
    LogExtraInfo,
    RunLogSettings,
} from "@/log/contracts/_module-exports.js";
import type { ProxyResolverSettings } from "@/utilities/contracts/_module-exports.js";
import type { Lazy } from "@/utilities/impl/core/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyLogResolver}.
 *
 * `get` is invoked to obtain the underlying resolver on every operation.
 *
 * IMPORT_PATH: `"eridu-tech/log"`
 * @group Derivables
 */
export type ProxyLogResolverSettings<TTransports extends string = string> = ProxyResolverSettings<
    ILogResolver<TTransports>
>;

/**
 * An {@link ILogResolver} and {@link ILog} that delegate to a log resolver
 * resolved through the `get` callback.
 *
 * This class can be used as a container proxy.
 *
 * `use()` returns a lightweight {@link ILog} that resolves the resolver on
 * each call and forwards to the log of the selected transport alias.
 *
 * @template TTransports - Union type of the registered transport names.
 *
 * IMPORT_PATH: `"eridu-tech/log"`
 * @group Derivables
 */
export class ProxyLogResolver<
    TTransports extends string = string,
> implements ILogResolver<TTransports> {
    readonly #settings: Required<ProxyLogResolverSettings<TTransports>>;

    constructor(settings: ProxyLogResolverSettings<TTransports>) {
        this.#settings = settings;
    }

    use(transportName?: TTransports): ILog {
        return new ProxyLog(this.#settings, transportName);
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
