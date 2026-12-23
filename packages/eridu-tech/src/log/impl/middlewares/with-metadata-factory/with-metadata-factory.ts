/**
 * @module Log
 */
import { fileURLToPath } from "node:url";

import { callInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { ILog } from "@/log/contracts/_module-exports.js";
import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Minimal resolver contract required by {@link withMetadataFactory}.
 *
 * A narrowed form of `ILogResolver`: `use()` only has to return a log that
 * exposes `run`.
 *
 * @typeParam TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export type MetadataResolver<TAdapters extends string = string> = {
    /**
     * Selects the adapter whose log scopes the metadata.
     *
     * @param adapterName - The adapter to use. Defaults to the resolver's
     * default adapter.
     * @returns The resolved log, limited to `run`.
     */
    use(adapterName?: TAdapters): Pick<ILog, "run">;
};

/**
 * Details passed to the `metadata` callback of
 * {@link WithMetadataSettings}.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export type MetadataSettings<TParameters extends Array<unknown> = Array<unknown>> = {
    /**
     * Name of the wrapped function.
     */
    functionName: string;

    /**
     * Arguments the wrapped function was called with.
     */
    args: TParameters;
};

/**
 * Settings for the middleware created by {@link withMetadataFactory}.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export type WithMetadataSettings<TParameters extends Array<unknown> = Array<unknown>> = {
    /**
     * Logged as the `class` metadata entry.
     */
    className?: string;

    /**
     * Resolves the path logged as the `filePath` metadata entry.
     *
     * @default
     * ```ts
     * () => fileURLToPath(import.meta.url)
     * ```
     */
    getCurrentFilePath?: Invocable<[], string | null>;

    /**
     * Returns extra entries to merge into the metadata. The built-in entries
     * (`filePath`, `class`, `function`) take precedence on collision.
     *
     * @default
     * ```ts
     * () => ({})
     * ```
     */
    metadata?: Invocable<[args: MetadataSettings<TParameters>], Partial<Record<string, unknown>>>;
};

/**
 * Creates a middleware that scopes `filePath`, `class`, and `function`
 * metadata to the wrapped function.
 *
 * @param settings - Optional class name, file path resolver, and metadata
 * factory.
 *
 * @typeParam TParameters - Arguments of the wrapped function.
 * @typeParam TReturn - Resolved return type of the wrapped function.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export type WithMetadata = <TParameters extends Array<unknown>, TReturn>(
    settings?: WithMetadataSettings<TParameters>,
) => MiddlewareFn<TParameters, Promise<TReturn>>;

/**
 * Resolver-facing API returned by {@link withMetadataFactory}.
 *
 * Calling `use()` returns a {@link WithMetadata} bound to the selected
 * adapter.
 *
 * @typeParam TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export type WithMetadataResolver<TAdapters extends string = string> = {
    /**
     * Selects the adapter the returned middleware factory uses.
     *
     * @param adapterName - The adapter to use. Defaults to the resolver's
     * default adapter.
     * @returns A {@link WithMetadata} bound to the selected adapter.
     */
    use(adapterName?: TAdapters): WithMetadata;
};

/**
 * Creates a `WithLogging` factory bound to `logResolver`.
 *
 * The metadata is attached through the selected log's `run`, so it is
 * visible only to entries logged while the wrapped function runs.
 *
 * Calling the returned function uses the resolver's default adapter, while
 * `use()` selects a specific one.
 *
 * @typeParam TAdapters - Union type of the registered adapter names.
 * @param logResolver - Resolver used to select the log that scopes the
 * metadata.
 *
 * @returns A {@link WithMetadata} that is also a {@link WithMetadataResolver}.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export function withMetadataFactory<TAdapters extends string = string>(
    logResolver: MetadataResolver<TAdapters>,
): WithMetadata & WithMetadataResolver<TAdapters> {
    const withMetadataResolver: WithMetadataResolver<TAdapters>["use"] = (adapterName) => {
        return (settings = {}) => {
            const {
                getCurrentFilePath = () => fileURLToPath(import.meta.url),
                metadata = () => ({}),
                className,
            } = settings;
            return async ({ next, name, args }) => {
                const log = logResolver.use(adapterName);
                return log.run(next, {
                    metadata: {
                        ...callInvocable(metadata, {
                            args,
                            functionName: name,
                        }),
                        filePath: callInvocable(getCurrentFilePath),
                        class: className,
                        function: name,
                    },
                });
            };
        };
    };

    const middleware = withMetadataResolver() as WithMetadata & WithMetadataResolver<TAdapters>;
    middleware.use = withMetadataResolver;
    return middleware;
}
