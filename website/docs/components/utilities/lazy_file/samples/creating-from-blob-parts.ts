import { LazyBlob } from "eridu-tech/lazy-file";

const blob = new LazyBlob([
    new Blob(["hello "]),
    "world",
    new Uint8Array([0x21]), // "!"
]);

console.log(await blob.text()); // "hello world!"
