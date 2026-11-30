/**
 * @module LazyFile
 */

import { getOffsetSize } from "@/lazy-file/get-offset-size.js";
import { ToSlicedStream } from "@/lazy-file/to-sliced-stream.js";

import type { LazyBlob } from "@/lazy-file/lazy-blob.js";
import type { LazyFileContent } from "@/lazy-file/types.js";
import type { InvocableFn } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class BlobContent {
    readonly #content: LazyFileContent;
    readonly #createLazyBlob: InvocableFn<
        ConstructorParameters<typeof LazyBlob>,
        LazyBlob
    >;

    constructor(
        content: LazyFileContent,
        createLazyBlob: InvocableFn<
            ConstructorParameters<typeof LazyBlob>,
            LazyBlob
        >,
    ) {
        this.#content = content;
        this.#createLazyBlob = createLazyBlob;
    }

    async #_bytes(): Promise<Uint8Array<ArrayBuffer>> {
        const bytes = new Uint8Array(this.size);
        let offset = 0;
        for await (const chunk of this.#content.stream) {
            bytes.set(chunk, offset);
            offset += chunk.length;
        }
        return bytes;
    }

    async arrayBuffer(): Promise<ArrayBuffer> {
        return (await this.#_bytes()).buffer;
    }

    async bytes(): Promise<Uint8Array<ArrayBuffer>> {
        return this.#_bytes();
    }

    get size(): number {
        return this.#content.byteLength;
    }

    slice(start = 0, end?: number, contentType = ""): LazyBlob {
        const newSize = getOffsetSize(this.#content.byteLength, start, end);

        return this.#createLazyBlob(
            {
                byteLength: newSize,
                stream: new ToSlicedStream(
                    this.#content.stream,
                    this.#content.byteLength,
                    start,
                    end,
                ),
            },
            {
                type: contentType,
            },
        );
    }

    stream(): ReadableStream<Uint8Array<ArrayBuffer>> {
        return ReadableStream.from(this.#content.stream);
    }

    async text(): Promise<string> {
        return new TextDecoder("utf-8").decode(await this.#_bytes());
    }
}
