import { use } from "eridu-tech/middleware";
import { withBeforeCommitFactory } from "eridu-tech/transaction-context/middlewares";
import { transactionContextResolver } from "./transaction-context.js";

const withBeforeCommit = withBeforeCommitFactory(transactionContextResolver);

const sendNotification = async (userId: string): Promise<void> => {
    // ...
};

const sendNotificationWithHook = use(sendNotification, withBeforeCommit());

await transactionContextResolver
    .use("primary")
    .run({ scope: () => sendNotificationWithHook("1") });
