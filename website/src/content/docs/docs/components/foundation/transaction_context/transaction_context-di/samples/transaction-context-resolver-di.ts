import { ProxyTransactionContextResolver } from "eridu-tech/transaction-context";

import { container } from "./container.js";
import { resolverToken } from "./register-transaction-context-resolver-provider.js";

import type { Adapters } from "./register-transaction-context-resolver-provider.js";

export const transactionContext = new ProxyTransactionContextResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(resolverToken);
    },
});

await container.init();
