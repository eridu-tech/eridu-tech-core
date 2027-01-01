import { beforeEach, describe, expect, test, vi } from "vite-plus/test";
import { z } from "zod";

import { MemoryCacheAdapter } from "@/cache/impl/adapters/memory-cache-adapter/_module-exports.js";
import { KeyNotFoundSessionError, sessionToken } from "@/session/contracts/_module-exports.js";
import { CacheSessionAdapter } from "@/session/impl/adapters/cache-session-adapter/_module-exports.js";
import { Session } from "@/session/impl/core/session/_module.js";
import { CurrentSession } from "@/session/impl/middlewares/with-session-factory/current-session.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { ValidationError } from "@/utilities/impl/core/_module-exports.js";

import type { ICurrentSessionBase, ISession } from "@/session/contracts/_module-exports.js";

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
            currentSession.put(sessionToken("name"), "Ada");
            currentSession.put(sessionToken("age"), 30);

            expect([...currentSession]).toEqual([
                ["name", "Ada"],
                ["age", 30],
            ]);
        });
    });

    describe("method: keys", () => {
        test("Should yield keys in insertion order", () => {
            currentSession.put(sessionToken("name"), "Ada");
            currentSession.put(sessionToken("age"), 30);

            expect([...currentSession.keys()]).toEqual([sessionToken("name"), sessionToken("age")]);
        });
    });

    describe("method: values", () => {
        test("Should yield values in insertion order", () => {
            currentSession.put(sessionToken("name"), "Ada");
            currentSession.put(sessionToken("age"), 30);

            expect([...currentSession.values()]).toEqual(["Ada", 30]);
        });
    });

    describe("method: contains", () => {
        test("Should match a value or a predicate", () => {
            const namesToken = sessionToken<Array<string>>("names");
            const numbersToken = sessionToken<Array<number>>("numbers");
            currentSession.put(namesToken, ["alice", "bob", "charlie"]);
            currentSession.put(numbersToken, [1, 2, 3, 4]);

            expect(currentSession.contains(namesToken, "bob")).toBe(true);
            expect(currentSession.contains(namesToken, "dave")).toBe(false);
            expect(currentSession.contains(numbersToken, (value) => value > 3)).toBe(true);
        });

        test("Should return false when the key is missing", () => {
            const missingToken = sessionToken<Array<string>>("missing");

            expect(currentSession.contains(missingToken, "value")).toBe(false);
        });
    });

    describe("method: exists", () => {
        test("Should return whether the key has a value", () => {
            const token = sessionToken("key");
            currentSession.put(token, false);

            expect(currentSession.exists(token)).toBe(true);
            expect(currentSession.missing(token)).toBe(false);
            expect(currentSession.exists(sessionToken("missing"))).toBe(false);
        });
    });

    describe("method: get", () => {
        test("Should return the value when the key exists", () => {
            const token = sessionToken("key");
            currentSession.put(token, "value");

            expect(currentSession.get(token)).toBe("value");
            expect(currentSession.get(sessionToken("missing"))).toBeNull();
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
            const missingToken = sessionToken("missing");

            expect(currentSession.getOr(missingToken, "default")).toBe("default");
            expect(currentSession.getOr(missingToken, () => "lazy")).toBe("lazy");
        });

        test("Should return the stored value without resolving the default", () => {
            const lazyDefault = vi.fn<() => string>(() => "lazy");
            const token = sessionToken("key");
            currentSession.put(token, "value");

            expect(currentSession.getOr(token, lazyDefault)).toBe("value");
            expect(lazyDefault).not.toHaveBeenCalled();
        });
    });

    describe("method: getOrFail", () => {
        test("Should return the value when the key exists", () => {
            const token = sessionToken("key");
            currentSession.put(token, "value");

            expect(currentSession.getOrFail(token)).toBe("value");
        });

        test("Should throw KeyNotFoundSessionError when the key is missing", () => {
            const token = sessionToken<string>("myKey");

            expect(() => currentSession.getOrFail(token)).toThrow(KeyNotFoundSessionError);
        });
    });

    describe("method: add", () => {
        test("Should add only when the key is missing", () => {
            const token = sessionToken("key");
            currentSession.add(token, "first");
            currentSession.add(token, "second");

            expect(currentSession.get(token)).toBe("first");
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
            const missingToken = sessionToken("missing");
            const token = sessionToken("key");

            currentSession.update(missingToken, "value");
            expect(currentSession.get(missingToken)).toBeNull();

            currentSession.put(token, "existing");
            currentSession.update(token, "updated");

            expect(currentSession.get(token)).toBe("updated");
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
            const token = sessionToken("key");
            currentSession.put(token, "value");

            currentSession.remove(token);

            expect(currentSession.exists(token)).toBe(false);
        });
    });

    describe("method: clear", () => {
        test("Should remove all values", () => {
            currentSession.put(sessionToken("a"), 1);
            currentSession.put(sessionToken("b"), 2);

            currentSession.clear();

            expect([...currentSession]).toEqual([]);
        });
    });

    describe("method: regenerate", () => {
        test("Should remove the previous stored session and assign a new id", async () => {
            const token = sessionToken("a");
            await store.put("session-id", { a: 1 }, TimeSpan.fromMinutes(5));
            currentSession.put(token, 1);

            await currentSession.regenerate();

            expect(currentSession.id).not.toBe("session-id");
            expect(await store.get("session-id")).toBeNull();
            expect(currentSession.get(token)).toBe(1);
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
            const token = sessionToken("a");
            await store.put("session-id", { a: 1 }, TimeSpan.fromMinutes(5));
            currentSession.put(token, 1);

            await currentSession.invalidate();

            expect(currentSession.id).not.toBe("session-id");
            expect(await store.get("session-id")).toBeNull();
            expect(currentSession.get(token)).toBeNull();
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
            const token = sessionToken("a");
            currentSession.put(token, 1);
            vi.spyOn(store, "remove").mockRejectedValueOnce(new Error("storage failure"));

            await expect(currentSession.invalidate()).rejects.toThrow("storage failure");

            expect(currentSession.id).toBe("session-id");
            expect(currentSession.get(token)).toBe(1);
        });
    });

    describe("method: when", () => {
        test("Should run invocables when the condition is true", () => {
            const invocable1 = vi.fn<(session: ICurrentSessionBase) => ICurrentSessionBase>(
                (session) => session,
            );
            const invocable2 = vi.fn<(session: ICurrentSessionBase) => ICurrentSessionBase>(
                (session) => session,
            );

            currentSession.when(true, invocable1, invocable2);

            expect(invocable1).toHaveBeenCalledExactlyOnceWith(currentSession);
            expect(invocable2).toHaveBeenCalledExactlyOnceWith(currentSession);
        });

        test("Should not run invocables when the condition is false", () => {
            const invocable = vi.fn<(session: ICurrentSessionBase) => ICurrentSessionBase>(
                (session) => session,
            );

            currentSession.when(false, invocable);

            expect(invocable).not.toHaveBeenCalled();
        });
    });
});
