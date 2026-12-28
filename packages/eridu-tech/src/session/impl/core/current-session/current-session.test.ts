import { beforeEach, describe, expect, test, vi } from "vite-plus/test";
import { z } from "zod";

import { MemoryCacheAdapter } from "@/cache/impl/adapters/memory-cache-adapter/_module-exports.js";
import { KeyNotFoundSessionError, sessionToken } from "@/session/contracts/_module-exports.js";
import { CacheSessionAdapter } from "@/session/impl/adapters/cache-session-adapter/_module-exports.js";
import { CurrentSession } from "@/session/impl/core/current-session/_module.js";
import { Session } from "@/session/impl/core/session/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { ValidationError } from "@/utilities/impl/core/_module-exports.js";

import type { ICurrentSession, ISession } from "@/session/contracts/_module-exports.js";

describe("class: CurrentSession", { tags: ["Memory", "Core", "Impl", "Session"] }, () => {
    let store: ISession;
    let currentSession: CurrentSession;

    beforeEach(() => {
        store = new Session({
            adapter: new CacheSessionAdapter({
                adapter: new MemoryCacheAdapter(),
            }),
        });
        currentSession = new CurrentSession({
            id: "session-id",
            session: store,
            map: new Map(),
        });
    });

    describe("getter: id", () => {
        test("Should expose the configured id", () => {
            expect(currentSession.id).toBe("session-id");
        });
    });

    describe("method: [Symbol.iterator]", () => {
        test("Should yield a key and value for each entry", () => {
            currentSession.put("name", "Ada");
            currentSession.put(sessionToken("age"), 30);

            expect([...currentSession]).toEqual([
                ["name", "Ada"],
                ["age", 30],
            ]);
        });
    });

    describe("method: keys", () => {
        test("Should yield keys in insertion order", () => {
            currentSession.put("name", "Ada");
            currentSession.put("age", 30);

            expect([...currentSession.keys()]).toEqual(["name", "age"]);
        });
    });

    describe("method: values", () => {
        test("Should yield values in insertion order", () => {
            currentSession.put("name", "Ada");
            currentSession.put("age", 30);

            expect([...currentSession.values()]).toEqual(["Ada", 30]);
        });
    });

    describe("method: contains", () => {
        test("Should match a value or a predicate", () => {
            const numbersToken = sessionToken<Array<number>>("numbers");
            currentSession.put("names", ["alice", "bob", "charlie"]);
            currentSession.put(numbersToken, [1, 2, 3, 4]);

            expect(currentSession.contains("names", "bob")).toBe(true);
            expect(currentSession.contains("names", "dave")).toBe(false);
            expect(currentSession.contains(numbersToken, (value) => value > 3)).toBe(true);
        });

        test("Should return false when the key is missing", () => {
            expect(currentSession.contains("missing", "value")).toBe(false);
        });
    });

    describe("method: exists", () => {
        test("Should return whether the key has a value", () => {
            currentSession.put("key", false);

            expect(currentSession.exists("key")).toBe(true);
            expect(currentSession.missing("key")).toBe(false);
            expect(currentSession.exists("missing")).toBe(false);
        });
    });

    describe("method: get", () => {
        test("Should return the value when the key exists", () => {
            currentSession.put("key", "value");

            expect(currentSession.get("key")).toBe("value");
            expect(currentSession.get("missing")).toBeNull();
        });

        test("Should throw ValidationError when the schema rejects the stored value", () => {
            const token = sessionToken<number>("count", {
                schema: z.number().min(10),
            });
            const sessionWithInvalidValue = new CurrentSession({
                id: "session-id",
                session: store,
                map: new Map([["count", 1]]),
            });

            expect(() => sessionWithInvalidValue.get(token)).toThrow(ValidationError);
        });
    });

    describe("method: getOr", () => {
        test("Should return the default value when the key is missing", () => {
            expect(currentSession.getOr("missing", "default")).toBe("default");
            expect(currentSession.getOr("missing", () => "lazy")).toBe("lazy");
        });

        test("Should return the stored value without resolving the default", () => {
            const lazyDefault = vi.fn<() => string>(() => "lazy");
            currentSession.put("key", "value");

            expect(currentSession.getOr("key", lazyDefault)).toBe("value");
            expect(lazyDefault).not.toHaveBeenCalled();
        });
    });

    describe("method: getOrFail", () => {
        test("Should return the value when the key exists", () => {
            currentSession.put("key", "value");

            expect(currentSession.getOrFail("key")).toBe("value");
        });

        test("Should throw KeyNotFoundSessionError when the key is missing", () => {
            const token = sessionToken<string>("myKey");

            expect(() => currentSession.getOrFail(token)).toThrow(KeyNotFoundSessionError);
        });
    });

    describe("method: add", () => {
        test("Should add only when the key is missing", () => {
            currentSession.add("key", "first");
            currentSession.add("key", "second");

            expect(currentSession.get("key")).toBe("first");
        });
    });

    describe("method: put", () => {
        test("Should store the validated value", () => {
            const token = sessionToken<string>("name", {
                schema: z.string().transform((value) => value.toUpperCase()),
            });

            currentSession.put(token, "ada");

            expect(currentSession.get(token)).toBe("ADA");
        });

        test("Should throw ValidationError and not store an invalid value", () => {
            const token = sessionToken<string>("name", {
                schema: z.string().min(5),
            });

            expect(() => {
                currentSession.put(token, "abc");
            }).toThrow(ValidationError);
            expect(currentSession.exists(token)).toBe(false);
        });
    });

    describe("method: putIncrement", () => {
        test("Should initialize when missing and increment with a maximum cap", () => {
            const token = sessionToken<number>("count");

            currentSession.putIncrement(token, { initialValue: 5, nbr: 2, max: 6 });
            expect(currentSession.get(token)).toBe(5);

            currentSession.putIncrement(token, { nbr: 2, max: 6 });
            expect(currentSession.get(token)).toBe(6);
        });
    });

    describe("method: putDecrement", () => {
        test("Should initialize when missing and decrement with a minimum floor", () => {
            const token = sessionToken<number>("count");

            currentSession.putDecrement(token, { initialValue: 5, nbr: 2, min: 4 });
            expect(currentSession.get(token)).toBe(5);

            currentSession.putDecrement(token, { nbr: 2, min: 4 });
            expect(currentSession.get(token)).toBe(4);
        });
    });

    describe("method: putPush", () => {
        test("Should create the array when missing and append values", () => {
            const token = sessionToken<Array<string>>("names");

            currentSession.putPush(token, "alice", "bob");
            currentSession.putPush(token, "charlie");

            expect(currentSession.get(token)).toEqual(["alice", "bob", "charlie"]);
        });
    });

    describe("method: update", () => {
        test("Should update only when the key exists", () => {
            currentSession.update("missing", "value");
            expect(currentSession.get("missing")).toBeNull();

            currentSession.put("key", "existing");
            currentSession.update("key", "updated");

            expect(currentSession.get("key")).toBe("updated");
        });
    });

    describe("method: updateIncrement", () => {
        test("Should increment only when the key exists", () => {
            const token = sessionToken<number>("count");

            currentSession.updateIncrement(token);
            expect(currentSession.get(token)).toBeNull();

            currentSession.put(token, 5);
            currentSession.updateIncrement(token, { nbr: 2, max: 6 });

            expect(currentSession.get(token)).toBe(6);
        });
    });

    describe("method: updateDecrement", () => {
        test("Should decrement only when the key exists", () => {
            const token = sessionToken<number>("count");

            currentSession.updateDecrement(token);
            expect(currentSession.get(token)).toBeNull();

            currentSession.put(token, 5);
            currentSession.updateDecrement(token, { nbr: 2, min: 4 });

            expect(currentSession.get(token)).toBe(4);
        });
    });

    describe("method: updatePush", () => {
        test("Should push only when the key exists", () => {
            const token = sessionToken<Array<string>>("names");

            currentSession.updatePush(token, "alice");
            expect(currentSession.get(token)).toBeNull();

            currentSession.put(token, ["bob"]);
            currentSession.updatePush(token, "alice");

            expect(currentSession.get(token)).toEqual(["bob", "alice"]);
        });
    });

    describe("method: remove", () => {
        test("Should remove the stored value", () => {
            currentSession.put("key", "value");

            currentSession.remove("key");

            expect(currentSession.exists("key")).toBe(false);
        });
    });

    describe("method: clear", () => {
        test("Should remove all values", () => {
            currentSession.put("a", 1);
            currentSession.put("b", 2);

            currentSession.clear();

            expect([...currentSession]).toEqual([]);
        });
    });

    describe("method: regenerate", () => {
        test("Should remove the previous stored session and assign a new id", async () => {
            await store.put("session-id", { a: 1 }, TimeSpan.fromMinutes(5));
            currentSession.put("a", 1);

            await currentSession.regenerate();

            expect(currentSession.id).not.toBe("session-id");
            expect(await store.get("session-id")).toBeNull();
            expect(currentSession.get("a")).toBe(1);
        });

        test("Should use the configured session id generator", async () => {
            const sessionWithGenerator = new CurrentSession({
                id: "session-id",
                session: store,
                map: new Map(),
                createSessionId: () => "rotated-id",
            });

            await sessionWithGenerator.regenerate();

            expect(sessionWithGenerator.id).toBe("rotated-id");
        });

        test("Should keep the id when removing the stored session fails", async () => {
            vi.spyOn(store, "remove").mockRejectedValueOnce(new Error("storage failure"));

            await expect(currentSession.regenerate()).rejects.toThrow("storage failure");

            expect(currentSession.id).toBe("session-id");
        });
    });

    describe("method: invalidate", () => {
        test("Should clear values, remove the stored session and assign a new id", async () => {
            await store.put("session-id", { a: 1 }, TimeSpan.fromMinutes(5));
            currentSession.put("a", 1);

            await currentSession.invalidate();

            expect(currentSession.id).not.toBe("session-id");
            expect(await store.get("session-id")).toBeNull();
            expect(currentSession.get("a")).toBeNull();
        });

        test("Should use the configured session id generator", async () => {
            const sessionWithGenerator = new CurrentSession({
                id: "session-id",
                session: store,
                map: new Map(),
                createSessionId: () => "rotated-id",
            });

            await sessionWithGenerator.invalidate();

            expect(sessionWithGenerator.id).toBe("rotated-id");
        });

        test("Should keep values and id when removing the stored session fails", async () => {
            currentSession.put("a", 1);
            vi.spyOn(store, "remove").mockRejectedValueOnce(new Error("storage failure"));

            await expect(currentSession.invalidate()).rejects.toThrow("storage failure");

            expect(currentSession.id).toBe("session-id");
            expect(currentSession.get("a")).toBe(1);
        });
    });

    describe("method: when", () => {
        test("Should run invocables when the condition is true", () => {
            const invocable1 = vi.fn<(session: ICurrentSession) => ICurrentSession>(
                (session) => session,
            );
            const invocable2 = vi.fn<(session: ICurrentSession) => ICurrentSession>(
                (session) => session,
            );

            currentSession.when(true, invocable1, invocable2);

            expect(invocable1).toHaveBeenCalledExactlyOnceWith(currentSession);
            expect(invocable2).toHaveBeenCalledExactlyOnceWith(currentSession);
        });

        test("Should not run invocables when the condition is false", () => {
            const invocable = vi.fn<(session: ICurrentSession) => ICurrentSession>(
                (session) => session,
            );

            currentSession.when(false, invocable);

            expect(invocable).not.toHaveBeenCalled();
        });
    });
});
