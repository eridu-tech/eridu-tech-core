import { LazyBlob } from "eridu-tech/lazy-file";

const blob = new LazyBlob(["hello ", "world"]);

let byteLength = 0;
for await (const chunk of blob.stream()) {
    byteLength += chunk.byteLength;
}

console.log(byteLength); // 11
