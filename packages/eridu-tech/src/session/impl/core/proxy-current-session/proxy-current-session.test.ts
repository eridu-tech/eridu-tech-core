import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { MemoryCacheAdapter } from "@/cache/impl/adapters/memory-cache-adapter/_module-exports.js";
import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { KeyNotFoundSessionError, sessionToken } from "@/session/contracts/_module-exports.js";
import { CacheSessionAdapter } from "@/session/impl/adapters/cache-session-adapter/_module-exports.js";
import { ProxyCurrentSession } from "@/session/impl/core/proxy-current-session/_module.js";
import { Session } from "@/session/impl/core/session/_module.js";
import { CurrentSession } from "@/session/impl/middlewares/with-session-factory/current-session.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

import type { DiToken } from "@/di/contracts/_module-exports.js";
import type {
    ICurrentSession,
    ICurrentSessionBase,
    ISession,
} from "@/session/contracts/_module-exports.js";

describe("class: ProxyCurrentSession", { tags: ["Memory", "Core", "Impl", "Session"] }, () => {
    let container: Container;
    let store: ISession;
    let currentSession: ProxyCurrentSession;
    let currentSessionToken: DiToken<ICurrentSession>;

    beforeEach(async () => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
        store = new Session({
            adapter: new CacheSessionAdapter({
                adapter: new MemoryCacheAdapter(),
            }),
        });
        currentSessionToken = container.registerFactory({
            label: "currentSession",
            factory: () => {
                return new CurrentSession({
                    id: "session-id",
                    session: store,
                    map: new Map(),
                });
            },
            deps: {},
        });
        currentSession = new ProxyCurrentSession({
            get: () => {
                return container.resolveOrFail(currentSessionToken);
            },
        });

        await container.init();
    });

    test("Should delegate id and iteration methods:", () => {
        const nameToken = sessionToken("name");
        const ageToken = sessionToken("age");
        currentSession.put(nameToken, "Ada");
        currentSession.put(ageToken, 30);

        expect({
            id: currentSession.id,
            entries: [...currentSession],
            keys: [...currentSession.keys()],
            values: [...currentSession.values()],
        }).toStrictEqual({
            id: "session-id",
            entries: [
                ["name", "Ada"],
                ["age", 30],
            ],
            keys: [nameToken, ageToken],
            values: ["Ada", 30],
        });
    });

    test("Should delegate read methods:", () => {
        const nameToken = sessionToken<string>("name");
        const missingToken = sessionToken("missing");
        const numbers = sessionToken<Array<number>>("numbers");
        currentSession.put(nameToken, "Ada");
        currentSession.put(numbers, [1, 2, 3]);

        expect({
            contains: currentSession.contains(numbers, (value) => value > 2),
            exists: currentSession.exists(nameToken),
            missing: currentSession.missing(missingToken),
            get: currentSession.get(nameToken),
            getOr: currentSession.getOr(missingToken, "fallback"),
            getOrFail: currentSession.getOrFail(nameToken),
        }).toStrictEqual({
            contains: true,
            exists: true,
            missing: true,
            get: "Ada",
            getOr: "fallback",
            getOrFail: "Ada",
        });
    });

    test("Should delegate getOrFail and rethrow errors:", () => {
        expect(() => currentSession.getOrFail(sessionToken("missing"))).toThrow(
            KeyNotFoundSessionError,
        );
    });

    test("Should delegate every mutation method:", () => {
        const count = sessionToken<number>("count");
        const items = sessionToken<Array<number>>("items");

        currentSession.put(count, 0);
        currentSession.putIncrement(count);
        currentSession.putIncrement(count, { nbr: 5 });
        currentSession.putDecrement(count, { nbr: 2 });
        currentSession.updateIncrement(count);
        currentSession.updateDecrement(count);
        currentSession.add(count, 100);
        currentSession.update(count, 10);
        currentSession.putPush(items, 1);
        currentSession.putPush(items, 2, 3);
        currentSession.updatePush(items, 4);

        const values = {
            count: currentSession.get(count),
            items: currentSession.get(items),
        };
        currentSession.remove(items);

        expect({
            values,
            itemsAfterRemove: currentSession.get(items),
        }).toStrictEqual({
            values: {
                count: 10,
                items: [1, 2, 3, 4],
            },
            itemsAfterRemove: null,
        });

        currentSession.clear();

        expect([...currentSession]).toEqual([]);
    });

    test("Should delegate regenerate:", async () => {
        const token = sessionToken("a");
        await store.put("session-id", { a: 1 }, TimeSpan.fromMinutes(5));
        currentSession.put(token, 1);

        await currentSession.regenerate();

        expect(currentSession.id).not.toBe("session-id");
        expect(await store.get("session-id")).toBeNull();
        expect(currentSession.get(token)).toBe(1);
    });

    test("Should delegate invalidate:", async () => {
        const token = sessionToken("a");
        await store.put("session-id", { a: 1 }, TimeSpan.fromMinutes(5));
        currentSession.put(token, 1);

        await currentSession.invalidate();

        expect(currentSession.id).not.toBe("session-id");
        expect(await store.get("session-id")).toBeNull();
        expect(currentSession.get(token)).toBeNull();
    });

    test("Should delegate when:", () => {
        const token = sessionToken<number>("count");
        const invocable = vi.fn<(session: ICurrentSessionBase) => ICurrentSessionBase>(
            (session) => {
                session.put(token, 5);
                return session;
            },
        );

        currentSession.when(true, invocable);

        expect(invocable).toHaveBeenCalledOnce();
        expect(currentSession.get(token)).toBe(5);

        currentSession.when(false, invocable);

        expect(invocable).toHaveBeenCalledOnce();
    });
});
