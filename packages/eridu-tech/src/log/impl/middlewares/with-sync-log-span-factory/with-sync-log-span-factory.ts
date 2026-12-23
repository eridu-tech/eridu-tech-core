/**
 * @module Log
 */

import type { ILog } from "@/log/contracts/_module-exports.js";
import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";

/**
 * Minimal resolver contract required by {@link withSyncLogSpanFactory}.
 *
 * A narrowed form of `ILogResolver`: `use()` only has to return a log that
 * exposes `run`.
 *
 * @typeParam TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export type SyncLogSpanResolver<TAdapters extends string = string> = {
    /**
     * Selects the adapter whose log opens the span.
     *
     * @param adapterName - The adapter to use. Defaults to the resolver's
     * default adapter.
     * @returns The resolved log, limited to `run`.
     */
    use(adapterName?: TAdapters): Pick<ILog, "run">;
};

/**
 * Synchronous variant of `WithLogSpan`: runs the wrapped function inside a
 * span named `name` via the selected log's `span`, so entries logged by it
 * carry the elapsed time of every open span.
 *
 * @param name - Name of the span.
 *
 * @typeParam TParameters - Arguments of the wrapped function.
 * @typeParam TReturn - Return type of the wrapped function.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export type WithSyncLogSpan = <TParameters extends Array<unknown>, TReturn>(
    name: string,
) => MiddlewareFn<TParameters, TReturn>;

/**
 * Resolver-facing API returned by {@link withSyncLogSpanFactory}.
 *
 * Calling `use()` returns a {@link WithSyncLogSpan} bound to the selected
 * adapter.
 *
 * @typeParam TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export type WithSyncLogSpanResolver<TAdapters extends string = string> = {
    /**
     * Selects the adapter the returned middleware factory uses.
     *
     * @param adapterName - The adapter to use. Defaults to the resolver's
     * default adapter.
     * @returns A {@link WithSyncLogSpan} bound to the selected adapter.
     */
    use(adapterName?: TAdapters): WithSyncLogSpan;
};

/**
 * Creates a `WithSyncLogSpan` factory bound to `logResolver`.
 *
 * Calling the returned function uses the resolver's default adapter, while
 * `use()` selects a specific one.
 *
 * @typeParam TAdapters - Union type of the registered adapter names.
 * @param logResolver - Resolver used to select the log that opens the span.
 * @returns A {@link WithSyncLogSpan} that is also a
 *          {@link WithSyncLogSpanResolver}.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export function withSyncLogSpanFactory<TAdapters extends string = string>(
    logResolver: SyncLogSpanResolver<TAdapters>,
): WithSyncLogSpan & WithSyncLogSpanResolver<TAdapters> {
    const withSyncLogSpanResolver: WithSyncLogSpanResolver<TAdapters>["use"] = (adapterName) => {
        return (name) => {
            return ({ next }) => {
                return logResolver.use(adapterName).run(next, {
                    span: name,
                });
            };
        };
    };

    const middleware = withSyncLogSpanResolver() as WithSyncLogSpan &
        WithSyncLogSpanResolver<TAdapters>;
    middleware.use = withSyncLogSpanResolver;
    return middleware;
}
