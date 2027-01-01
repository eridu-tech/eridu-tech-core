import { v4 } from "uuid";
import * as v from "valibot";

import { isCipherError } from "@/cipher/contracts/_module-exports.js";
import { NoOpCipherAdapter } from "@/cipher/impl/adapters/no-op-cipher-adapter/_module-exports.js";
import { HttpError } from "@/http-router/contracts/_module-exports.js";
import { CurrentSessionBase } from "@/session/impl/core/current-session/current-session-base.js";
import { CookieSession } from "@/session/impl/middlewares/with-cookie-session-factory/cookie-session.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { callInvocable, isObjectEmpty } from "@/utilities/impl/core/_module-exports.js";

import type { ICipher } from "@/cipher/contracts/_module-exports.js";
import type { ContextToken } from "@/execution-context/contracts/_module-exports.js";
import type {
    CookieSetSettings,
    HttpMiddlewareFn,
} from "@/http-router/contracts/_module-exports.js";
import type { ISerde } from "@/serde/contracts/_module-exports.js";
import type { ICurrentSession } from "@/session/contracts/_module-exports.js";
import type { ITimeSpan } from "@/time-span/contracts/time-span.contract.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";
import type { Invocable, InvocableFn } from "@/utilities/impl/core/_module-exports.js";

/**
 * Settings for {@link withCookieSessionFactory}.
 */
export type WithCookieSessionFactorySettings = CookieSetSettings & {
    /**
     * Cipher used to encrypt the serialized session payload before storing it
     * in the cookie and decrypt it when it is loaded.
     */
    cipher?: ICipher;

    /**
     * Serde used to serialize the session payload before storing it in the
     * cookie and deserialize it when it is loaded.
     */
    serde: ISerde<string>;

    /**
     * The context token used to expose the current session on `req.context`.
     */
    currentSessionToken: ContextToken<ICurrentSession>;

    /**
     * Name of the cookie holding the encrypted session payload.
     *
     * @default "session"
     */
    cookieName?: string;

    /**
     * Time to live applied to the cookie session.
     *
     * @default
     * ```ts
     * import { TimeSpan } from "eridu-tech/time-span";
     *
     * TimeSpan.fromMinutes(120)
     * ```
     */
    ttl?: ITimeSpan;

    /**
     * Creates session ids for new cookie sessions.
     *
     * @default
     * ```ts
     * import { v4 } from "uuid";
     *
     * () => v4()
     * ```
     */
    createSessionId?: Invocable<[], string>;
};

/**
 * @internal
 */
const cookieSchema = v.object({
    id: v.string(),
    data: v.record(v.string(), v.unknown()),
    expiresAt: v.pipe(v.number(), v.minValue(0)),
});

/**
 * Creates an HTTP middleware that stores the whole session in a cookie.
 *
 * The middleware reads the session payload from the cookie on each request,
 * decrypts and deserializes it when `cipher` is configured, and creates a
 * {@link CurrentSessionBase} for the request. After `next` resolves, the
 * current session data is serialized, encrypted when `cipher` is configured,
 * and written back to the cookie. Empty sessions remove the cookie.
 *
 * @param settings - The context token, cipher, and cookie settings.
 * @returns An HTTP middleware that persists the session in a cookie.
 */
export function withCookieSessionFactory(
    settings: WithCookieSessionFactorySettings,
): HttpMiddlewareFn {
    const {
        cipher = new NoOpCipherAdapter(),
        serde,
        currentSessionToken,
        cookieName = "session",
        ttl = TimeSpan.fromMinutes(120),
        createSessionId = () => v4(),
        ...defaultCookieSettings
    } = settings;
    const resolvedCookieSettings: CookieSetSettings = {
        httpOnly: true,
        secure: true,
        sameSite: "Lax",
        path: "/",
        ...defaultCookieSettings,
    };

    async function catchCipherErrors<TValue>(
        fn: InvocableFn<[], Promisable<TValue>>,
    ): Promise<TValue> {
        try {
            return await fn();
        } catch (error: unknown) {
            if (isCipherError(error)) {
                throw HttpError.create({
                    status: "400",
                    message: "Invalid session cookie",
                    cause: error,
                });
            }
            throw error;
        }
    }

    return async ({ req, next }) => {
        const cookie = req.cookies()[cookieName];

        let parsedCookie: v.InferOutput<typeof cookieSchema>;

        if (cookie !== undefined) {
            const parsedSessionData = v.safeParse(
                cookieSchema,
                serde.deserialize(
                    await catchCipherErrors(async () => {
                        return await cipher.decrypt(cookie);
                    }),
                ),
            );
            if (!parsedSessionData.success) {
                throw HttpError.create({
                    status: "400",
                    message: "Invalid session cookie",
                    details: parsedSessionData.issues,
                });
            }
            parsedCookie = parsedSessionData.output;
            if (parsedCookie.expiresAt <= Date.now()) {
                parsedCookie = {
                    id: callInvocable(createSessionId),
                    data: {},
                    expiresAt: TimeSpan.fromTimeSpan(ttl).toEndDate().getTime(),
                };
            }
        } else {
            parsedCookie = {
                id: callInvocable(createSessionId),
                data: {},
                expiresAt: TimeSpan.fromTimeSpan(ttl).toEndDate().getTime(),
            };
        }

        const initialSessionId = parsedCookie.id;
        const currentSession = new CurrentSessionBase(
            initialSessionId,
            new Map(Object.entries(parsedCookie.data)),
        );
        req.context.put(currentSessionToken, new CookieSession(currentSession, createSessionId));
        const response = await next();

        const hasSessionIdChanged = initialSessionId !== currentSession.id;
        parsedCookie = {
            ...parsedCookie,
            id: currentSession.id,
            data: Object.fromEntries(currentSession),
            expiresAt: hasSessionIdChanged
                ? TimeSpan.fromTimeSpan(ttl).toEndDate().getTime()
                : parsedCookie.expiresAt,
        };

        if (isObjectEmpty(parsedCookie.data)) {
            return response.removeCookie(cookieName);
        }

        const remainingTtl = parsedCookie.expiresAt - Date.now();
        const cookieSettings: CookieSetSettings = {
            ...resolvedCookieSettings,
            maxAge: TimeSpan.fromMilliseconds(remainingTtl),
        };
        return response.putCookie(
            cookieName,
            await cipher.encrypt(serde.serialize(parsedCookie)),
            cookieSettings,
        );
    };
}
