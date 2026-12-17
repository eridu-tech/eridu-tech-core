/**
 * @module Tracer
 */

import type { ITracer } from "@/tracer/contracts/tracer.contract.js";

/**
 * Tracer resolver contract for dynamically selecting and switching between
 * tracer adapters.
 *
 * Typical usage:
 * - Development: Use a console or no-op tracer
 * - Testing: Use a no-op tracer or mock
 * - Production: Use an OpenTelemetry or other tracing backend
 * All without changing application code (just switch the configured adapter).
 *
 * @template TAdapters - Union type of registered adapter names (e.g., "otel" | "no-op")
 *
 * IMPORT_PATH: `"eridu-tech/tracer/contracts"`
 * @group Contracts
 */
export type ITracerResolver<TAdapters extends string = string> = ITracer & {
    /**
     * Retrieves a tracer by adapter name.
     * If no adapter name is provided, uses the default registered adapter.
     *
     * @param adapterName - The name of the adapter to retrieve (optional). If not provided, uses the default adapter.
     * @returns The requested tracer instance.
     *
     * @throws {UnregisteredAdapterError} If the specified adapter name is not registered.
     * @throws {DefaultAdapterNotDefinedError} If no adapter name is provided and no default adapter is defined.
     */
    use(adapterName?: TAdapters): ITracer;
};
