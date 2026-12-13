import { use } from "eridu-tech/middleware";
import { withBeforeAbortFactory } from "eridu-tech/transaction-context/middlewares";
import { transactionContextResolver } from "./transaction-context.js";

const withBeforeAbort = withBeforeAbortFactory(transactionContextResolver);

const sendNotification = async (userId: string): Promise<void> => {
    // ...
};

const sendNotificationWithHook = use(sendNotification, withBeforeAbort());

await transactionContextResolver
    .use("primary")
    .run({ scope: () => sendNotificationWithHook("1") });
