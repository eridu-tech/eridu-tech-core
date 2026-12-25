import { describe, expect, test } from "vite-plus/test";

import { createWorkspaceFiles, testSetup } from "../../internal/src/testing.ts";
import template from "./template.ts";

const existingWorkspace = createWorkspaceFiles({
    exports: {
        "./payments": "./dist/payments/impl/core/_module-exports.js",
        "./payments/contracts": "./dist/payments/contracts/_module-exports.js",
    },
    tags: [{ name: "Payments", description: "All payments tests" }],
});

describe("eridu-contracts generator", () => {
    test("Should add contracts to an existing module", async () => {
        const creation = await testSetup(template, {
            module: "payments",
            name: "payment-refund",
            groupExports: [
                'export type * from "@/payments/contracts/payment-charge.contract.js";',
                'export type * from "@/payments/contracts/payment-charge.type.js";',
                "",
            ].join("\n"),
            ...existingWorkspace,
        });

        expect(creation).toMatchInlineSnapshot(`
          {
            "files": {
              "src": {
                "payments": {
                  "contracts": {
                    "_module-exports.ts": "export type * from "@/payments/contracts/payment-charge.contract.js";
          export type * from "@/payments/contracts/payment-charge.type.js";
          export type * from "@/payments/contracts/payment-refund.contract.js";
          export type * from "@/payments/contracts/payment-refund.type.js";
          ",
                    "payment-refund.contract.ts": "import type { PaymentRefundId } from "@/payments/contracts/payment-refund.type.js";

          /**
           * Contract for payment-refund.
           */
          export type IPaymentRefund = {
              readonly id: PaymentRefundId;
          };
          ",
                    "payment-refund.type.ts": "/**
           * Identifier type for payment-refund.
           */
          export type PaymentRefundId = string;
          ",
                  },
                },
              },
            },
            "suggestions": [],
          }
        `);
    });

    test("Should create the contracts exports file when the module has none", async () => {
        const creation = await testSetup(template, {
            module: "payments",
            name: "payment-refund",
            ...createWorkspaceFiles({
                exports: { "./payments": "./dist/payments/impl/core/_module-exports.js" },
                tags: [{ name: "Payments", description: "All payments tests" }],
            }),
        });

        expect(creation).toMatchInlineSnapshot(`
          {
            "files": {
              "package.json": "{
              "name": "eridu-tech",
              "exports": {
                  "./existing": "./dist/existing.js",
                  "./payments": "./dist/payments/impl/core/_module-exports.js",
                  "./payments/contracts": {
                      "import": {
                          "types": "./dist/payments/contracts/_module-exports.d.ts",
                          "default": "./dist/payments/contracts/_module-exports.js"
                      },
                      "require": {
                          "types": "./dist/payments/contracts/_module-exports.d.cts",
                          "default": "./dist/payments/contracts/_module-exports.cjs"
                      }
                  }
              }
          }
          ",
              "src": {
                "payments": {
                  "contracts": {
                    "_module-exports.ts": "export type * from "@/payments/contracts/payment-refund.contract.js";
          export type * from "@/payments/contracts/payment-refund.type.js";
          ",
                    "payment-refund.contract.ts": "import type { PaymentRefundId } from "@/payments/contracts/payment-refund.type.js";

          /**
           * Contract for payment-refund.
           */
          export type IPaymentRefund = {
              readonly id: PaymentRefundId;
          };
          ",
                    "payment-refund.type.ts": "/**
           * Identifier type for payment-refund.
           */
          export type PaymentRefundId = string;
          ",
                  },
                },
              },
            },
            "suggestions": [],
          }
        `);
    });
});
