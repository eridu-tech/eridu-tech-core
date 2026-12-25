import {
    ProxyTransactionContextResolver,
    transactionContextResolverProvider,
} from "eridu-tech/transaction-context";

import { container, executionContext } from "./container.js";
import { mongodbTransactionAdapter } from "./mongodb-transaction-adapter.js";
import { sqliteTransactionAdapter } from "./sqlite-transaction-adapter.js";

type Adapters = "primary" | "secondary";

const primary = container.registerValue({
    label: "mongodbTransactionAdapter",
    value: mongodbTransactionAdapter,
});

const secondary = container.registerValue({
    label: "sqliteTransactionAdapter",
    value: sqliteTransactionAdapter,
});

export const { transactionContextResolver: resolverToken } = container.registerProvider(
    transactionContextResolverProvider<Adapters>({
        adapters: {
            primary,
            secondary,
        },
        defaultAdapter: "primary",
        executionContext,
    }),
);

export const transactionContext = new ProxyTransactionContextResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(resolverToken);
    },
});

await container.init();
