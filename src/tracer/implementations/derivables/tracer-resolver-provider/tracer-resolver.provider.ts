/**
 * @module Tracer
 */

import { TracerResolver } from "@/tracer/implementations/derivables/tracer-resolver/_module.js";

import type {
    DiToken,
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { ITracerTransport } from "@/tracer/contracts/_module-exports.js";
import type { TracerResolverSettings } from "@/tracer/implementations/derivables/tracer-resolver/_module.js";

/**
 * Named registry of tracer adapter tokens.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/tracer"`
 * @group Derivables
 */
export type TracerAdapterTokens<TAdapters extends string = string> = Partial<
    Record<TAdapters, DiToken<ITracerTransport>>
>;

/**
 * Settings for {@link tracerResolverProvider}.
 *
 * Every adapter is a DI token resolved from the container. When provided, the
 * execution context is also resolved from the container.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/tracer"`
 * @group Derivables
 */
export type TracerResolverProviderSettings<TAdapters extends string = string> =
    EnhancerSetting<TracerResolver<TAdapters>> &
        Omit<
            TracerResolverSettings<TAdapters>,
            "adapters" | "executionContext"
        > & {
            /**
             * Named registry of tracer adapter tokens.
             */
            adapters: TracerAdapterTokens<TAdapters>;

            /**
             * The token of the execution context used by every tracer.
             */
            executionContext?: DiToken<IExecutionContext>;
        };

/**
 * The tokens exposed by {@link tracerResolverProvider}.
 *
 * @typeParam TAdapters - The adapter aliases.
 *
 * IMPORT_PATH: `"eridu-tech/tracer"`
 * @group Derivables
 */
export type TracerResolverExports<TAdapters extends string = string> = {
    tracerResolver: TracerResolver<TAdapters>;
};

/**
 * Creates a provider factory that registers a {@link TracerResolver}.
 *
 * The resolver is initialized automatically after the container is
 * initialized.
 *
 * @typeParam TAdapters - The adapter aliases.
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `tracerResolver` token.
 *
 * IMPORT_PATH: `"eridu-tech/tracer"`
 * @group Derivables
 */
export function tracerResolverProvider<TAdapters extends string = string>(
    settings: TracerResolverProviderSettings<TAdapters>,
): ProviderFactory<TracerResolverExports<TAdapters>> {
    const { adapters, executionContext, defaultAdapter, enhance } = settings;
    return (container) => {
        return {
            tracerResolver: container.registerFactory({
                label: TracerResolver.name,
                enhance,
                deps: {
                    ...adapters,
                    ...(executionContext === undefined
                        ? {}
                        : { executionContext }),
                },
                factory: (deps) => {
                    const {
                        executionContext: executionContextService,
                        ...adapterServices
                    } = deps;
                    return new TracerResolver<TAdapters>({
                        adapters: adapterServices,
                        defaultAdapter,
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
