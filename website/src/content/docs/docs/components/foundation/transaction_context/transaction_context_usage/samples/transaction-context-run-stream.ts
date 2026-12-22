import { transactionContext } from "./transaction-context-initial-config.js";

async function* readUserNames(): AsyncIterable<string> {
    // The iterable reads through the transaction that wraps this stream
    const users: { name: string }[] = await transactionContext.current
        .selectFrom("users")
        .select("name")
        .execute();

    yield* users.map((user) => user.name);
}

// The transaction starts when the stream is read and commits when it ends
for await (const name of transactionContext.runStream({
    iterable: readUserNames(),
})) {
    console.log(name);
}
