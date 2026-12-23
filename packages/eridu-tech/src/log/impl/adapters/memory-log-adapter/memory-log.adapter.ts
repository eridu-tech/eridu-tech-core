/**
 * @module Log
 */

import type { ReadonlyDeep } from "type-fest";

import type { ILogAdapter, LogData } from "@/log/contracts/_module-exports.js";

/**
 * Stores every entry in memory.
 *
 * Useful in tests to assert on the entries a log produced.
 *
 * IMPORT_PATH: `"eridu-tech/log/memory-log-adapter"`
 * @group Adapters
 */
export class MemoryLogAdapter implements ILogAdapter {
    readonly #logEntries: Array<LogData> = [];

    /**
     * Entries received so far, in the order they were logged.
     */
    get entries(): ReadonlyArray<ReadonlyDeep<LogData>> {
        return this.#logEntries;
    }

    log(data: LogData): void {
        this.#logEntries.push(data);
    }

    /**
     * Removes every stored entry.
     */
    clear(): void {
        this.#logEntries.length = 0;
    }
}
