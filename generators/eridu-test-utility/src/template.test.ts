import { describe, expect, test } from "vite-plus/test";

import { createWorkspaceFiles, testSetup } from "../../internal/src/testing.ts";
import template from "./template.ts";

describe("eridu-test-utility generator", () => {
    test("Should add a test suite to an existing module", async () => {
        const creation = await testSetup(template, {
            module: "payments",
            name: "payment",
            groupExports:
                'export * from "@/payments/impl/test-utilities/payment-ledger.test-suite.js";\n',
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
                  "./payments/test-utilities": {
                      "import": {
                          "types": "./dist/payments/impl/test-utilities/_module-exports.d.ts",
                          "default": "./dist/payments/impl/test-utilities/_module-exports.js"
                      },
                      "require": {
                          "types": "./dist/payments/impl/test-utilities/_module-exports.d.cts",
                          "default": "./dist/payments/impl/test-utilities/_module-exports.cjs"
                      }
                  }
              }
          }
          ",
              "src": {
                "payments": {
                  "impl": {
                    "test-utilities": {
                      "_module-exports.ts": "export * from "@/payments/impl/test-utilities/payment-ledger.test-suite.js";
          export * from "@/payments/impl/test-utilities/payment.test-suite.js";
          ",
                      "payment.test-suite.ts": "import type { ExpectStatic, SuiteAPI, TestAPI, beforeEach } from "vite-plus/test";

          export type PaymentTestSuiteSettings = {
              expect: ExpectStatic;
              test: TestAPI;
              describe: SuiteAPI;
              beforeEach: typeof beforeEach;
              createInstance: () => unknown;
          };

          /**
           * Reusable test suite for payments.
           */
          export function paymentTestSuite(settings: PaymentTestSuiteSettings): void {
              const { expect, test, describe, createInstance } = settings;

              describe("payment tests:", () => {
                  test("Should create an instance", () => {
                      expect(createInstance()).toBeDefined();
                  });
              });
          }
          ",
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
