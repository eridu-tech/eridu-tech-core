/**
 * @module HttpRouter
 */

import { toFileStringValidator } from "@/http-router/implementations/derivables/http-router/http-req/to-file-string-validator.js";
import { callInvocable } from "@/utilities/_module-exports.js";

import type {
    DynamicFileDef,
    StaticFileDef,
} from "@/http-router/contracts/_module-exports.js";

/**
 * Converts a static file definition into a {@link DynamicFileDef} that
 * validates an uploaded file collection and returns the first failure message,
 * or `null` when the collection passes.
 *
 * It reports a missing required upload, file counts outside `min`/`max`, file
 * names that do not match `name`, content types that do not match
 * `contentType`, and files larger than `maxFileSize`. An optional field with
 * no upload passes.
 *
 * @internal
 */
export function toDynamicFileDef(staticFileDef: StaticFileDef): DynamicFileDef {
    // eslint-disable-next-line sonarjs/cyclomatic-complexity
    return (fileCollection) => {
        const {
            contentType = () => null,
            maxFileSize = null,
            name = () => null,
            optional = false,
            max = 1,
        } = staticFileDef;

        let { min = 1 } = staticFileDef;
        if (optional) {
            min = 0;
        }
        if (optional && fileCollection === null) {
            return null;
        }
        if (fileCollection === null) {
            return "A required file is missing.";
        }

        if (fileCollection.size() < min) {
            return `Expected at least ${String(min)} file(s), but received ${String(fileCollection.size())}.`;
        }

        if (fileCollection.size() > max) {
            return `Expected at most ${String(max)} file(s), but received ${String(fileCollection.size())}.`;
        }

        const nameValidator = toFileStringValidator(name);
        const contentTypeValidator = toFileStringValidator(contentType);
        for (const file of fileCollection) {
            const nameValidationResult = callInvocable(
                nameValidator,
                file.name,
            );
            if (nameValidationResult !== null) {
                return nameValidationResult;
            }

            const contentTypeValidationResult = callInvocable(
                contentTypeValidator,
                file.contentType,
            );
            if (contentTypeValidationResult !== null) {
                return contentTypeValidationResult;
            }

            if (maxFileSize && file.fileSize.gt(maxFileSize)) {
                return `File "${file.name}" exceeds the maximum allowed size.`;
            }
        }

        return null;
    };
}
