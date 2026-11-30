import { LazyBlob } from "eridu-tech/lazy-file";

const blob = new LazyBlob(["hello"], { type: "text/plain" });

console.log(blob.type); // "text/plain"
