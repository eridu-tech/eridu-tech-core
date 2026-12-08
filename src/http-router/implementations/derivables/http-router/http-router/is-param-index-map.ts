/**
 * @module HttpRouter
 */

import type { ParamIndexMap, Params } from "hono/router";

/**
 * Whether the params returned by the router are a map of param name to index
 * into the params stash.
 *
 * @internal
 */
export function isParamIndexMap(
    map: Params | ParamIndexMap,
): map is ParamIndexMap {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const [firstValue] = Object.values(map);
    return firstValue !== undefined && typeof firstValue === "number";
}
