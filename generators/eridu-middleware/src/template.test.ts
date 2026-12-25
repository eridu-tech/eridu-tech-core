import { describe, expect, test } from "vite-plus/test";

import { createWorkspaceFiles, testSetup } from "../../internal/src/testing.ts";
import template from "./template.ts";

describe("eridu-middleware generator", () => {
    test("Should add a middleware to an existing module", async () => {
        const creation = await testSetup(template, {
            module: "payments",
            name: "with-payment-prefix",
            groupExports: [
                'export * from "@/payments/impl/middlewares/with-logger/_module.js";',
                'export * from "@/payments/impl/middlewares/with-tracing/_module.js";',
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
                  "./payments/middlewares": {
                      "import": {
                          "types": "./dist/payments/impl/middlewares/_module-exports.d.ts",
                          "default": "./dist/payments/impl/middlewares/_module-exports.js"
                      },
                      "require": {
                          "types": "./dist/payments/impl/middlewares/_module-exports.d.cts",
                          "default": "./dist/payments/impl/middlewares/_module-exports.cjs"
                      }
                  }
              }
          }
          ",
              "src": {
                "payments": {
                  "impl": {
                    "middlewares": {
                      "_module-exports.ts": "export * from "@/payments/impl/middlewares/with-logger/_module.js";
          export * from "@/payments/impl/middlewares/with-payment-prefix/_module.js";
          export * from "@/payments/impl/middlewares/with-tracing/_module.js";
          ",
                      "with-payment-prefix": {
                        "_module.ts": "export * from "@/payments/impl/middlewares/with-payment-prefix/with-payment-prefix.js";
          ",
                        "with-payment-prefix.test.ts": "import { describe, expect, test, vi } from "vite-plus/test";
          import { withPaymentPrefix } from "@/payments/impl/middlewares/with-payment-prefix/_module.js";

          describe("function: withPaymentPrefix", { tags: ["Middlewares", "Impl", "Payments"] }, () => {
              test("Should forward the arguments to the next handler", () => {
                  const next = vi.fn<(args?: Array<unknown>) => unknown>().mockReturnValue("result");

                  const result = withPaymentPrefix({
                      args: ["value"],
                      next,
                      name: "target",
                  });

                  expect(next).toHaveBeenCalledWith(["value"]);
                  expect(result).toBe("result");
              });
          });
          ",
                        "with-payment-prefix.ts": "import { defineMiddleware } from "@/middleware/contracts/_module-exports.js";
          import type { MiddlewareFn } from "@/middleware/contracts/_module-exports.js";

          /**
           * Middleware that forwards each call to the next handler.
           */
          export const withPaymentPrefix: MiddlewareFn = defineMiddleware(({ args, next }) => {
              return next(args);
          });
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
