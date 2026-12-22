import { LazyBlob, LazyFile } from "eridu-tech/lazy-file";

const blob = new LazyBlob(["hello"]);
const file = new LazyFile(["hello"], "hello.txt");

console.log(blob instanceof Blob); // true
console.log(blob instanceof File); // false
console.log(file instanceof File); // true
console.log(file instanceof Blob); // true
