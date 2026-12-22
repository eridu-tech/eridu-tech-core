/**
 * @module FileStorage
 */

import { resolveFileContent } from "@/file-storage/implementations/derivables/file-storage/resolve-file-content.js";

import type { FileContent } from "@/file-storage/contracts/_module-exports.js";

/**
 * @internal
 */
export class ResolveFileStream implements AsyncIterable<Uint8Array> {
    readonly #fileStream: AsyncIterable<FileContent>;

    constructor(fileStream: AsyncIterable<FileContent>) {
        this.#fileStream = fileStream;
    }

    async *[Symbol.asyncIterator](): AsyncIterator<Uint8Array> {
        for await (const content of this.#fileStream) {
            yield resolveFileContent(content);
        }
    }
}
