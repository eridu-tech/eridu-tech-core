import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import { LOG_LEVEL } from "@/log/contracts/_module-exports.js";
import { Log } from "@/log/implementations/derivables/_module-exports.js";
import { MemoryLogTransport } from "@/log/implementations/transports/memory-log-transport/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

const LOGGED_AT = 1_700_000_000_000;

describe(
    "class: MemoryLogTransport",
    { tags: ["Memory", "Implementations", "Log"] },
    () => {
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
            const transport = new MemoryLogTransport();

            expect(transport.entries).toEqual([]);
        });

        test("Should store the entry", () => {
            const transport = new MemoryLogTransport();
            const data = {
                level: LOG_LEVEL.INFO,
                loggedAt: LOGGED_AT,
                messages: ["hello"],
            };

            transport.log(data);

            expect(transport.entries).toEqual([data]);
        });

        test("Should store entries in the order they were logged", () => {
            const transport = new MemoryLogTransport();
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

            transport.log(first);
            transport.log(second);

            expect(transport.entries).toStrictEqual([first, second]);
        });

        test("Should keep every field of the entry", () => {
            const transport = new MemoryLogTransport();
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

            transport.log(data);

            expect(transport.entries[0]).toBe(data);
        });

        test("Should store entries logged through a Log", () => {
            const transport = new MemoryLogTransport();
            const log = new Log({
                transport,
                executionContext: new ExecutionContext({
                    adapter: new AlsExecutionContextAdapter(),
                }),
            });

            log.info(["hello"]);

            expect(transport.entries).toHaveLength(1);
            expect(transport.entries[0]?.level).toBe(LOG_LEVEL.INFO);
            expect(transport.entries[0]?.messages).toEqual(["hello"]);
            expect(transport.entries[0]?.loggedAt).toBe(LOGGED_AT);
        });

        test("Should clear every stored entry", () => {
            const transport = new MemoryLogTransport();
            transport.log({
                level: LOG_LEVEL.INFO,
                loggedAt: LOGGED_AT,
                messages: ["hello"],
            });

            transport.clear();

            expect(transport.entries).toEqual([]);
        });
    },
);
