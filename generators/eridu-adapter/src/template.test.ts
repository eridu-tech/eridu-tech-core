import { describe, expect, test } from "vite-plus/test";

import { createWorkspaceFiles, testSetup } from "../../internal/src/testing.ts";
import template from "./template.ts";

describe("eridu-adapter generator", () => {
    test("Should add an adapter to an existing module", async () => {
        const creation = await testSetup(template, {
            module: "payments",
            name: "redis",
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
                  "./payments/redis-adapter": {
                      "import": {
                          "types": "./dist/payments/impl/adapters/redis-adapter/_module-exports.d.ts",
                          "default": "./dist/payments/impl/adapters/redis-adapter/_module-exports.js"
                      },
                      "require": {
                          "types": "./dist/payments/impl/adapters/redis-adapter/_module-exports.d.cts",
                          "default": "./dist/payments/impl/adapters/redis-adapter/_module-exports.cjs"
                      }
                  }
              }
          }
          ",
              "src": {
                "payments": {
                  "impl": {
                    "adapters": {
                      "redis-adapter": {
                        "_module-exports.ts": "export * from "@/payments/impl/adapters/redis-adapter/redis.adapter.js";
          ",
                        "redis.adapter.test.ts": "import { describe, expect, test } from "vite-plus/test";
          import { RedisAdapter } from "@/payments/impl/adapters/redis-adapter/_module-exports.js";

          describe("class: RedisAdapter", { tags: ["Adapters", "Impl", "Payments"] }, () => {
              test("Should expose the configured id", () => {
                  const id = "test-id";
                  const adapter = new RedisAdapter(id);

                  expect(adapter.id).toBe(id);
              });
          });
          ",
                        "redis.adapter.ts": "/**
           * Adapter implementation for redis.
           */
          export class RedisAdapter {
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
