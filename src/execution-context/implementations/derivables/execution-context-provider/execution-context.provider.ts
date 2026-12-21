/**
 * @module ExecutionContext
 */

import { ExecutionContext } from "@/execution-context/implementations/derivables/execution-context/execution-context.js";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type {
    IContext,
    IExecutionContextAdapter,
} from "@/execution-context/contracts/_module-exports.js";

/**
 * Settings for {@link executionContextProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context"`
 * @group Derivables
 */
export type ExecutionContextProviderSettings =
    EnhancerSetting<ExecutionContext> & {
        /**
         * Adapter that stores and manages context values.
         */
        adapter: IExecutionContextAdapter<IContext>;
    };

/**
 * Tokens exposed by {@link executionContextProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context"`
 * @group Derivables
 */
export type ExecutionContextExports = {
    executionContext: ExecutionContext;
};

/**
 * Creates a provider factory that registers an {@link ExecutionContext}.
 *
 * @param settings - Provider settings.
 * @returns A provider factory exposing the `executionContext` token.
 *
 * IMPORT_PATH: `"eridu-tech/execution-context"`
 * @group Derivables
 */
export function executionContextProvider(
    settings: ExecutionContextProviderSettings,
): ProviderFactory<ExecutionContextExports> {
    return (container) => {
        return {
            executionContext: container.registerValue({
                label: ExecutionContext.name,
                enhance: settings.enhance,
                value: new ExecutionContext({ adapter: settings.adapter }),
            }),
        };
    };
}
