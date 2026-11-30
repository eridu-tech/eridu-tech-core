import { LazyBlob } from "eridu-tech/lazy-file";

const blob = new LazyBlob(["hello", " ", "world"]);

console.log(blob.size); // 11
console.log(await blob.text()); // "hello world"
