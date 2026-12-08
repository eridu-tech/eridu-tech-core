/**
 * @module HttpRouter
 */
import { isParamIndexMap } from "@/http-router/implementations/derivables/http-router/http-router/is-param-index-map.js";

import type { ParamIndexMap, Params, ParamStash } from "hono/router";

import type { StringInputs } from "@/http-router/contracts/_module-exports.js";

/**
 * Resolves the router params into a record of param name to value.
 *
 * @internal
 */
export function resolveParams(
    paramMap: Params | ParamIndexMap,
    paramsStash: ParamStash | undefined,
): StringInputs {
    if (paramsStash !== undefined && isParamIndexMap(paramMap)) {
        return Object.fromEntries(
            Object.entries(paramMap).map(([name, index]) => [
                name,
                paramsStash[index],
            ]),
        );
    }
    return paramMap as StringInputs;
}
