import { describe, expect, test } from "vite-plus/test";

import { createWorkspaceFiles, testSetup } from "../../internal/src/testing.ts";
import template from "./template.ts";

describe("eridu-module generator", () => {
    test("Should scaffold a new module and register it in the workspace", async () => {
        const creation = await testSetup(template, {
            module: "payments",
            name: "payments",
            ...createWorkspaceFiles(),
        });

        expect(creation).toMatchInlineSnapshot(`
          {
            "files": {
              "package.json": "{
              "name": "eridu-tech",
              "exports": {
                  "./existing": "./dist/existing.js",
                  "./payments": {
                      "import": {
                          "types": "./dist/payments/impl/core/_module-exports.d.ts",
                          "default": "./dist/payments/impl/core/_module-exports.js"
                      },
                      "require": {
                          "types": "./dist/payments/impl/core/_module-exports.d.cts",
                          "default": "./dist/payments/impl/core/_module-exports.cjs"
                      }
                  },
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
                    "_module-exports.ts": "export type * from "@/payments/contracts/payments.contract.js";
          export * from "@/payments/contracts/payments.errors.js";
          export type * from "@/payments/contracts/payments.type.js";
          ",
                    "payments.contract.ts": "import type { PaymentsId } from "@/payments/contracts/payments.type.js";

          /**
           * Contract for payments.
           */
          export type IPayments = {
              readonly id: PaymentsId;
          };
          ",
                    "payments.errors.ts": "/**
           * Error thrown when a payments operation fails.
           */
          export class PaymentsError extends Error {
              static create(message: string, cause?: unknown): PaymentsError {
                  return new PaymentsError(message, cause);
              }

              /**
               * Note: Do not instantiate \`PaymentsError\` directly via the constructor. Use the static \`create()\` factory method instead.
               */
              constructor(message: string, cause?: unknown) {
                  super(message, { cause });
                  this.name = PaymentsError.name;
              }
          }
          ",
                    "payments.type.ts": "/**
           * Identifier type for payments.
           */
          export type PaymentsId = string;
          ",
                  },
                  "impl": {
                    "core": {
                      "_module-exports.ts": "export * from "@/payments/impl/core/payments/_module.js";
          ",
                      "payments": {
                        "_module.ts": "export * from "@/payments/impl/core/payments/payments.js";
          ",
                        "payments.test.ts": "import { describe, expect, test } from "vite-plus/test";
          import { Payments } from "@/payments/impl/core/payments/_module.js";

          describe("class: Payments", { tags: ["Core", "Impl", "Payments"] }, () => {
              test("Should expose the configured id", () => {
                  const id = "test-id";
                  const instance = new Payments(id);

                  expect(instance.id).toBe(id);
              });
          });
          ",
                        "payments.ts": "import type { IPayments, PaymentsId } from "@/payments/contracts/_module-exports.js";

          /**
           * Core implementation of the payments module.
           */
          export class Payments implements IPayments {
              readonly id: PaymentsId;

              constructor(id: PaymentsId) {
                  this.id = id;
              }
          }
          ",
                      },
                    },
                  },
                },
              },
              "vite.config.ts": "import { defineConfig } from "vite-plus";

          export default defineConfig({
              test: {
                  tags: [
                      {
                          name: "Core",
                          description: "All Core tests",
                      },
                      {
                          name: "Payments",
                          description: "All payments tests",
                      },
                  ],
              },
          });
          ",
              "vitest.shims.ts": "import "vite-plus/test";

          /**
           * @internal
           */
          type Infra =
              | "Core"
              | "Payments";

          declare module "vitest" {
              /**
               * @internal
               */
              interface TestTags {
                  tags: Infra;
              }
          }
          ",
            },
            "suggestions": [
              "Core component: Payments implements IPayments.",
              "Run the tests: vp -C packages/eridu-tech test src/payments/impl/core/payments/payments.test.ts",
            ],
          }
        `);
    });
});
