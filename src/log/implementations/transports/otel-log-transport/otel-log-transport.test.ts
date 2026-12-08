import { SeverityNumber } from "@opentelemetry/api";
import {
    InMemoryLogRecordExporter,
    LoggerProvider,
    SimpleLogRecordProcessor,
} from "@opentelemetry/sdk-logs";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { LOG_LEVEL } from "@/log/contracts/_module-exports.js";
import { OtelLogTransport } from "@/log/implementations/transports/otel-log-transport/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

import type { Logger } from "@opentelemetry/api";

import type { LogSpans } from "@/log/contracts/_module-exports.js";

const LOGGED_AT = 1_700_000_000_000;

describe(
    "class: OtelLogTransport",
    { tags: ["Implementations", "Log"] },
    () => {
        let exporter: InMemoryLogRecordExporter;
        let log: Logger;
        let transport: OtelLogTransport;

        beforeEach(() => {
            vi.useFakeTimers({
                now: LOGGED_AT,
                toFake: ["Date", "performance"],
            });

            exporter = new InMemoryLogRecordExporter();
            const provider = new LoggerProvider({
                processors: [
                    new SimpleLogRecordProcessor({
                        exporter,
                    }),
                ],
            });
            log = provider.getLogger("test");
            transport = new OtelLogTransport({ log });
        });

        afterEach(() => {
            vi.useRealTimers();
        });

        test.each([
            {
                level: LOG_LEVEL.DEBUG,
                severityNumber: SeverityNumber.DEBUG,
                severityText: "debug",
            },
            {
                level: LOG_LEVEL.VERBOSE,
                severityNumber: SeverityNumber.TRACE,
                severityText: "verbose",
            },
            {
                level: LOG_LEVEL.INFO,
                severityNumber: SeverityNumber.INFO,
                severityText: "info",
            },
            {
                level: LOG_LEVEL.WARN,
                severityNumber: SeverityNumber.WARN,
                severityText: "warn",
            },
            {
                level: LOG_LEVEL.ERROR,
                severityNumber: SeverityNumber.ERROR,
                severityText: "error",
            },
            {
                level: LOG_LEVEL.FATAL,
                severityNumber: SeverityNumber.FATAL,
                severityText: "fatal",
            },
        ] as const)(
            "Should write $level entries with severity $severityText",
            ({ level, severityNumber, severityText }) => {
                transport.log({
                    level,
                    loggedAt: LOGGED_AT,
                    messages: ["hello"],
                });

                const records = exporter.getFinishedLogRecords();
                expect(records).toHaveLength(1);
                expect(records[0]?.severityNumber).toBe(severityNumber);
                expect(records[0]?.severityText).toBe(severityText);
            },
        );

        test("Should pass messages through unchanged as the body", () => {
            const messages = [
                "hello",
                42,
                true,
                null,
                undefined,
                { first: "x" },
            ];
            transport.log({
                level: LOG_LEVEL.INFO,
                loggedAt: LOGGED_AT,
                messages,
            });

            expect(exporter.getFinishedLogRecords()[0]?.body).toEqual(messages);
        });

        test("Should forward the entry only once", () => {
            transport.log({
                level: LOG_LEVEL.INFO,
                loggedAt: LOGGED_AT,
                messages: ["hello"],
            });

            expect(exporter.getFinishedLogRecords()).toHaveLength(1);
        });

        test("Should attach metadata and spans as attributes", () => {
            transport.log({
                level: LOG_LEVEL.INFO,
                loggedAt: LOGGED_AT,
                messages: ["hello"],
                metadata: { requestId: "abc" },
                spans: {
                    db: TimeSpan.fromMilliseconds(12),
                    http: TimeSpan.fromMilliseconds(250),
                },
            });

            expect(exporter.getFinishedLogRecords()[0]?.attributes).toEqual({
                metadata: { requestId: "abc" },
                spans: { db: 12, http: 250 },
            });
        });

        test("Should attach the group as an attribute", () => {
            transport.log({
                level: LOG_LEVEL.INFO,
                loggedAt: LOGGED_AT,
                messages: ["hello"],
                group: "auth",
            });

            expect(exporter.getFinishedLogRecords()[0]?.attributes).toEqual({
                group: "auth",
            });
        });

        test("Should stamp the record with the mocked time", () => {
            transport.log({
                level: LOG_LEVEL.INFO,
                loggedAt: LOGGED_AT,
                messages: ["hello"],
            });

            expect(exporter.getFinishedLogRecords()[0]?.hrTime).toStrictEqual([
                LOGGED_AT / 1_000,
                0,
            ]);
        });

        test("Should attach the error as an attribute", () => {
            const error = { reason: "card_declined" };
            transport.log({
                level: LOG_LEVEL.ERROR,
                loggedAt: LOGGED_AT,
                messages: ["hello"],
                error,
            });

            expect(exporter.getFinishedLogRecords()[0]?.attributes).toEqual({
                error,
            });
        });

        test("Should output an empty spans object when there are no spans", () => {
            transport.log({
                level: LOG_LEVEL.INFO,
                loggedAt: LOGGED_AT,
                messages: ["hello"],
                spans: {},
            });

            expect(exporter.getFinishedLogRecords()[0]?.attributes).toEqual({
                spans: {},
            });
        });

        test("Should omit the spans attribute when the entry has none", () => {
            transport.log({
                level: LOG_LEVEL.INFO,
                loggedAt: LOGGED_AT,
                messages: ["hello"],
            });

            expect(exporter.getFinishedLogRecords()[0]?.attributes).toEqual({});
        });

        test("Should drop spans without a value", () => {
            const spans: LogSpans = {
                db: undefined,
                http: TimeSpan.fromMilliseconds(5),
            };
            transport.log({
                level: LOG_LEVEL.INFO,
                loggedAt: LOGGED_AT,
                messages: ["hello"],
                spans,
            });

            expect(exporter.getFinishedLogRecords()[0]?.attributes).toEqual({
                spans: { http: 5 },
            });
        });
    },
);
