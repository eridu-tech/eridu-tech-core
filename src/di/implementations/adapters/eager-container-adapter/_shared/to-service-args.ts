import type { ToTokenDeps } from "@/di/contracts/container.contract.js";
import type { ContextToken } from "@/execution-context/contracts/execution-context.contract.js";
import type { TokenMap } from "@/execution-context/implementations/derivables/execution-context/token-map.js";

/**
 * Maps a factory's dependency tokens to the argument object passed to it.
 *
 * Every key in `deps` becomes an argument name; its value is looked up in
 * `values` using the dependency token.
 *
 * The dependency tokens in `deps` must match the tokens stored in `values`
 * (tokens are compared by identity).
 *
 * @param deps - Argument names mapped to their dependency tokens.
 * @param values - Resolved service values keyed by token.
 * @returns Argument names mapped to the resolved values.
 */
export function toServiceArgs(
    deps: ToTokenDeps,
    values: TokenMap<ContextToken, unknown>,
): Record<string, unknown> {
    const factoryArgsArray: Array<[string, unknown]> = [];

    for (const [key, token] of Object.entries(deps)) {
        const value = values.get(token);
        factoryArgsArray.push([key, value]);
    }

    return Object.fromEntries(factoryArgsArray);
}
