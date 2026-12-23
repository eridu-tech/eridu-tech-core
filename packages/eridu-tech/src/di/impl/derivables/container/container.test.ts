/**
 * @module DI
 */

import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/derivables/_module-exports.js";
import { containerTestSuite } from "@/di/impl/test-utilities/_module-exports.js";

describe("class: Container", { tags: ["Memory", "Derivables", "Di"] }, () => {
    containerTestSuite({
        createContainer: () => {
            return new Container({
                adapter: new EagerContainerAdapter(),
            });
        },
        test,
        beforeEach,
        expect,
        describe,
    });
});
