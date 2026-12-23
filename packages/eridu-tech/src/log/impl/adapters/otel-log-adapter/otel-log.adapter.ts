/**
 * @module Log
 */

import { logs, SeverityNumber } from "@opentelemetry/api";

import type { Logger } from "@opentelemetry/api";

import type {
    AllLogLevels,
    ILogAdapter,
    LogData,
    LogSpans,
} from "@/log/contracts/_module-exports.js";

/**
 * Configuration for `OtelLogAdapter`.
 *
 * IMPORT_PATH: `"eridu-tech/log/otel-log-adapter"`
 * @group Adapters
 */
export type OtelLogAdapterSettings = {
    /**
     * The OpenTelemetry Logger that receives the entries.
     *
     * @default
     * ```ts
     * import { logs } from "@opentelemetry/api";
     *
     * logs.getLogger("eridu-tech")
     * ```
     */
    log?: Logger;
};

/**
 * Forwards log entries to an OpenTelemetry `Log`.
 *
 * Levels map to OTel severities (`verbose` maps to `TRACE`), messages become
 * the record `body`, and `group`, `metadata`, `error`, and spans in
 * milliseconds are attached as attributes.
 *
 * IMPORT_PATH: `"eridu-tech/log/otel-log-adapter"`
 * @group Adapters
 */
export class OtelLogAdapter implements ILogAdapter {
    static #logLayerLevels: Record<AllLogLevels, SeverityNumber> = {
        fatal: SeverityNumber.FATAL,
        error: SeverityNumber.ERROR,
        warn: SeverityNumber.WARN,
        info: SeverityNumber.INFO,
        debug: SeverityNumber.DEBUG,
        verbose: SeverityNumber.TRACE,
    };

    static #getSeverityNumber(level: AllLogLevels): SeverityNumber {
        return OtelLogAdapter.#logLayerLevels[level];
    }

    readonly #otelLogger: Logger;

    constructor(settings: OtelLogAdapterSettings = {}) {
        const { log = logs.getLogger("eridu-tech") } = settings;

        this.#otelLogger = log;
    }

    #spansToMilliseconds(spans: LogSpans): Partial<Record<string, number>> {
        return Object.fromEntries(
            Object.entries(spans)
                .map(([key, value]) => {
                    return [key, value?.toMilliseconds()] as const;
                })
                .filter(([_key, value]) => {
                    return value !== undefined;
                }),
        );
    }

    log(data: LogData): void {
        const { spans, metadata, error, level, messages, group } = data;
        const newSpans = spans === undefined ? undefined : this.#spansToMilliseconds(spans);

        this.#otelLogger.emit({
            severityNumber: OtelLogAdapter.#getSeverityNumber(level),
            severityText: level,
            body: messages,
            attributes: {
                metadata,
                error,
                group,
                spans: newSpans,
            },
        });
    }
}
