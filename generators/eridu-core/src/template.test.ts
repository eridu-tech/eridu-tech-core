import { describe, expect, test } from "vite-plus/test";

import { createWorkspaceFiles, testSetup } from "../../internal/src/testing.ts";
import template from "./template.ts";

describe("eridu-core generator", () => {
    test("Should add a core component to an existing module", async () => {
        const creation = await testSetup(template, {
            module: "payments",
            name: "payment-ledger",
            groupExports: 'export * from "@/payments/impl/core/payment-gateway/_module.js";\n',
            ...createWorkspaceFiles({
                exports: { "./payments": "./dist/payments/impl/core/_module-exports.js" },
                tags: [{ name: "Payments", description: "All payments tests" }],
            }),
        });

        expect(creation).toMatchInlineSnapshot(`
          {
            "files": {
              "src": {
                "payments": {
                  "impl": {
                    "core": {
                      "_module-exports.ts": "export * from "@/payments/impl/core/payment-gateway/_module.js";
          export * from "@/payments/impl/core/payment-ledger/_module.js";
          ",
                      "payment-ledger": {
                        "_module.ts": "export * from "@/payments/impl/core/payment-ledger/payment-ledger.js";
          ",
                        "payment-ledger.test.ts": "import { describe, expect, test } from "vite-plus/test";
          import { PaymentLedger } from "@/payments/impl/core/payment-ledger/_module.js";

          describe("class: PaymentLedger", { tags: ["Core", "Impl", "Payments"] }, () => {
              test("Should expose the configured id", () => {
                  const id = "test-id";
                  const instance = new PaymentLedger(id);

                  expect(instance.id).toBe(id);
              });
          });
          ",
                        "payment-ledger.ts": "/**
           * Core component for payment-ledger.
           */
          export class PaymentLedger {
              readonly id: string;

              constructor(id: string) {
                  this.id = id;
              }
          }
          ",
                      },
                    },
                  },
                },
              },
            },
            "suggestions": [],
          }
        `);
    });
});
