#!/usr/bin/env node

import { runGeneratorCli } from "../../internal/src/cli.ts";
import template from "../src/template.ts";

try {
    process.exitCode = await runGeneratorCli(template, "test-utility");
} catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
}
