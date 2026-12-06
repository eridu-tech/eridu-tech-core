/**
 * @module HttpRouter
 */

import { toDynamicFileDef } from "@/http-router/implementations/derivables/http-router/http-req/to-dynamic-file-def.js";
import { isInvocable } from "@/utilities/_module-exports.js";

import type {
    DynamicFileDef,
    FileDef,
} from "@/http-router/contracts/_module-exports.js";

/**
 * Resolves a file definition into a {@link DynamicFileDef}, converting static
 * definitions and passing dynamic ones through untouched.
 *
 * @internal
 */
export function resolveFileDef(fileDef: FileDef): DynamicFileDef {
    if (isInvocable(fileDef)) {
        return fileDef;
    }
    return toDynamicFileDef(fileDef);
}
