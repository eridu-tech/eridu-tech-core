/**
 * @module HttpRouter
 */

import { isAsyncIterable } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export type BuildWebResSettings = {
    body: string | ArrayBuffer | Uint8Array | AsyncIterable<unknown> | null;
    status: number | null;
    statusText: string | null;
    headers: Headers;
};

/**
 * Builds a Web API `Response` from the response settings, converting an async
 * iterable body into a `ReadableStream`.
 *
 * @internal
 */
export function buildWebRes(settings: BuildWebResSettings): Response {
    const { body: body_ } = settings;

    let body: typeof body_ | undefined = body_;
    if (isAsyncIterable(body)) {
        body = ReadableStream.from(body);
    } else {
        body = body ?? undefined;
    }

    const { status, statusText, headers } = settings;
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    return new Response(body as any, {
        status: status ?? undefined,
        statusText: statusText ?? undefined,
        headers,
    });
}
