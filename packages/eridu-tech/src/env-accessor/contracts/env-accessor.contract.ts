// oxlint-disable-next-line @typescript-eslint/no-unused-vars
import type { UninitializedEnvAccessorError } from "@/env-accessor/contracts/env-accessor.errors.js";
import type { IAsyncInitizable, UndefinedToNull } from "@/utilities/contracts/_module-exports.js";

/**
 * Raw environment values before schema validation. Each key maps to a string,
 * number, or boolean.
 */
export type RawEnvConfig = Partial<Record<string, string | number | boolean>>;

/**
 * Shape of a validated environment config. Each key maps to a string, number,
 * or boolean.
 */
export type BaseEnvConfig = Partial<Record<string, string | number | boolean>>;

/**
 * `IEnvAccessor` provides type-safe access to env variables.
 */
export type IEnvAccessor<TEnvConfig extends BaseEnvConfig = BaseEnvConfig> = IAsyncInitizable & {
    /**
     * Get a value from the environment config, or null if missing/undefined.
     *
     * @param field The env field to retrieve.
     * @returns The value or null if not present.
     * @throws {UninitializedEnvAccessorError} If called before initialization.
     */
    get<TField extends keyof TEnvConfig, TValue extends TEnvConfig[TField]>(
        field: TField,
    ): UndefinedToNull<TValue>;

    /**
     * Get a value from the environment config, or return default value.
     *
     * @param field The env field to retrieve.
     * @param defaultValue The default value when not found.
     * @returns The value or default value.
     * @throws {UninitializedEnvAccessorError} If called before initialization.
     */
    getOr<TField extends keyof TEnvConfig, TValue extends TEnvConfig[TField]>(
        field: TField,
        defaultValue: NonNullable<TValue>,
    ): NonNullable<TValue>;

    /**
     * Get the whole environment config object.
     *
     * @returns The complete environment config object.
     * @throws {UninitializedEnvAccessorError} If called before initialization.
     */
    getAll(): TEnvConfig;
};
