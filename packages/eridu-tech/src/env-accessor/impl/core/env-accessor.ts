import { UninitializedEnvAccessorError } from "@/env-accessor/contracts/_module-exports.js";
import {
    resolveOneOrMore,
    isInvocable,
    callInvocable,
    validate,
} from "@/utilities/impl/core/_module-exports.js";

import type {
    BaseEnvConfig,
    IEnvAccessor,
    RawEnvConfig,
} from "@/env-accessor/contracts/_module-exports.js";
import type { UndefinedToNull } from "@/utilities/contracts/_module-exports.js";
import type { OneOrMore, AsyncLazyable, AsyncLazy } from "@/utilities/impl/core/_module-exports.js";
import type { StandardSchemaV1 } from "@standard-schema/spec";

/**
 * Settings for configuring an {@link  EnvAccessor | `EnvAccessor`} instance.
 *
 * @template TEnvConfig The environment config type.
 */
export type EnvAccessorSettings<TEnvConfig extends BaseEnvConfig = BaseEnvConfig> = {
    /**
     * The schema used to validate and type the environment config.
     */
    schema: StandardSchemaV1<Partial<Record<string, string>>, TEnvConfig>;

    /**
     * One or more sources (sync/async/lazy) providing raw environment config values.
     */
    sources: OneOrMore<AsyncLazyable<RawEnvConfig>>;
};

/**
 * `EnvAccessor` provides type-safe access to environment variables, with optional schema validation.
 *
 * It supports multiple sources (sync/async/lazy), schema validation, and convenient access patterns.
 *
 * @template TEnvConfig The environment config type.
 *
 */
export class EnvAccessor<TEnvConfig extends BaseEnvConfig> implements IEnvAccessor<TEnvConfig> {
    #envConfig: TEnvConfig | null = null;

    readonly #schema: StandardSchemaV1<Partial<Record<string, string>>, TEnvConfig>;

    readonly #sources: OneOrMore<AsyncLazyable<RawEnvConfig>>;

    constructor(settings: EnvAccessorSettings<TEnvConfig>) {
        const { schema, sources } = settings;
        this.#schema = schema;
        this.#sources = sources;
    }

    /**
     * Initialize the EnvAccessor by resolving all sources and validating the merged config.
     *
     * @returns Promise that resolves when initialization is complete.
     */
    async init(): Promise<void> {
        const resolvedSource = resolveOneOrMore(this.#sources).map<AsyncLazy<RawEnvConfig>>(
            (source) => {
                if (isInvocable(source)) {
                    return source;
                }
                return () => source;
            },
        );

        let mergedRawConfig: RawEnvConfig = {};
        for (const source of resolvedSource) {
            mergedRawConfig = {
                ...mergedRawConfig,
                ...(await callInvocable(source)),
            };
        }

        this.#envConfig = await validate(this.#schema, mergedRawConfig);
    }

    get<TField extends keyof TEnvConfig, TValue extends TEnvConfig[TField]>(
        field: TField,
    ): UndefinedToNull<TValue> {
        if (this.#envConfig === null) {
            throw UninitializedEnvAccessorError.create();
        }
        const value = this.#envConfig[field] ?? null;
        return value as UndefinedToNull<TValue>;
    }

    getOr<TField extends keyof TEnvConfig, TValue extends TEnvConfig[TField]>(
        field: TField,
        defaultValue: NonNullable<TValue>,
    ): NonNullable<TValue> {
        const value = this.get(field);
        if (value === null) {
            return defaultValue;
        }
        return value as unknown as NonNullable<TValue>;
    }

    getAll(): TEnvConfig {
        if (this.#envConfig === null) {
            throw UninitializedEnvAccessorError.create();
        }
        return this.#envConfig;
    }
}
