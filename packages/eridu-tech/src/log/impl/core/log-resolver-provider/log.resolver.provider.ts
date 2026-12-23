/**
 * @module Log
 */

import { LogResolver } from "@/log/impl/core/log-resolver/_module.js";

import type { DiToken, EnhancerSetting, ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { ILogAdapter } from "@/log/contracts/_module-exports.js";
import type { LogResolverSettings } from "@/log/impl/core/log-resolver/_module.js";

/**
 * Named registry of log adapter tokens.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/log"`
 * @group Derivables
 */
export type LogAdapterTokens<TAdapters extends string = string> = Partial<
    Record<TAdapters, DiToken<ILogAdapter>>
>;

/**
 * Settings for {@link logResolverProvider}.
 *
 * The execution context and every adapter are DI tokens resolved from the
 * container.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/log"`
 * @group Derivables
 */
export type LogResolverProviderSettings<TAdapters extends string = string> = EnhancerSetting<
    LogResolver<TAdapters>
> &
    Omit<LogResolverSettings<TAdapters>, "adapters" | "executionContext"> & {
        /**
         * Named registry of log adapter tokens.
         */
        adapters: LogAdapterTokens<TAdapters>;

        /**
         * The token of the execution context used by every log.
         */
        executionContext: DiToken<IExecutionContext>;
    };

/**
 * The tokens exposed by {@link logResolverProvider}.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/log"`
 * @group Derivables
 */
export type LogResolverExports<TAdapters extends string = string> = {
    logResolver: LogResolver<TAdapters>;
};

/**
 * Creates a provider factory that registers a {@link LogResolver}.
 *
 * The resolver is initialized automatically after the container is
 * initialized.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `logResolver` token.
 *
 * IMPORT_PATH: `"eridu-tech/log"`
 * @group Derivables
 */
export function logResolverProvider<TAdapters extends string = string>(
    settings: LogResolverProviderSettings<TAdapters>,
): ProviderFactory<LogResolverExports<TAdapters>> {
    const { adapters, executionContext, enhance, ...rest } = settings;
    return (container) => {
        return {
            logResolver: container.registerFactory({
                label: LogResolver.name,
                enhance,
                deps: {
                    executionContext,
                    ...adapters,
                },
                factory: (deps) => {
                    const { executionContext: executionContextService, ...adapterServices } = deps;
                    return new LogResolver<TAdapters>({
                        ...rest,
                        adapters: adapterServices,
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
