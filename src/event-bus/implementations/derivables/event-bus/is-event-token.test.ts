/**
 * @module EventBus
 */

import { describe, expect, test } from "vitest";

import { eventToken } from "@/event-bus/contracts/event-bus.contract.js";
import { isEventToken } from "@/event-bus/implementations/derivables/event-bus/is-event-token.js";

describe(
    "function: isEventToken",
    { tags: ["Derivables", "Implementations", "EventBus"] },
    () => {
        test("Should return true for an EventToken", () => {
            expect(isEventToken(eventToken("my-event"))).toBe(true);
        });
        test("Should return true for an EventToken with a schema", () => {
            const token = {
                ...eventToken<{ value: string }>("my-event"),
                schema: {
                    "~standard": {
                        version: 1 as const,
                        vendor: "test",
                        validate: () => ({ value: { value: "a" } }),
                    },
                },
            };
            expect(isEventToken(token)).toBe(true);
        });
        test("Should return false for a token map", () => {
            expect(
                isEventToken({
                    add: eventToken("add"),
                    subtract: eventToken("subtract"),
                }),
            ).toBe(false);
        });
        test("Should return false for null and undefined", () => {
            expect(isEventToken(null)).toBe(false);
            expect(isEventToken(undefined)).toBe(false);
        });
        test("Should return false for primitives", () => {
            expect(isEventToken("my-event")).toBe(false);
            expect(isEventToken(1)).toBe(false);
            expect(isEventToken(true)).toBe(false);
        });
        test("Should return false for objects without a string eventName", () => {
            expect(isEventToken({})).toBe(false);
            expect(isEventToken({ eventName: 1 })).toBe(false);
        });
    },
);
