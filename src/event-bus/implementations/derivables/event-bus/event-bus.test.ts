import { EventEmitter } from "node:events";

import { describe, test, beforeEach, expect, vi } from "vitest";
import { z } from "zod";

import {
    UnableToAddListenerEventBusError,
    UnableToDispatchEventBusError,
} from "@/event-bus/contracts/_module-exports.js";
import { eventToken } from "@/event-bus/contracts/event-bus.contract.js";
import { MemoryEventBusAdapter } from "@/event-bus/implementations/adapters/memory-event-bus-adapter/memory-event-bus-adapter.js";
import { NoOpEventBusAdapter } from "@/event-bus/implementations/adapters/no-op-event-bus-adapter/_module-exports.js";
import { EventBus } from "@/event-bus/implementations/derivables/event-bus/event-bus.js";
import { eventBusTestSuite } from "@/event-bus/implementations/test-utilities/_module-exports.js";
import { ValidationError } from "@/utilities/_module-exports.js";

describe(
    "class: EventBus",
    { tags: ["Memory", "Derivables", "Implementations", "EventBus"] },
    () => {
        let eventEmitter: EventEmitter;
        beforeEach(() => {
            eventEmitter = new EventEmitter();
        });
        eventBusTestSuite({
            test,
            expect,
            describe,
            beforeEach,
            createEventBus: () =>
                new EventBus({
                    adapter: new MemoryEventBusAdapter({ eventEmitter }),
                }),
        });
        describe("Unexpected adapter error handling:", () => {
            test("Should reject with UnableToDispatchEventBusError when adapter dispatch fails", async () => {
                const unexpectedError = new Error("Unexpected adapter error");
                const adapter = new NoOpEventBusAdapter();
                vi.spyOn(adapter, "dispatch").mockRejectedValue(
                    unexpectedError,
                );
                const eventBus = new EventBus({ adapter });
                const token = eventToken("my-event");

                const promise = eventBus.dispatch(token, {});

                await expect(promise).rejects.toThrow(
                    UnableToDispatchEventBusError,
                );
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
            test("Should reject with UnableToAddListenerEventBusError when adapter addListener fails", async () => {
                const unexpectedError = new Error("Unexpected adapter error");
                const adapter = new NoOpEventBusAdapter();
                vi.spyOn(adapter, "addListener").mockRejectedValue(
                    unexpectedError,
                );
                const eventBus = new EventBus({ adapter });
                const token = eventToken("my-event");

                const promise = eventBus.addListener(token, () => {});

                await expect(promise).rejects.toThrow(
                    UnableToAddListenerEventBusError,
                );
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
        });

        describe("token schema validation", () => {
            type UserEvent = {
                userId: string;
            };
            const passingSchema = z.object({
                userId: z.string().min(3),
            });
            const failingSchema = z.object({
                userId: z.string().min(100),
            });
            const passingToken = {
                ...eventToken<UserEvent>("user.created"),
                schema: passingSchema,
            };
            const failingToken = {
                ...eventToken<UserEvent>("user.created"),
                schema: failingSchema,
            };

            test("Should dispatch valid event data", async () => {
                const eventBus = new EventBus({
                    adapter: new MemoryEventBusAdapter({ eventEmitter }),
                });

                await expect(
                    eventBus.dispatch(passingToken, { userId: "123" }),
                ).resolves.toBeUndefined();
            });
            test("Should throw ValidationError when dispatch event data is invalid", async () => {
                const eventBus = new EventBus({
                    adapter: new MemoryEventBusAdapter({ eventEmitter }),
                });

                await expect(
                    eventBus.dispatch(failingToken, { userId: "123" }),
                ).rejects.toThrow(ValidationError);
            });
        });
    },
);
