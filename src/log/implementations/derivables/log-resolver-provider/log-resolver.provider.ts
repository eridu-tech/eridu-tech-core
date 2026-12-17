/**
 * @module Log
 */

import { LogResolver } from "@/log/implementations/derivables/log-resolver/_module.js";

import type {
    DiToken,
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { ILogTransport } from "@/log/contracts/_module-exports.js";
import type { LogResolverSettings } from "@/log/implementations/derivables/log-resolver/_module.js";

/**
 * Named registry of log transport tokens.
 *
 * @typeParam TTransports - The transport aliases.
 *
 * IMPORT_PATH: `"eridu-tech/log"`
 * @group Derivables
 */
export type LogTransportTokens<TTransports extends string = string> = Partial<
    Record<TTransports, DiToken<ILogTransport>>
>;

/**
 * Settings for {@link logResolverProvider}.
 *
 * The execution context and every transport are DI tokens resolved from the
 * container.
 *
 * @typeParam TTransports - The transport aliases.
 *
 * IMPORT_PATH: `"eridu-tech/log"`
 * @group Derivables
 */
export type LogResolverProviderSettings<TTransports extends string = string> =
    EnhancerSetting<LogResolver<TTransports>> &
        Omit<
            LogResolverSettings<TTransports>,
            "transports" | "executionContext"
        > & {
            /**
             * Named registry of log transport tokens.
             */
            transports: LogTransportTokens<TTransports>;

            /**
             * The token of the execution context used by every log.
             */
            executionContext: DiToken<IExecutionContext>;
        };

/**
 * The tokens exposed by {@link logResolverProvider}.
 *
 * @typeParam TTransports - The transport aliases.
 *
 * IMPORT_PATH: `"eridu-tech/log"`
 * @group Derivables
 */
export type LogResolverExports<TTransports extends string = string> = {
    logResolver: LogResolver<TTransports>;
};

/**
 * Creates a provider factory that registers a {@link LogResolver}.
 *
 * The resolver is initialized automatically after the container is
 * initialized.
 *
 * @typeParam TTransports - The transport aliases.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `logResolver` token.
 *
 * IMPORT_PATH: `"eridu-tech/log"`
 * @group Derivables
 */
export function logResolverProvider<TTransports extends string = string>(
    settings: LogResolverProviderSettings<TTransports>,
): ProviderFactory<LogResolverExports<TTransports>> {
    const { transports, executionContext, enhance, ...rest } = settings;
    return (container) => {
        return {
            logResolver: container.registerFactory({
                label: LogResolver.name,
                enhance,
                deps: {
                    executionContext,
                    ...transports,
                },
                factory: (deps) => {
                    const {
                        executionContext: executionContextService,
                        ...transportServices
                    } = deps;
                    return new LogResolver<TTransports>({
                        ...rest,
                        transports: transportServices,
                        executionContext: executionContextService,
                    });
                },
                onAfterInit: (resolver) => {
                    resolver.init();
                },
            }),
        };
    };
}
