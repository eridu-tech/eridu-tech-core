import { LazyFile } from "eridu-tech/lazy-file";

const file = new LazyFile(["hello world"], "hello.txt", {
    type: "text/plain",
    lastModified: Date.now(),
});

console.log(file.name); // "hello.txt"
console.log(file.type); // "text/plain"
console.log(file.size); // 11
console.log(await file.text()); // "hello world"
