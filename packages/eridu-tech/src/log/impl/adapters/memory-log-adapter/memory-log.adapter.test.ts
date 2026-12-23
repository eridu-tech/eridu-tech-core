import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { AlsExecutionContextAdapter } from "@/execution-context/impl/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/impl/core/_module-exports.js";
import { LOG_LEVEL } from "@/log/contracts/_module-exports.js";
import { Log } from "@/log/impl/core/_module-exports.js";
import { MemoryLogAdapter } from "@/log/impl/adapters/memory-log-adapter/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

const LOGGED_AT = 1_700_000_000_000;

describe("class: MemoryLogAdapter", { tags: ["Memory", "Implementations", "Log"] }, () => {
    beforeEach(() => {
        vi.useFakeTimers({
            now: LOGGED_AT,
            toFake: ["Date", "performance"],
        });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    test("Should start with no entries", () => {
        const adapter = new MemoryLogAdapter();

        expect(adapter.entries).toEqual([]);
    });

    test("Should store the entry", () => {
        const adapter = new MemoryLogAdapter();
        const data = {
            level: LOG_LEVEL.INFO,
            loggedAt: LOGGED_AT,
            messages: ["hello"],
        };

        adapter.log(data);

        expect(adapter.entries).toEqual([data]);
    });

    test("Should store entries in the order they were logged", () => {
        const adapter = new MemoryLogAdapter();
        const first = {
            level: LOG_LEVEL.INFO,
            loggedAt: LOGGED_AT,
            messages: ["first"],
        };
        const second = {
            level: LOG_LEVEL.INFO,
            loggedAt: LOGGED_AT,
            messages: ["second"],
        };

        adapter.log(first);
        adapter.log(second);

        expect(adapter.entries).toStrictEqual([first, second]);
    });

    test("Should keep every field of the entry", () => {
        const adapter = new MemoryLogAdapter();
        const error = new Error("boom");
        const data = {
            level: LOG_LEVEL.INFO,
            loggedAt: LOGGED_AT,
            messages: ["hello"],
            group: "auth",
            metadata: { requestId: "r1" },
            error,
            spans: { db: TimeSpan.fromMilliseconds(12) },
        };

        adapter.log(data);

        expect(adapter.entries[0]).toBe(data);
    });

    test("Should store entries logged through a Log", () => {
        const adapter = new MemoryLogAdapter();
        const log = new Log({
            adapter,
            executionContext: new ExecutionContext({
                adapter: new AlsExecutionContextAdapter(),
            }),
        });

        log.info(["hello"]);

        expect(adapter.entries).toHaveLength(1);
        expect(adapter.entries[0]?.level).toBe(LOG_LEVEL.INFO);
        expect(adapter.entries[0]?.messages).toEqual(["hello"]);
        expect(adapter.entries[0]?.loggedAt).toBe(LOGGED_AT);
    });

    test("Should clear every stored entry", () => {
        const adapter = new MemoryLogAdapter();
        adapter.log({
            level: LOG_LEVEL.INFO,
            loggedAt: LOGGED_AT,
            messages: ["hello"],
        });

        adapter.clear();

        expect(adapter.entries).toEqual([]);
    });
});
