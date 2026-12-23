/**
 * @module Log
 */
import type { ILog } from "@/log/contracts/_module-exports.js";
import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";

/**
 * Minimal resolver contract required by {@link withLogSpanFactory}.
 *
 * A narrowed form of `ILogResolver`: `use()` only has to return a log that
 * exposes `run`.
 *
 * @typeParam TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export type LogSpanResolver<TAdapters extends string = string> = {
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
 * Runs the wrapped function inside a span named `name` via the selected
 * log's `run`, so entries logged by it carry the elapsed time of every
 * open span.
 *
 * @param name - Name of the span.
 *
 * @typeParam TParameters - Arguments of the wrapped function.
 * @typeParam TReturn - Resolved return type of the wrapped function.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export type WithLogSpan = <TParameters extends Array<unknown>, TReturn>(
    name: string,
) => MiddlewareFn<TParameters, Promise<TReturn>>;

/**
 * Resolver-facing API returned by {@link withLogSpanFactory}.
 *
 * Calling `use()` returns a {@link WithLogSpan} bound to the selected
 * adapter.
 *
 * @typeParam TAdapters - Union type of the registered adapter names.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export type WithLogSpanResolver<TAdapters extends string = string> = {
    /**
     * Selects the adapter the returned middleware factory uses.
     *
     * @param adapterName - The adapter to use. Defaults to the resolver's
     * default adapter.
     * @returns A {@link WithLogSpan} bound to the selected adapter.
     */
    use(adapterName?: TAdapters): WithLogSpan;
};

/**
 * Creates a `WithLogSpan` factory bound to `logResolver`.
 *
 * Calling the returned function uses the resolver's default adapter, while
 * `use()` selects a specific one.
 *
 * @typeParam TAdapters - Union type of the registered adapter names.
 * @param logResolver - Resolver used to select the log that opens the span.
 * @returns A {@link WithLogSpan} that is also a
 *          {@link WithLogSpanResolver}.
 *
 * IMPORT_PATH: `"eridu-tech/log/middlewares"`
 * @group Middlewares
 */
export function withLogSpanFactory<TAdapters extends string = string>(
    logResolver: LogSpanResolver<TAdapters>,
): WithLogSpan & WithLogSpanResolver<TAdapters> {
    const withLogSpanResolver: WithLogSpanResolver<TAdapters>["use"] = (adapterName) => {
        return (name) => {
            return ({ next }) => {
                return logResolver.use(adapterName).run(next, {
                    span: name,
                });
            };
        };
    };

    const middleware = withLogSpanResolver() as WithLogSpan & WithLogSpanResolver<TAdapters>;
    middleware.use = withLogSpanResolver;
    return middleware;
}
