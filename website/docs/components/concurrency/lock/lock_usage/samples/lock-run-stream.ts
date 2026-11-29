import { lockFactory } from "./lock-factory-initial-config.js";

async function* readLines(): AsyncIterable<string> {
    yield "first line";
    yield "second line";
}

const lock = lockFactory.create("report");

// `runStream` returns a ReadableStream, which can be read with `getReader()`
// or, as here, iterated with `for await`.
// The lock stays acquired until this loop ends, even when it stops early.
for await (const line of lock.runStream(readLines())) {
    console.log(line);
}
