import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { AesCipherAdapter } from "@/cipher/impl/adapters/aes-cipher-adapter/_module-exports.js";
import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/impl/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/impl/core/_module-exports.js";
import {
    HttpRes,
    HttpRouter,
    defaultHttpRouterAdapter,
} from "@/http-router/impl/core/http-router/_module.js";
import { SuperJsonSerdeAdapter } from "@/serde/impl/adapters/super-json-serde-adapter/_module-exports.js";
import { sessionToken } from "@/session/contracts/_module-exports.js";
import { withCookieSessionFactory } from "@/session/impl/middlewares/with-cookie-session-factory/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

import type { ICurrentSession } from "@/session/contracts/_module-exports.js";

const CIPHER_KEY = "0123456789abcdef0123456789abcdef";
const TTL = TimeSpan.fromMinutes(5);
const URL = "https://example.com/session";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe("function: withCookieSessionFactory", { tags: ["Middlewares", "Impl", "Session"] }, () => {
    const CURRENT_SESSION = contextToken<ICurrentSession>("CURRENT_SESSION");
    const USER_ID = sessionToken<string>("userId");
    const COUNT = sessionToken<number>("count");

    let cipher: AesCipherAdapter;
    let serde: SuperJsonSerdeAdapter;
    let router: HttpRouter;

    beforeEach(() => {
        cipher = new AesCipherAdapter({ key: CIPHER_KEY });
        serde = new SuperJsonSerdeAdapter();
        router = new HttpRouter({
            router: defaultHttpRouterAdapter(),
            executionContext: new ExecutionContext({
                adapter: new AlsExecutionContextAdapter(),
            }),
        });
    });

    function getCookieValue(response: Response, cookieName = "session"): string | null {
        const setCookie = response.headers.get("set-cookie");
        if (setCookie === null) {
            return null;
        }
        const prefix = `${cookieName}=`;
        if (!setCookie.startsWith(prefix)) {
            return null;
        }
        return setCookie.slice(prefix.length, setCookie.indexOf(";"));
    }

    function getMaxAge(response: Response): number | null {
        const setCookie = response.headers.get("set-cookie");
        if (setCookie === null) {
            return null;
        }
        const match = /Max-Age=(\d+)/.exec(setCookie);
        if (match === null) {
            return null;
        }
        return Number(match[1]);
    }

    type CookiePayload = {
        id: string;
        data: Record<string, unknown>;
        expiresAt: number;
    };

    async function encryptCookiePayload(payload: CookiePayload): Promise<string> {
        return await cipher.encrypt(serde.serialize(payload));
    }

    async function decryptCookiePayload(cookieValue: string): Promise<CookiePayload> {
        return serde.deserialize<CookiePayload>(await cipher.decrypt(cookieValue));
    }

    test("Should store the encrypted session payload in a cookie", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: ({ req }) => {
                const session = req.context.getOrFail(CURRENT_SESSION);
                session.put(USER_ID, "secret-user");
                return HttpRes.json({ id: session.id });
            },
        });

        const response = await router.fetch(new Request(URL));

        const body = (await response.json()) as { id: string };
        expect(body.id).toMatch(UUID_PATTERN);
        const setCookie = response.headers.get("set-cookie") ?? "";
        expect(setCookie).toContain("HttpOnly");
        expect(setCookie).toContain("Secure");
        expect(setCookie).toContain("SameSite=Lax");
        const cookieValue = getCookieValue(response);
        expect(cookieValue).not.toBeNull();
        if (cookieValue === null) {
            throw new Error("Expected a session cookie");
        }
        expect(cookieValue).not.toContain("secret-user");
        const payload = serde.deserialize<{
            id: string;
            data: Record<string, unknown>;
            expiresAt: number;
        }>(await cipher.decrypt(cookieValue));
        expect(payload.id).toBe(body.id);
        expect(payload.data).toStrictEqual({ userId: "secret-user" });
        expect(payload.expiresAt).toBeGreaterThan(Date.now());
    });

    test("Should load the session payload from the cookie", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: ({ req }) => {
                const session = req.context.getOrFail(CURRENT_SESSION);
                return HttpRes.json({
                    id: session.id,
                    userId: session.get(USER_ID),
                    count: session.get(COUNT),
                });
            },
        });
        const cookieValue = await cipher.encrypt(
            serde.serialize({
                id: "stored-id",
                data: { userId: "Ada", count: 3 },
                expiresAt: Date.now() + TimeSpan.fromMinutes(1).toMilliseconds(),
            }),
        );

        const response = await router.fetch(
            new Request(URL, { headers: { Cookie: `session=${cookieValue}` } }),
        );

        expect(await response.json()).toStrictEqual({
            id: "stored-id",
            userId: "Ada",
            count: 3,
        });
        const maxAge = getMaxAge(response);
        expect(maxAge).not.toBeNull();
        expect(maxAge).toBeGreaterThan(0);
        expect(maxAge).toBeLessThanOrEqual(60);
    });

    test("Should apply maxAge when replacing an expired cookie", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: ({ req }) => {
                const session = req.context.getOrFail(CURRENT_SESSION);
                session.put(USER_ID, "Ada");
                return HttpRes.json({ id: session.id, data: Object.fromEntries(session) });
            },
        });
        const cookieValue = await cipher.encrypt(
            serde.serialize({
                id: "stored-id",
                data: { userId: "Expired" },
                expiresAt: Date.now() - 1000,
            }),
        );

        const response = await router.fetch(
            new Request(URL, { headers: { Cookie: `session=${cookieValue}` } }),
        );

        const body = (await response.json()) as {
            id: string;
            data: Record<string, unknown>;
        };
        expect(body.id).toMatch(UUID_PATTERN);
        expect(body.data).toStrictEqual({ userId: "Ada" });
        const maxAge = getMaxAge(response);
        expect(maxAge).not.toBeNull();
        expect(maxAge).toBeGreaterThan(0);
        expect(maxAge).toBeLessThanOrEqual(300);
    });

    test("Should reject invalid cookies", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: ({ req }) => {
                const session = req.context.getOrFail(CURRENT_SESSION);
                return HttpRes.json({ id: session.id });
            },
        });

        const response = await router.fetch(
            new Request(URL, { headers: { Cookie: "session=invalid" } }),
        );

        expect(response.status).toBe(400);
    });

    test("Should work without a cipher", async () => {
        const middleware = withCookieSessionFactory({
            serde,
            currentSessionToken: CURRENT_SESSION,
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: ({ req }) => {
                const session = req.context.getOrFail(CURRENT_SESSION);
                session.put(USER_ID, "Ada");
                return HttpRes.text("ok");
            },
        });

        const response = await router.fetch(new Request(URL));

        const cookieValue = getCookieValue(response);
        expect(cookieValue).not.toBeNull();
        const payload = serde.deserialize<{ data: Record<string, unknown> }>(
            decodeURIComponent(cookieValue ?? ""),
        );
        expect(payload.data).toStrictEqual({ userId: "Ada" });
    });

    test("Should refresh the TTL when the session is regenerated", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: async ({ req }) => {
                const session = req.context.getOrFail(CURRENT_SESSION);
                await session.regenerate();
                return HttpRes.json({ id: session.id, userId: session.get(USER_ID) });
            },
        });
        const expiresAt = Date.now() + TimeSpan.fromMinutes(1).toMilliseconds();
        const cookieValue = await cipher.encrypt(
            serde.serialize({
                id: "stored-id",
                data: { userId: "Ada" },
                expiresAt,
            }),
        );

        const response = await router.fetch(
            new Request(URL, { headers: { Cookie: `session=${cookieValue}` } }),
        );

        const body = (await response.json()) as { id: string; userId: string };
        expect(body.id).toMatch(UUID_PATTERN);
        expect(body.id).not.toBe("stored-id");
        expect(body.userId).toBe("Ada");
        const maxAge = getMaxAge(response);
        expect(maxAge).not.toBeNull();
        expect(maxAge).toBeGreaterThan(60);
        expect(maxAge).toBeLessThanOrEqual(300);
        const responseCookie = getCookieValue(response);
        expect(responseCookie).not.toBeNull();
        const payload = serde.deserialize<{ expiresAt: number }>(
            await cipher.decrypt(responseCookie ?? ""),
        );
        expect(payload.expiresAt).toBeGreaterThan(expiresAt);
    });

    test("Should refresh the TTL when the session is invalidated", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: async ({ req }) => {
                const session = req.context.getOrFail(CURRENT_SESSION);
                await session.invalidate();
                session.put(USER_ID, "Grace");
                return HttpRes.json({ id: session.id, data: Object.fromEntries(session) });
            },
        });
        const expiresAt = Date.now() + TimeSpan.fromMinutes(1).toMilliseconds();
        const cookieValue = await cipher.encrypt(
            serde.serialize({
                id: "stored-id",
                data: { userId: "Ada", count: 3 },
                expiresAt,
            }),
        );

        const response = await router.fetch(
            new Request(URL, { headers: { Cookie: `session=${cookieValue}` } }),
        );

        const body = (await response.json()) as {
            id: string;
            data: Record<string, unknown>;
        };
        expect(body.id).toMatch(UUID_PATTERN);
        expect(body.id).not.toBe("stored-id");
        expect(body.data).toStrictEqual({ userId: "Grace" });
        const maxAge = getMaxAge(response);
        expect(maxAge).not.toBeNull();
        expect(maxAge).toBeGreaterThan(60);
        expect(maxAge).toBeLessThanOrEqual(300);
        const responseCookie = getCookieValue(response);
        expect(responseCookie).not.toBeNull();
        const payload = serde.deserialize<{ expiresAt: number }>(
            await cipher.decrypt(responseCookie ?? ""),
        );
        expect(payload.expiresAt).toBeGreaterThan(expiresAt);
    });

    test("Should expose the session during the request and persist its values", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            cookieName: "sessionId",
            createSessionId: () => "generated-id",
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: ({ req }) => {
                const currentSession = req.context.getOrFail(CURRENT_SESSION);
                currentSession.put(USER_ID, "1");
                return HttpRes.json({ id: currentSession.id });
            },
        });

        const response = await router.fetch(new Request(URL));
        const body = (await response.json()) as { id: string };

        expect(body.id).toBe("generated-id");
        const setCookie = response.headers.get("set-cookie") ?? "";
        expect(setCookie).toContain("sessionId=");
        const cookieValue = getCookieValue(response, "sessionId");
        expect(cookieValue).not.toBeNull();
        const payload = await decryptCookiePayload(cookieValue ?? "");
        expect(payload.id).toBe("generated-id");
        expect(payload.data).toStrictEqual({ userId: "1" });
    });

    test("Should load existing session values before running the request", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: ({ req }) => {
                const currentSession = req.context.getOrFail(CURRENT_SESSION);
                const previous = currentSession.getOr<number>(COUNT, 0);
                currentSession.put(COUNT, previous + 1);
                return HttpRes.json({ previous });
            },
        });
        const cookieValue = await encryptCookiePayload({
            id: "stored-id",
            data: { count: 1 },
            expiresAt: Date.now() + TimeSpan.fromMinutes(1).toMilliseconds(),
        });

        const response = await router.fetch(
            new Request(URL, { headers: { Cookie: `session=${cookieValue}` } }),
        );

        expect(await response.json()).toEqual({ previous: 1 });
        const responseCookie = getCookieValue(response);
        expect(responseCookie).not.toBeNull();
        const payload = await decryptCookiePayload(responseCookie ?? "");
        expect(payload.id).toBe("stored-id");
        expect(payload.data).toStrictEqual({ count: 2 });
    });

    test("Should persist under the new id after regenerate", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            cookieName: "sessionId",
            createSessionId: () => "rotated-id",
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: async ({ req }) => {
                const currentSession = req.context.getOrFail(CURRENT_SESSION);
                await currentSession.regenerate();
                currentSession.put(USER_ID, "2");
                return HttpRes.json({ id: currentSession.id });
            },
        });
        const expiresAt = Date.now() + TimeSpan.fromMinutes(1).toMilliseconds();
        const cookieValue = await encryptCookiePayload({
            id: "generated-id",
            data: { userId: "1" },
            expiresAt,
        });

        const response = await router.fetch(
            new Request(URL, { headers: { Cookie: `sessionId=${cookieValue}` } }),
        );
        const body = (await response.json()) as { id: string };

        expect(body.id).toBe("rotated-id");
        const responseCookie = getCookieValue(response, "sessionId");
        expect(responseCookie).not.toBeNull();
        const payload = await decryptCookiePayload(responseCookie ?? "");
        expect(payload.id).toBe("rotated-id");
        expect(payload.data).toStrictEqual({ userId: "2" });
        expect(payload.expiresAt).toBeGreaterThan(expiresAt);
    });

    test("Should persist under the new id after invalidate", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            cookieName: "sessionId",
            createSessionId: () => "rotated-id",
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: async ({ req }) => {
                const currentSession = req.context.getOrFail(CURRENT_SESSION);
                await currentSession.invalidate();
                currentSession.put(USER_ID, "2");
                return HttpRes.json({ id: currentSession.id });
            },
        });
        const expiresAt = Date.now() + TimeSpan.fromMinutes(1).toMilliseconds();
        const cookieValue = await encryptCookiePayload({
            id: "generated-id",
            data: { userId: "1", count: 3 },
            expiresAt,
        });

        const response = await router.fetch(
            new Request(URL, { headers: { Cookie: `sessionId=${cookieValue}` } }),
        );
        const body = (await response.json()) as { id: string };

        expect(body.id).toBe("rotated-id");
        const responseCookie = getCookieValue(response, "sessionId");
        expect(responseCookie).not.toBeNull();
        const payload = await decryptCookiePayload(responseCookie ?? "");
        expect(payload.id).toBe("rotated-id");
        expect(payload.data).toStrictEqual({ userId: "2" });
        expect(payload.expiresAt).toBeGreaterThan(expiresAt);
    });

    test("Should not persist session values when the request fails", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: ({ req }) => {
                req.context.getOrFail(CURRENT_SESSION).put(USER_ID, "2");
                throw new Error("handler failure");
            },
        });
        const cookieValue = await encryptCookiePayload({
            id: "stored-id",
            data: { userId: "1" },
            expiresAt: Date.now() + TimeSpan.fromMinutes(1).toMilliseconds(),
        });

        const response = await router.fetch(
            new Request(URL, { headers: { Cookie: `session=${cookieValue}` } }),
        );

        expect(response.status).toBe(500);
        expect(response.headers.get("set-cookie")).toBeNull();
    });

    test("Should keep the previous session removed when the request fails after regenerate", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            createSessionId: () => "rotated-id",
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: async ({ req }) => {
                await req.context.getOrFail(CURRENT_SESSION).regenerate();
                throw new Error("handler failure");
            },
        });
        const cookieValue = await encryptCookiePayload({
            id: "stored-id",
            data: { userId: "1" },
            expiresAt: Date.now() + TimeSpan.fromMinutes(1).toMilliseconds(),
        });

        const response = await router.fetch(
            new Request(URL, { headers: { Cookie: `session=${cookieValue}` } }),
        );

        expect(response.status).toBe(500);
        expect(response.headers.get("set-cookie")).toBeNull();
    });

    test("Should keep the previous session removed when the request fails after invalidate", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            createSessionId: () => "rotated-id",
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: async ({ req }) => {
                await req.context.getOrFail(CURRENT_SESSION).invalidate();
                throw new Error("handler failure");
            },
        });
        const cookieValue = await encryptCookiePayload({
            id: "stored-id",
            data: { userId: "1", count: 3 },
            expiresAt: Date.now() + TimeSpan.fromMinutes(1).toMilliseconds(),
        });

        const response = await router.fetch(
            new Request(URL, { headers: { Cookie: `session=${cookieValue}` } }),
        );

        expect(response.status).toBe(500);
        expect(response.headers.get("set-cookie")).toBeNull();
    });

    test("Should use UUID v4 when the cookie is missing", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: ({ req }) => {
                const currentSession = req.context.getOrFail(CURRENT_SESSION);
                currentSession.put(USER_ID, "1");
                return HttpRes.json({ id: currentSession.id });
            },
        });

        const response = await router.fetch(new Request(URL));
        const body = (await response.json()) as { id: string };

        expect(body.id).toMatch(UUID_PATTERN);
        const cookieValue = getCookieValue(response);
        expect(cookieValue).not.toBeNull();
        const payload = await decryptCookiePayload(cookieValue ?? "");
        expect(payload.id).toBe(body.id);
    });

    test("Should create a new session id when the cookie is missing", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            cookieName: "missing",
            createSessionId: () => "generated-id",
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: ({ req }) => {
                const currentSession = req.context.getOrFail(CURRENT_SESSION);
                currentSession.put(USER_ID, "1");
                return HttpRes.json({ id: currentSession.id });
            },
        });

        const response = await router.fetch(new Request(URL));

        expect((await response.json()) as { id: string }).toEqual({ id: "generated-id" });
        expect(response.headers.get("set-cookie")).toContain("missing=");
        const cookieValue = getCookieValue(response, "missing");
        expect(cookieValue).not.toBeNull();
        const payload = await decryptCookiePayload(cookieValue ?? "");
        expect(payload.id).toBe("generated-id");
        expect(payload.data).toStrictEqual({ userId: "1" });
    });

    test("Should include the session id in the response when no session exists", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            createSessionId: () => "generated-id",
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: ({ req }) => {
                const currentSession = req.context.getOrFail(CURRENT_SESSION);
                currentSession.put(USER_ID, "1");
                return HttpRes.json({ id: currentSession.id });
            },
        });

        const response = await router.fetch(new Request(URL));
        const body = (await response.json()) as { id: string };

        expect(body.id).toBe("generated-id");
        expect(response.headers.get("set-cookie")).toContain("session=");
        const cookieValue = getCookieValue(response);
        expect(cookieValue).not.toBeNull();
        const payload = await decryptCookiePayload(cookieValue ?? "");
        expect(payload.id).toBe("generated-id");
    });

    test("Should include the session id in the response when the session has been regenerated", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            createSessionId: () => "generated-id",
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: async ({ req }) => {
                const currentSession = req.context.getOrFail(CURRENT_SESSION);
                await currentSession.regenerate();
                return HttpRes.json({ id: currentSession.id });
            },
        });
        const cookieValue = await encryptCookiePayload({
            id: "session-id",
            data: { userId: "1" },
            expiresAt: Date.now() + TimeSpan.fromMinutes(1).toMilliseconds(),
        });

        const response = await router.fetch(
            new Request(URL, { headers: { Cookie: `session=${cookieValue}` } }),
        );
        const body = (await response.json()) as { id: string };

        expect(body.id).toBe("generated-id");
        expect(response.headers.get("set-cookie")).toContain("session=");
        const responseCookie = getCookieValue(response);
        expect(responseCookie).not.toBeNull();
        const payload = await decryptCookiePayload(responseCookie ?? "");
        expect(payload.id).toBe("generated-id");
        expect(payload.data).toStrictEqual({ userId: "1" });
    });

    test("Should include the session id in the response when the session has been invalidated", async () => {
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            createSessionId: () => "generated-id",
            ttl: TTL,
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: async ({ req }) => {
                const currentSession = req.context.getOrFail(CURRENT_SESSION);
                await currentSession.invalidate();
                currentSession.put(USER_ID, "1");
                return HttpRes.json({ id: currentSession.id });
            },
        });
        const cookieValue = await encryptCookiePayload({
            id: "session-id",
            data: { userId: "Old" },
            expiresAt: Date.now() + TimeSpan.fromMinutes(1).toMilliseconds(),
        });

        const response = await router.fetch(
            new Request(URL, { headers: { Cookie: `session=${cookieValue}` } }),
        );
        const body = (await response.json()) as { id: string };

        expect(body.id).toBe("generated-id");
        expect(response.headers.get("set-cookie")).toContain("session=");
        const responseCookie = getCookieValue(response);
        expect(responseCookie).not.toBeNull();
        const payload = await decryptCookiePayload(responseCookie ?? "");
        expect(payload.id).toBe("generated-id");
        expect(payload.data).toStrictEqual({ userId: "1" });
    });

    test("Should include the session id in the response when the session has expired", async () => {
        const createSessionId = vi
            .fn<() => string>()
            .mockReturnValueOnce("generated-id")
            .mockReturnValueOnce("replacement-id");
        const middleware = withCookieSessionFactory({
            cipher,
            serde,
            currentSessionToken: CURRENT_SESSION,
            createSessionId,
            ttl: TimeSpan.fromMilliseconds(0),
        });
        router.use(middleware);
        router.endpoint({
            url: "/session",
            method: ["GET"],
            handler: ({ req }) => {
                const currentSession = req.context.getOrFail(CURRENT_SESSION);
                currentSession.put(USER_ID, "1");
                return HttpRes.json({ id: currentSession.id });
            },
        });

        const first = await router.fetch(new Request(URL));
        expect(await first.json()).toEqual({ id: "generated-id" });
        const firstCookie = getCookieValue(first);
        expect(firstCookie).not.toBeNull();
        const response = await router.fetch(
            new Request(URL, { headers: { Cookie: `session=${firstCookie ?? ""}` } }),
        );
        const body = (await response.json()) as { id: string };

        expect(body.id).toBe("replacement-id");
        const responseCookie = getCookieValue(response);
        expect(responseCookie).not.toBeNull();
        const payload = await decryptCookiePayload(responseCookie ?? "");
        expect(payload.id).toBe("replacement-id");
    });
});
