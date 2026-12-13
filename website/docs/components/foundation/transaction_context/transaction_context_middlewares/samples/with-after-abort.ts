import { use } from "eridu-tech/middleware";
import { withAfterAbortFactory } from "eridu-tech/transaction-context/middlewares";
import { transactionContextResolver } from "./transaction-context.js";

const withAfterAbort = withAfterAbortFactory(transactionContextResolver);

const sendNotification = async (userId: string): Promise<void> => {
    // ...
};

const sendNotificationWithHook = use(sendNotification, withAfterAbort());

await transactionContextResolver
    .use("primary")
    .run({ scope: () => sendNotificationWithHook("1") });
