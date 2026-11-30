import { LazyBlob, LazyFile } from "eridu-tech/lazy-file";

const file = new LazyFile(["hello world"], "hello.txt", {
    type: "text/plain",
});

const slice = file.slice(0, 5, file.type);

console.log(slice instanceof LazyBlob); // true
console.log(slice.type); // "text/plain"
console.log(await slice.text()); // "hello"
