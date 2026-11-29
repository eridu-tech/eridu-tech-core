import { TRANSACTION_PROPAGATION } from "eridu-tech/transaction-context/contracts";
import { transactionContext } from "./transaction-context-initial-config.js";

async function* names(): AsyncIterable<string> {
    yield "Jose";
    yield "Ana";
}

await transactionContext.run(async () => {
    // Joins the transaction opened by run() instead of starting a new one
    for await (const name of transactionContext.runStream(
        TRANSACTION_PROPAGATION.REQUIRED,
        names(),
    )) {
        console.log(name);
    }
});
