/**
 * @module Log
 */

import { ProxyLog } from "@/log/implementations/derivables/di/proxy-log-resolver/proxy-log.js";

import type {
    DiToken,
    IServiceResolver,
} from "@/di/contracts/_module-exports.js";
import type {
    FailureLogExtraInfo,
    ILog,
    ILogResolver,
    LogExtraInfo,
    RunLogSettings,
} from "@/log/contracts/_module-exports.js";
import type { Lazy } from "@/utilities/_module-exports.js";

/**
 * Settings used to construct a {@link ProxyLogResolver}.
 *
 * `container` resolves `resolverToken` on every operation, so register
 * the service as a `SINGLETON` when possible.
 *
 * IMPORT_PATH: `"eridu-tech/log/di"`
 * @group Derivables
 */
export type ProxyLogResolverSettings<TTransports extends string = string> = {
    /**
     * Resolver used to look up the underlying log resolver.
     */
    container: Pick<IServiceResolver, "resolveOrFail">;

    /**
     * Token of the {@link ILogResolver} to resolve.
     */
    resolverToken: DiToken<ILogResolver<TTransports>>;
};

/**
 * An {@link ILogResolver} and {@link ILog} that delegate to a log resolver
 * registered in a DI container.
 *
 * The container resolves `resolverToken` on every operation. Register the
 * service as a `SINGLETON` when possible: `SCOPED` registrations must be
 * used inside `IContainer.run()`, and `TRANSIENT` registrations create a
 * new resolver per operation, so spans and metadata are not shared between
 * calls.
 *
 * `use()` returns a lightweight {@link ILog} that resolves the container on
 * each call and forwards to the log of the selected transport alias.
 *
 * @template TTransports - Union type of the registered transport names.
 *
 * IMPORT_PATH: `"eridu-tech/log/di"`
 * @group Derivables
 */
export class ProxyLogResolver<TTransports extends string = string>
    implements ILog, ILogResolver<TTransports>
{
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<ILogResolver<TTransports>>;

    constructor(settings: ProxyLogResolverSettings<TTransports>) {
        this.#container = settings.container;
        this.#resolverToken = settings.resolverToken;
    }

    use(transportName?: TTransports): ILog {
        return new ProxyLog(
            this.#container,
            this.#resolverToken,
            transportName,
        );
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

    run<TValue = void>(
        invocable: Lazy<TValue>,
        settings?: RunLogSettings,
    ): TValue {
        return this.use().run(invocable, settings);
    }

    putMetadata(values: Partial<Record<string, unknown>>): void;
    putMetadata(key: string, value: unknown): void;
    putMetadata(
        keyOrValue: string | Partial<Record<string, unknown>>,
        value?: unknown,
    ): void {
        if (typeof keyOrValue === "string") {
            this.use().putMetadata(keyOrValue, value);
            return;
        }
        this.use().putMetadata(keyOrValue);
    }
}
