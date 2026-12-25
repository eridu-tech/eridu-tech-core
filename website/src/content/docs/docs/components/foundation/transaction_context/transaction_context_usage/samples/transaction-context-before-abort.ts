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

        // Registered as a before-abort hook, so it runs before the transaction aborts
        await transactionContext.beforeAbort(() => sendNotification("1"));

        throw new Error("abort transaction");
    },
});
