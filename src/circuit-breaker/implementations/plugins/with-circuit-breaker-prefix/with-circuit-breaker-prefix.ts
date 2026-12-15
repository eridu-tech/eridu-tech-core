/**
 * @module CircuitBreaker
 */

import type { ICircuitBreakerAdapter } from "@/circuit-breaker/contracts/_module-exports.js";
import type { PluginFn } from "@/middleware/contracts/_module-exports.js";

/**
 * Creates a plugin that prefixes all keys passed to a circuit-breaker adapter.
 *
 * Every method that accepts a circuit-breaker key will have the given `prefix`
 * prepended before the call is forwarded to the underlying adapter. This is
 * useful for namespacing circuit-breaker state when multiple independent
 * consumers share the same backend.
 *
 * @param prefix - The string to prepend to every circuit-breaker key.
 * @returns A middleware plugin that wraps an `ICircuitBreakerAdapter`.
 *
 * IMPORT_PATH: `"eridu-tech/circuit-breaker/plugins"`
 * @group Plugins
 */
export function withCircuitBreakerPrefix(
    prefix: string,
): PluginFn<ICircuitBreakerAdapter> {
    function withPrefix(key: string): string {
        return prefix + key;
    }
    return ({ enhance, instance }) => {
        enhance(instance, "getState", ({ args: [key], next }) => {
            return next([withPrefix(key)]);
        });
        enhance(instance, "isolate", ({ args: [key], next }) => {
            return next([withPrefix(key)]);
        });
        enhance(instance, "reset", ({ args: [key], next }) => {
            return next([withPrefix(key)]);
        });
        enhance(instance, "trackFailure", ({ args: [key], next }) => {
            return next([withPrefix(key)]);
        });
        enhance(instance, "trackSuccess", ({ args: [key], next }) => {
            return next([withPrefix(key)]);
        });
        enhance(instance, "updateState", ({ args: [key], next }) => {
            return next([withPrefix(key)]);
        });
        enhance(instance, "removeByPrefix", ({ args: [key], next }) => {
            return next([withPrefix(key)]);
        });
    };
}
