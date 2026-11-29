import { LazyFile } from "eridu-tech/lazy-file";

const encoder = new TextEncoder();

const file = new LazyFile(
    {
        byteLength: 11,
        stream: {
            async *[Symbol.asyncIterator]() {
                yield encoder.encode("hello ");
                yield encoder.encode("world");
            },
        },
    },
    "hello.txt",
    { type: "text/plain" },
);

console.log(await file.text()); // "hello world"
