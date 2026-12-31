import { defineProviderFactory } from "eridu-tech/di/contracts";
import { superJsonSerdeProvider } from "eridu-tech/serde/super-json-serde-adapter";

import { container } from "./container.js";
import { FileLog, Log } from "./log.js";

// A provider factory registers related services and returns their tokens
export const loggingTokens = container.registerProvider(
    defineProviderFactory((register) => {
        const log = register.registerFactory({
            label: "Log",
            factory: () => new Log(),
            deps: {},
        });

        const fileLog = register.registerFactory({
            label: "FileLog",
            factory: () => new FileLog(),
            deps: {},
        });

        return { log, fileLog };
    }),
);

// Built-in provider functions are exported from their module entrypoints
export const { superJsonSerde } = container.registerProvider(superJsonSerdeProvider());
