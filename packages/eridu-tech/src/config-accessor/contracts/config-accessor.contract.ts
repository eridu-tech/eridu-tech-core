// eslint-disable-next-line import/order
import type { UndefinedToNull } from "@/utilities/contracts/_module-exports.js";
import type { OneOrArray } from "@/utilities/impl/core/_module-exports.js";
// eslint-disable-next-line import/consistent-type-specifier-style, import/order
import type { Get, Paths } from "type-fest";

/**
 * Primitive value allowed in a configuration field.
 */
export type FieldConfigValue = string | number | boolean;

/**
 * Base shape of a configuration object.
 *
 * Each key maps to a {@link FieldConfigValue}, a record of field values, or an
 * array of either.
 */
export type BaseConfig = Partial<
    Record<string, OneOrArray<FieldConfigValue | Partial<Record<string, FieldConfigValue>>>>
>;

export function defineConfig<TConfig extends BaseConfig>(config: TConfig): TConfig {
    return config;
}

/**
 * Path strings accepted by {@link IConfigAccessor}. Root keys and their direct
 * child keys are included.
 *
 * @typeParam TConfig - The configuration object type.
 */
export type RestrictedPaths<TConfig> = Paths<
    TConfig,
    {
        /**
         * Limits path recursion to a single nested level.
         */
        maxRecursionDepth: 1;
    }
>;

/**
 * Value stored at `TPath` in `TConfig`, with `undefined` converted to `null`.
 *
 * @typeParam TConfig - The configuration object type.
 * @typeParam TPath - A path string within `TConfig`.
 */
export type PathValue<TConfig, TPath extends string> = UndefinedToNull<Get<TConfig, TPath>>;

/**
 * `IConfigAccessor` provides type-safe access to configuration objects.
 */
export type IConfigAccessor<TConfig extends BaseConfig = BaseConfig> = {
    /**
     * Get a value from the config, or null if missing/undefined.
     *
     * @param path The config value path to retrieve.
     * @returns The value or null if not present.
     */
    get<TPath extends RestrictedPaths<TConfig>>(path: TPath): PathValue<TConfig, TPath>;

    /**
     * Get a value from the config, or return default value.
     *
     * @param path The config value path to retrieve.
     * @param defaultValue The default value when not found.
     * @returns The value or default value.
     */
    getOr<TPath extends RestrictedPaths<TConfig>>(
        path: TPath,
        defaultValue: NonNullable<Get<TConfig, TPath>>,
    ): NonNullable<PathValue<TConfig, TPath>>;

    /**
     * Get the whole configuration object.
     *
     * @returns The complete configuration object.
     */
    getAll(): TConfig;
};
