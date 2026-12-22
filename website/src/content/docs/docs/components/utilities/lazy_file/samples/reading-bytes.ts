import { LazyBlob } from "eridu-tech/lazy-file";

const blob = new LazyBlob(["hello"]);

const bytes = await blob.bytes();
const buffer = await blob.arrayBuffer();

console.log(bytes.byteLength); // 5
console.log(buffer.byteLength); // 5
