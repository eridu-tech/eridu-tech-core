/**
 * @module HttpRouter
 */

import type { MultiStringInputs } from "@/http-router/contracts/_module-exports.js";

/**
 * Builds an absolute URL from a hostname, path, and search parameters.
 *
 * @internal
 */
export function buildTestUrl(
    hostname: string,
    url: string,
    searchParams: MultiStringInputs,
): string {
    const urlSearchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
        if (value === undefined) {
            continue;
        }
        if (Array.isArray(value)) {
            for (const item of value) {
                urlSearchParams.append(key, item);
            }
        } else {
            urlSearchParams.append(key, value);
        }
    }
    url = String(new URL(url, hostname));
    if (urlSearchParams.size !== 0) {
        url = `${url}?${String(urlSearchParams)}`;
    }

    return url;
}
