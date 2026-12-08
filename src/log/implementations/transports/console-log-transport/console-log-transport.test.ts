import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { LOG_LEVEL } from "@/log/contracts/_module-exports.js";
import { ConsoleLogTransport } from "@/log/implementations/transports/console-log-transport/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { MockInstance } from "vitest";

import type { LogSpans } from "@/log/contracts/_module-exports.js";

const LOGGED_AT = 1_700_000_000_000;

type ConsoleMethod = "debug" | "info" | "warn" | "error" | "trace";

type ConsoleSpy = MockInstance<(...data: Array<unknown>) => void>;

describe(
    "class: ConsoleLogTransport",
    { tags: ["Implementations", "Log"] },
    () => {
        let consoleSpy: Record<ConsoleMethod, ConsoleSpy>;

        beforeEach(() => {
            vi.useFakeTimers({
                now: LOGGED_AT,
                toFake: ["Date", "performance"],
            });
            consoleSpy = {
                debug: vi.spyOn(console, "debug").mockImplementation(() => {}),
                info: vi.spyOn(console, "info").mockImplementation(() => {}),
                warn: vi.spyOn(console, "warn").mockImplementation(() => {}),
                error: vi.spyOn(console, "error").mockImplementation(() => {}),
                trace: vi.spyOn(console, "trace").mockImplementation(() => {}),
            };
        });

        afterEach(() => {
            vi.useRealTimers();
            vi.restoreAllMocks();
        });

        describe("method: log", () => {
            test.each([
                { level: LOG_LEVEL.DEBUG, consoleMethod: "debug" },
                { level: LOG_LEVEL.VERBOSE, consoleMethod: "trace" },
                { level: LOG_LEVEL.INFO, consoleMethod: "info" },
                { level: LOG_LEVEL.WARN, consoleMethod: "warn" },
                { level: LOG_LEVEL.ERROR, consoleMethod: "error" },
                { level: LOG_LEVEL.FATAL, consoleMethod: "error" },
            ] as const)(
                "Should write $level entries with console.$consoleMethod",
                ({ level, consoleMethod }) => {
                    new ConsoleLogTransport().log({
                        level,
                        loggedAt: LOGGED_AT,
                        messages: ["hello"],
                    });

                    expect(consoleSpy[consoleMethod]).toHaveBeenCalledTimes(1);

                    const otherMethods = (
                        ["debug", "info", "warn", "error", "trace"] as const
                    ).filter((method) => {
                        return method !== consoleMethod;
                    });
                    for (const otherMethod of otherMethods) {
                        expect(consoleSpy[otherMethod]).not.toHaveBeenCalled();
                    }
                },
            );

            test("Should pass messages, metadata, and level through unchanged", () => {
                const messages = ["first", { second: true }];
                const metadata = { requestId: "abc" };

                new ConsoleLogTransport().log({
                    level: LOG_LEVEL.INFO,
                    loggedAt: LOGGED_AT,
                    messages,
                    metadata,
                });

                expect(consoleSpy.info).toHaveBeenLastCalledWith({
                    level: LOG_LEVEL.INFO,
                    loggedAt: new Date(LOGGED_AT),
                    messages,
                    metadata,
                });
            });

            test("Should pass the group through unchanged", () => {
                new ConsoleLogTransport().log({
                    level: LOG_LEVEL.INFO,
                    loggedAt: LOGGED_AT,
                    messages: ["hello"],
                    group: "auth",
                });

                expect(consoleSpy.info).toHaveBeenLastCalledWith(
                    expect.objectContaining({ group: "auth" }),
                );
            });

            test("Should pass the error through unchanged", () => {
                const error = new Error("card_declined");

                new ConsoleLogTransport().log({
                    level: LOG_LEVEL.ERROR,
                    loggedAt: LOGGED_AT,
                    messages: ["hello"],
                    error,
                });

                expect(consoleSpy.error).toHaveBeenLastCalledWith(
                    expect.objectContaining({ error }),
                );
            });

            test("Should pass the error of every failure level", () => {
                const error = new Error("boom");

                new ConsoleLogTransport().log({
                    level: LOG_LEVEL.WARN,
                    loggedAt: LOGGED_AT,
                    messages: ["hello"],
                    error,
                });
                new ConsoleLogTransport().log({
                    level: LOG_LEVEL.ERROR,
                    loggedAt: LOGGED_AT,
                    messages: ["hello"],
                    error,
                });
                new ConsoleLogTransport().log({
                    level: LOG_LEVEL.FATAL,
                    loggedAt: LOGGED_AT,
                    messages: ["hello"],
                    error,
                });

                expect(consoleSpy.warn).toHaveBeenLastCalledWith(
                    expect.objectContaining({ error }),
                );
                expect(consoleSpy.error).toHaveBeenCalledTimes(2);
                expect(consoleSpy.error).toHaveBeenNthCalledWith(
                    1,
                    expect.objectContaining({ error }),
                );
                expect(consoleSpy.error).toHaveBeenNthCalledWith(
                    2,
                    expect.objectContaining({ error }),
                );
            });

            test("Should pass a non-Error value through", () => {
                new ConsoleLogTransport().log({
                    level: LOG_LEVEL.ERROR,
                    loggedAt: LOGGED_AT,
                    messages: ["hello"],
                    error: "declined",
                });

                expect(consoleSpy.error).toHaveBeenLastCalledWith(
                    expect.objectContaining({ error: "declined" }),
                );
            });

            test("Should pass a null error through", () => {
                new ConsoleLogTransport().log({
                    level: LOG_LEVEL.ERROR,
                    loggedAt: LOGGED_AT,
                    messages: ["hello"],
                    error: null,
                });

                expect(consoleSpy.error).toHaveBeenLastCalledWith(
                    expect.objectContaining({ error: null }),
                );
            });

            test("Should omit the group and the error when they are not present", () => {
                new ConsoleLogTransport().log({
                    level: LOG_LEVEL.INFO,
                    loggedAt: LOGGED_AT,
                    messages: ["hello"],
                });

                const [output] = consoleSpy.info.mock.calls[0] as [object];
                expect(output).not.toHaveProperty("group");
                expect(output).not.toHaveProperty("error");
                expect(output).not.toHaveProperty("metadata");
            });

            test("Should convert loggedAt into a Date", () => {
                new ConsoleLogTransport().log({
                    level: LOG_LEVEL.INFO,
                    loggedAt: LOGGED_AT,
                    messages: ["hello"],
                });

                expect(consoleSpy.info).toHaveBeenLastCalledWith(
                    expect.objectContaining({
                        loggedAt: new Date(LOGGED_AT),
                    }),
                );
            });

            test("Should convert spans into milliseconds", () => {
                new ConsoleLogTransport().log({
                    level: LOG_LEVEL.INFO,
                    loggedAt: LOGGED_AT,
                    messages: ["hello"],
                    spans: {
                        db: TimeSpan.fromMilliseconds(12),
                        http: TimeSpan.fromMilliseconds(250),
                    },
                });

                expect(consoleSpy.info).toHaveBeenLastCalledWith(
                    expect.objectContaining({
                        spans: { db: 12, http: 250 },
                    }),
                );
            });

            test("Should output an empty spans object when there are no spans", () => {
                new ConsoleLogTransport().log({
                    level: LOG_LEVEL.INFO,
                    loggedAt: LOGGED_AT,
                    messages: ["hello"],
                    spans: {},
                });

                expect(consoleSpy.info).toHaveBeenLastCalledWith(
                    expect.objectContaining({ spans: {} }),
                );
            });

            test("Should omit the spans when the entry has none", () => {
                new ConsoleLogTransport().log({
                    level: LOG_LEVEL.INFO,
                    loggedAt: LOGGED_AT,
                    messages: ["hello"],
                });

                const [output] = consoleSpy.info.mock.calls[0] as [object];
                expect(output).not.toHaveProperty("spans");
            });

            test("Should drop spans without a value", () => {
                new ConsoleLogTransport().log({
                    level: LOG_LEVEL.INFO,
                    loggedAt: LOGGED_AT,
                    messages: ["hello"],
                    spans: {
                        db: undefined,
                        http: TimeSpan.fromMilliseconds(5),
                    },
                });

                expect(consoleSpy.info).toHaveBeenLastCalledWith(
                    expect.objectContaining({ spans: { http: 5 } }),
                );
            });

            test("Should output the whole entry when every optional field is set", () => {
                const messages = ["failed", { orderId: "o-1" }];
                const metadata = { requestId: "abc" };
                const error = new Error("boom");
                const spans: LogSpans = { db: TimeSpan.fromMilliseconds(12) };

                new ConsoleLogTransport().log({
                    level: LOG_LEVEL.ERROR,
                    loggedAt: LOGGED_AT,
                    messages,
                    group: "payments",
                    metadata,
                    error,
                    spans,
                });

                expect(consoleSpy.error).toHaveBeenLastCalledWith({
                    level: LOG_LEVEL.ERROR,
                    group: "payments",
                    loggedAt: new Date(LOGGED_AT),
                    messages,
                    metadata,
                    error,
                    spans: { db: 12 },
                });
            });

            test("Should forward the group at any level", () => {
                new ConsoleLogTransport().log({
                    level: LOG_LEVEL.WARN,
                    loggedAt: LOGGED_AT,
                    messages: ["hello"],
                    group: "auth",
                });

                expect(consoleSpy.warn).toHaveBeenLastCalledWith(
                    expect.objectContaining({ group: "auth" }),
                );
            });

            test("Should not mutate the entry", () => {
                const spans: LogSpans = { db: TimeSpan.fromMilliseconds(12) };
                const data = {
                    level: LOG_LEVEL.INFO,
                    loggedAt: LOGGED_AT,
                    messages: ["hello"],
                    error: new Error("boom"),
                    group: "auth",
                    spans,
                };

                new ConsoleLogTransport().log(data);

                expect(data.spans).toBe(spans);
                expect(data.spans["db"]).toBeInstanceOf(TimeSpan);
                expect(data.group).toBe("auth");
                expect(data.error).toBeInstanceOf(Error);
            });
        });
    },
);
