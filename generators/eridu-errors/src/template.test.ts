import { describe, expect, test } from "vite-plus/test";

import { createWorkspaceFiles, testSetup } from "../../internal/src/testing.ts";
import template from "./template.ts";

describe("eridu-errors generator", () => {
    test("Should add error files to an existing module", async () => {
        const creation = await testSetup(template, {
            module: "payments",
            name: "payment-refund",
            groupExports: [
                'export type * from "@/payments/contracts/payments.contract.js";',
                'export * from "@/payments/contracts/payments.errors.js";',
                'export type * from "@/payments/contracts/payments.type.js";',
                "",
            ].join("\n"),
            ...createWorkspaceFiles({
                exports: {
                    "./payments": "./dist/payments/impl/core/_module-exports.js",
                    "./payments/contracts": "./dist/payments/contracts/_module-exports.js",
                },
                tags: [{ name: "Payments", description: "All payments tests" }],
            }),
        });

        expect(creation).toMatchInlineSnapshot(`
          {
            "files": {
              "src": {
                "payments": {
                  "contracts": {
                    "_module-exports.ts": "export * from "@/payments/contracts/payment-refund.errors.js";
          export type * from "@/payments/contracts/payments.contract.js";
          export * from "@/payments/contracts/payments.errors.js";
          export type * from "@/payments/contracts/payments.type.js";
          ",
                    "payment-refund.errors.ts": "/**
           * Error thrown when a payment-refund operation fails.
           */
          export class PaymentRefundError extends Error {
              static create(message: string, cause?: unknown): PaymentRefundError {
                  return new PaymentRefundError(message, cause);
              }

              /**
               * Note: Do not instantiate \`PaymentRefundError\` directly via the constructor. Use the static \`create()\` factory method instead.
               */
              constructor(message: string, cause?: unknown) {
                  super(message, { cause });
                  this.name = PaymentRefundError.name;
              }
          }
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
