import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpTransactionAdapter } from "@/transaction-context/implementations/adapters/no-op-transaction-adapter/_module-exports.js";
import { noOpTransactionProvider } from "@/transaction-context/implementations/adapters/no-op-transaction-provider/_module-exports.js";

describe(
    "function: noOpTransactionProvider",
    { tags: ["Memory", "Implementations", "TransactionContext"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a no-op transaction adapter", async () => {
            const client = { value: 1 };
            const clientToken = container.registerValue({
                label: "client",
                value: client,
            });
            const { noOpTransaction } = container.registerProvider(
                noOpTransactionProvider({ client: clientToken }),
            );

            await container.init();

            const adapter = container.resolveOrFail(noOpTransaction);

            expect(adapter).toBeInstanceOf(NoOpTransactionAdapter);
            expect(adapter.client).toBe(client);

            await container.deInit();
        });
    },
);
