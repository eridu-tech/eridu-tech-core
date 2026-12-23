import { BlankTransport, LogLayer } from "loglayer";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { LOG_LEVEL } from "@/log/contracts/_module-exports.js";
import { LogLayerLogAdapter } from "@/log/impl/adapters/loglayer-log-adapter/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

import type { LogLayerTransportParams } from "loglayer";

import type { LogSpans } from "@/log/contracts/_module-exports.js";

const LOGGED_AT = 1_700_000_000_000;

describe("class: LogLayerLogAdapter", { tags: ["Implementations", "Log"] }, () => {
    let captured: Array<LogLayerTransportParams>;
    let log: LogLayer;
    let logAdapter: LogLayerLogAdapter;

    beforeEach(() => {
        vi.useFakeTimers({
            now: LOGGED_AT,
            toFake: ["Date", "performance"],
        });

        captured = [];
        log = new LogLayer({
            transport: new BlankTransport({
                shipToLogger: (params) => {
                    captured.push(params);
                    return [];
                },
            }),
        });
        logAdapter = new LogLayerLogAdapter({ log });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    test.each([
        { level: LOG_LEVEL.DEBUG, logLayerLevel: "debug" },
        { level: LOG_LEVEL.VERBOSE, logLayerLevel: "trace" },
        { level: LOG_LEVEL.INFO, logLayerLevel: "info" },
        { level: LOG_LEVEL.WARN, logLayerLevel: "warn" },
        { level: LOG_LEVEL.ERROR, logLayerLevel: "error" },
        { level: LOG_LEVEL.FATAL, logLayerLevel: "fatal" },
    ] as const)(
        "Should write $level entries at the $logLayerLevel LogLayer level",
        ({ level, logLayerLevel }) => {
            logAdapter.log({
                level,
                loggedAt: LOGGED_AT,
                messages: ["hello"],
            });

            expect(captured).toHaveLength(1);
            expect(captured[0]?.logLevel).toBe(logLayerLevel);
        },
    );

    test("Should pass messages through unchanged", () => {
        const messages = ["hello", 42, true, null, undefined, { first: "x" }];
        logAdapter.log({
            level: LOG_LEVEL.INFO,
            loggedAt: LOGGED_AT,
            messages,
        });

        expect(captured[0]?.messages).toEqual(messages);
    });

    test("Should forward the entry only once", () => {
        logAdapter.log({
            level: LOG_LEVEL.INFO,
            loggedAt: LOGGED_AT,
            messages: ["hello"],
        });

        expect(captured).toHaveLength(1);
    });

    test("Should nest metadata under attributes and attach loggedAt and spans", () => {
        logAdapter.log({
            level: LOG_LEVEL.INFO,
            loggedAt: LOGGED_AT,
            messages: ["hello"],
            metadata: { requestId: "abc" },
            spans: {
                db: TimeSpan.fromMilliseconds(12),
                http: TimeSpan.fromMilliseconds(250),
            },
        });

        expect(captured[0]?.metadata).toEqual({
            attributes: { requestId: "abc" },
            loggedAt: new Date(LOGGED_AT),
            spans: { db: 12, http: 250 },
        });
    });

    test("Should output an empty spans object when there are no spans", () => {
        logAdapter.log({
            level: LOG_LEVEL.INFO,
            loggedAt: LOGGED_AT,
            messages: ["hello"],
            spans: {},
        });

        expect(captured[0]?.metadata).toEqual({
            attributes: undefined,
            loggedAt: new Date(LOGGED_AT),
            spans: {},
        });
    });

    test("Should leave the spans undefined when the entry has none", () => {
        logAdapter.log({
            level: LOG_LEVEL.INFO,
            loggedAt: LOGGED_AT,
            messages: ["hello"],
        });

        expect(captured[0]?.metadata?.["spans"]).toBeUndefined();
    });

    test("Should leave attributes undefined when the entry has no metadata", () => {
        logAdapter.log({
            level: LOG_LEVEL.INFO,
            loggedAt: LOGGED_AT,
            messages: ["hello"],
        });

        expect(captured[0]?.metadata?.["attributes"]).toBeUndefined();
    });

    test("Should drop spans without a value", () => {
        const spans: LogSpans = {
            db: undefined,
            http: TimeSpan.fromMilliseconds(5),
        };
        logAdapter.log({
            level: LOG_LEVEL.INFO,
            loggedAt: LOGGED_AT,
            messages: ["hello"],
            spans,
        });

        expect(captured[0]?.metadata).toEqual({
            attributes: undefined,
            loggedAt: new Date(LOGGED_AT),
            spans: { http: 5 },
        });
    });

    test("Should omit loggedAt when includeLoggedAt is false", () => {
        logAdapter = new LogLayerLogAdapter({
            log,
            includeLoggedAt: false,
        });

        logAdapter.log({
            level: LOG_LEVEL.INFO,
            loggedAt: LOGGED_AT,
            messages: ["hello"],
            spans: {},
        });

        expect(captured[0]?.metadata).toEqual({
            attributes: undefined,
            spans: {},
        });
    });

    test("Should prefix the messages with the group", () => {
        logAdapter.log({
            level: LOG_LEVEL.INFO,
            loggedAt: LOGGED_AT,
            messages: ["hello"],
            group: "auth",
        });

        expect(captured).toHaveLength(1);
        expect(captured[0]?.messages).toEqual(["[auth] hello"]);
    });

    test("Should not prefix the messages without a group", () => {
        logAdapter.log({
            level: LOG_LEVEL.INFO,
            loggedAt: LOGGED_AT,
            messages: ["hello"],
        });

        expect(captured[0]?.messages).toEqual(["hello"]);
    });

    test("Should forward the error of the entry", () => {
        const error = new Error("boom");

        logAdapter.log({
            level: LOG_LEVEL.ERROR,
            loggedAt: LOGGED_AT,
            messages: ["hello"],
            error,
        });

        expect(captured[0]?.error).toBe(error);
    });

    test("Should leave the error undefined when the entry has none", () => {
        logAdapter.log({
            level: LOG_LEVEL.INFO,
            loggedAt: LOGGED_AT,
            messages: ["hello"],
        });

        expect(captured[0]?.error).toBeUndefined();
    });
});
