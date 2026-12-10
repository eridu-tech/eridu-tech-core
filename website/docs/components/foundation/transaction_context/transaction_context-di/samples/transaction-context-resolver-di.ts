import { genericToken, LIFETIME } from "eridu-tech/di/contracts";
import {
    ProxyTransactionContextResolver,
    TransactionContextResolver,
} from "eridu-tech/transaction-context";
import { container, executionContext } from "./container.js";
import { mongodbTransactionAdapter } from "./mongodb-transaction-adapter.js";
import { sqliteTransactionAdapter } from "./sqlite-transaction-adapter.js";

type Adapters = "primary" | "secondary";

const resolverToken = genericToken<TransactionContextResolver<Adapters>>(
    "transactionContextResolver",
);

container.registerFactory({
    token: resolverToken,
    factory: () =>
        new TransactionContextResolver<Adapters>({
            adapters: {
                primary: mongodbTransactionAdapter,
                secondary: sqliteTransactionAdapter,
            },
            defaultAdapter: "primary",
            executionContext,
        }),
    onAfterInit: (resolver) => {
        resolver.init();
    },
    deps: {},
    lifetime: LIFETIME.SINGLETON,
});

export const transactionContext = new ProxyTransactionContextResolver<Adapters>(
    {
        get: () => {
            return container.resolveOrFail(resolverToken);
        },
    },
);

await container.init();
