/**
 * @module HttpRouter
 */

import { describe, expect, test } from "vitest";

import { CountedStream } from "@/http-router/implementations/middlewares/with-temp-file-storage/counted-stream.js";
import { createStream, encode } from "@/test-utilities/functions/_module.js";

describe(
    "class: CountedStream",
    { tags: ["Middlewares", "Implementations", "HttpRouter"] },
    () => {
        test("Should be an instance of CountedStream", () => {
            const counted = new CountedStream(createStream(encode("hello")));

            expect(counted).toBeInstanceOf(CountedStream);
        });

        test("Should report a byte length of zero before the stream is consumed", () => {
            const counted = new CountedStream(
                createStream(encode("hello"), encode("world")),
            );

            expect(counted.byteLength).toBe(0);
        });

        test("Should yield the same chunks in the same order", async () => {
            const first = encode("hello");
            const second = encode("world");
            const counted = new CountedStream(createStream(first, second));

            const chunks: Array<Uint8Array> = [];
            for await (const chunk of counted) {
                chunks.push(chunk);
            }

            expect(chunks).toEqual([first, second]);
        });

        test("Should count the bytes of every chunk once consumed", async () => {
            const counted = new CountedStream(
                createStream(encode("hello"), encode(" "), encode("world")),
            );

            for await (const _chunk of counted) {
                // consume the whole stream
            }

            expect(counted.byteLength).toBe(11);
        });

        test("Should count only the consumed chunks when iteration stops early", async () => {
            const counted = new CountedStream(
                createStream(encode("hello"), encode("world")),
            );

            for await (const _chunk of counted) {
                break;
            }

            expect(counted.byteLength).toBe(5);
        });

        test("Should report a byte length of zero for an empty stream", async () => {
            const counted = new CountedStream(createStream());

            for await (const _chunk of counted) {
                // consume the whole stream
            }

            expect(counted.byteLength).toBe(0);
        });
    },
);
