import { transactionContext } from "./transaction-context-initial-config.js";

await transactionContext.run({
    afterStart: () => {
        console.log("transaction started");
    },
    scope: async () => {
        await transactionContext.current
            .insertInto("users")
            .values({ id: "1" })
            .execute();
    },
});
