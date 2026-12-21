/**
 * @module DI
 */

import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { containerTestSuite } from "@/di/implementations/test-utilities/_module-exports.js";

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
