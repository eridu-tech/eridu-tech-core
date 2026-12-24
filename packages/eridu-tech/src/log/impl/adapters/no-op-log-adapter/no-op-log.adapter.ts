import type { ILogAdapter, LogData } from "@/log/contracts/_module-exports.js";

/**
 * Drops every entry.
 *
 * Useful when logging is switched off or in tests.
 */
export class NoOpLogAdapter implements ILogAdapter {
    log(_data: LogData): void {}
}
