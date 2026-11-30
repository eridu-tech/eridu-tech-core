import { LazyBlob } from "eridu-tech/lazy-file";

const encoder = new TextEncoder();

const blob = new LazyBlob({
    byteLength: 11,
    stream: {
        async *[Symbol.asyncIterator]() {
            yield encoder.encode("hello ");
            yield encoder.encode("world");
        },
    },
});

console.log(await blob.text()); // "hello world"
