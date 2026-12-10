/**
 * @module Log
 */

import type {
    FailureLogExtraInfo,
    ILog,
    LogExtraInfo,
    RunLogSettings,
} from "@/log/contracts/_module-exports.js";
import type { ProxyLogResolverSettings } from "@/log/implementations/derivables/proxy-log-resolver/proxy-log-resolver.js";
import type { Lazy } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class ProxyLog<TTransports extends string = string> implements ILog {
    readonly #settings: Pick<
        Required<ProxyLogResolverSettings<TTransports>>,
        "get"
    >;
    readonly #transportName: TTransports | undefined;

    constructor(
        settings: ProxyLogResolverSettings<TTransports>,
        transportName: TTransports | undefined,
    ) {
        this.#settings = settings;
        this.#transportName = transportName;
    }

    #getLogger(): ILog {
        const logResolver = this.#settings.get();
        return logResolver.use(this.#transportName);
    }

    debug(messages: Array<unknown>, extraInfo?: LogExtraInfo): void {
        this.#getLogger().debug(messages, extraInfo);
    }

    verbose(messages: Array<unknown>, extraInfo?: LogExtraInfo): void {
        this.#getLogger().verbose(messages, extraInfo);
    }

    info(messages: Array<unknown>, extraInfo?: LogExtraInfo): void {
        this.#getLogger().info(messages, extraInfo);
    }

    warn(messages: Array<unknown>, extraInfo?: FailureLogExtraInfo): void {
        this.#getLogger().warn(messages, extraInfo);
    }

    error(messages: Array<unknown>, extraInfo?: FailureLogExtraInfo): void {
        this.#getLogger().error(messages, extraInfo);
    }

    fatal(messages: Array<unknown>, extraInfo?: FailureLogExtraInfo): void {
        this.#getLogger().fatal(messages, extraInfo);
    }

    run<TValue = void>(
        invocable: Lazy<TValue>,
        settings?: RunLogSettings,
    ): TValue {
        return this.#getLogger().run(invocable, settings);
    }

    putMetadata(values: Partial<Record<string, unknown>>): void;
    putMetadata(key: string, value: unknown): void;
    putMetadata(
        keyOrValue: string | Partial<Record<string, unknown>>,
        value?: unknown,
    ): void {
        if (typeof keyOrValue === "string") {
            this.#getLogger().putMetadata(keyOrValue, value);
            return;
        }
        this.#getLogger().putMetadata(keyOrValue);
    }
}
