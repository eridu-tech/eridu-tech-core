import { describe, expect, test } from "vite-plus/test";

import { createWorkspaceFiles, testSetup } from "../../internal/src/testing.ts";
import template from "./template.ts";

describe("eridu-plugin generator", () => {
    test("Should add a plugin to an existing module", async () => {
        const creation = await testSetup(template, {
            module: "payments",
            name: "with-payment-jitter",
            groupExports: [
                'export * from "@/payments/impl/plugins/with-audit/_module.js";',
                'export * from "@/payments/impl/plugins/with-tracing/_module.js";',
                "",
            ].join("\n"),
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
                  "./payments/plugins": {
                      "import": {
                          "types": "./dist/payments/impl/plugins/_module-exports.d.ts",
                          "default": "./dist/payments/impl/plugins/_module-exports.js"
                      },
                      "require": {
                          "types": "./dist/payments/impl/plugins/_module-exports.d.cts",
                          "default": "./dist/payments/impl/plugins/_module-exports.cjs"
                      }
                  }
              }
          }
          ",
              "src": {
                "payments": {
                  "impl": {
                    "plugins": {
                      "_module-exports.ts": "export * from "@/payments/impl/plugins/with-audit/_module.js";
          export * from "@/payments/impl/plugins/with-payment-jitter/_module.js";
          export * from "@/payments/impl/plugins/with-tracing/_module.js";
          ",
                      "with-payment-jitter": {
                        "_module.ts": "export * from "@/payments/impl/plugins/with-payment-jitter/with-payment-jitter.js";
          ",
                        "with-payment-jitter.test.ts": "import { describe, expect, test } from "vite-plus/test";
          import { withPaymentJitter } from "@/payments/impl/plugins/with-payment-jitter/_module.js";

          describe("function: withPaymentJitter", { tags: ["Plugins", "Impl", "Payments"] }, () => {
              test("Should return a plugin function", () => {
                  expect(typeof withPaymentJitter()).toBe("function");
              });
          });
          ",
                        "with-payment-jitter.ts": "import type { PluginFn } from "@/middleware/contracts/_module-exports.js";

          /**
           * Creates a plugin for the payments module.
           */
          export function withPaymentJitter(): PluginFn<object> {
              return () => {
                  // TODO: implement the plugin.
              };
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
