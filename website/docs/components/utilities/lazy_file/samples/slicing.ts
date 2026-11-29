import { LazyBlob } from "eridu-tech/lazy-file";

const blob = new LazyBlob(["hello world"]);

const slice = blob.slice(2, 5);

console.log(slice.size); // 3
console.log(await slice.text()); // "llo"

const tail = blob.slice(-5);
console.log(await tail.text()); // "world"
