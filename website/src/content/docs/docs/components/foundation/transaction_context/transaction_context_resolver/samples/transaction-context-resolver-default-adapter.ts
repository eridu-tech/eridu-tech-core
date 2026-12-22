import { transactionContextResolver } from "./transaction-context-resolver-initial-config.js";

await transactionContextResolver.use().run({
    scope: async () => {
        // Perform work using the default (mongodb) adapter's transaction.
        await transactionContextResolver.afterCommit(async () => {
            console.log("Transaction committed");
        });
    },
});
