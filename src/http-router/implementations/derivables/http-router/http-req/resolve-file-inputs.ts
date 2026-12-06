/**
 * @module HttpRouter
 */

import { resolveFileDef } from "@/http-router/implementations/derivables/http-router/http-req/resolve-file-def.js";

import type {
    DynamicFileDef,
    FileInputs,
} from "@/http-router/contracts/_module-exports.js";

/**
 * @internal
 */
export type ResolvedFileInputs = Partial<Record<string, DynamicFileDef>>;

/**
 * Resolves every file definition of the given inputs into a
 * {@link DynamicFileDef}, keeping `undefined` entries as they are.
 *
 * @internal
 */
export function resolveFileInputs(fileInputs: FileInputs): ResolvedFileInputs {
    return Object.fromEntries(
        Object.entries(fileInputs).map(([field, fileDef]) => {
            if (fileDef === undefined) {
                return [field, fileDef];
            }
            return [field, resolveFileDef(fileDef)];
        }),
    );
}
