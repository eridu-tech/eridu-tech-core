import { transactionContext } from "./transaction-context-initial-config.js";

await transactionContext.run({
    beforeStart: () => {
        console.log("starting a new transaction");
    },
    scope: async () => {
        await transactionContext.current
            .insertInto("users")
            .values({ id: "1" })
            .execute();
    },
});
