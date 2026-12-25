import { transactionContext } from "./transaction-context-initial-config.js";

async function sendNotification(userId: string): Promise<void> {
    // ...
}

await transactionContext.run({
    scope: async () => {
        await transactionContext.current
            .insertInto("users")
            .values({ id: "1", name: "Jose" })
            .execute();

        // Registered as an after-abort hook, so it runs after the transaction aborts
        await transactionContext.afterAbort(() => sendNotification("1"));

        throw new Error("abort transaction");
    },
});
