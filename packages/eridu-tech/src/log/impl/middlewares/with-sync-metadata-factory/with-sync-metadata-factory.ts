/**
 * @module Log
 */
import { fileURLToPath } from "node:url";

import { callInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { ILog } from "@/log/contracts/_module-exports.js";
import type { MetadataSettings } from "@/log/impl/middlewares/with-metadata-factory/with-metadata-factory.js";
import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Minimal resolver contract required by {@link withSyncMetadataFactory}.
 *
 * A narrowed form of `ILogResolver`: `use()` only has to return a log that
 * exposes `run`.
 *
 * @typeParam TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export type SyncMetadataResolver<TAdapters extends string = string> = {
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
 * Settings for the middleware created by {@link withSyncMetadataFactory}.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export type WithSyncMetadataSettings<TParameters extends Array<unknown> = Array<unknown>> = {
    /**
     * Name logged as the `class` metadata entry.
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
 * Synchronous variant of the middleware type created by
 * `withMetadataFactory`: scopes `filePath`, `class`, and `function` metadata to
 * the wrapped function.
 *
 * @param settings - Optional class name, file path resolver, and metadata
 * factory.
 *
 * @typeParam TParameters - Arguments of the wrapped function.
 * @typeParam TReturn - Return type of the wrapped function.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export type WithSyncMetadata = <TParameters extends Array<unknown>, TReturn>(
    settings?: WithSyncMetadataSettings<TParameters>,
) => MiddlewareFn<TParameters, TReturn>;

/**
 * Resolver-facing API returned by {@link withSyncMetadataFactory}.
 *
 * Calling `use()` returns a {@link WithSyncMetadata} bound to the selected
 * adapter.
 *
 * @typeParam TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export type WithSyncMetadataResolver<TAdapters extends string = string> = {
    /**
     * Selects the adapter the returned middleware factory uses.
     *
     * @param adapterName - The adapter to use. Defaults to the resolver's
     * default adapter.
     * @returns A {@link WithSyncMetadata} bound to the selected adapter.
     */
    use(adapterName?: TAdapters): WithSyncMetadata;
};

/**
 * Creates a `WithSyncMetadata` factory bound to `logResolver`.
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
 * @returns A {@link WithSyncMetadata} that is also a
 *          {@link WithSyncMetadataResolver}.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export function withSyncMetadataFactory<TAdapters extends string = string>(
    logResolver: SyncMetadataResolver<TAdapters>,
): WithSyncMetadata & WithSyncMetadataResolver<TAdapters> {
    const withSyncMetadataResolver: WithSyncMetadataResolver<TAdapters>["use"] = (adapterName) => {
        return (settings = {}) => {
            const {
                getCurrentFilePath = () => fileURLToPath(import.meta.url),
                metadata = () => ({}),
                className,
            } = settings;

            return ({ next, name, args }) => {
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

    const middleware = withSyncMetadataResolver() as WithSyncMetadata &
        WithSyncMetadataResolver<TAdapters>;
    middleware.use = withSyncMetadataResolver;
    return middleware;
}
