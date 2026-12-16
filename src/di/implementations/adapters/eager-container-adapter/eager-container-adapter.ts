/**
 * @module DI
 */

import { ValidationDiError } from "@/di/contracts/_module-exports.js";
import { toServiceArgs } from "@/di/implementations/adapters/eager-container-adapter/_shared/_module.js";
import { TokenMap } from "@/execution-context/implementations/derivables/execution-context/token-map.js";
import { callInvocable, UnexpectedError } from "@/utilities/_module-exports.js";

import type {
    Deps,
    DiToken,
    IContainerAdapter,
    RegisterFactoryAdapterSettings,
} from "@/di/contracts/_module-exports.js";
import type { ContextToken } from "@/execution-context/contracts/execution-context.contract.js";

/**
 * @internal
 */
class TokenMapHelper<TKey extends ContextToken, TValue> {
    readonly map: TokenMap<TKey, TValue>;

    constructor(map: TokenMap<TKey, TValue>) {
        this.map = map;
    }

    getOrFail(token: TKey): TValue {
        if (!this.map.has(token)) {
            throw UnexpectedError.create("value is not initialized", token);
        }
        return this.map.get(token) as TValue;
    }

    setOrFail(token: TKey, value: TValue): void {
        if (this.map.has(token)) {
            throw UnexpectedError.create("key already exists", token);
        }
        this.map.set(token, value);
    }
}

/**
 * IMPORT_PATH: `"eridu-tech/di/eager-container-adapter"`
 * @group Adapters
 */
export class EagerContainerAdapter implements IContainerAdapter {
    readonly #factoryAdapterSettingsRegistry = new TokenMapHelper(
        new TokenMap<DiToken, RegisterFactoryAdapterSettings>(),
    );
    readonly #serviceRegistry = new TokenMapHelper(
        new TokenMap<DiToken, unknown>(),
    );

    resolve<TService>(token: DiToken<TService>): TService | null {
        if (!this.#serviceRegistry.map.has(token)) {
            return null;
        }
        return this.#assumeType(this.#serviceRegistry.getOrFail(token));
    }

    registerFactory<TService, TDeps extends Deps>(
        settings: RegisterFactoryAdapterSettings<TService, TDeps>,
    ): void {
        const settings_ =
            this.#assumeType<RegisterFactoryAdapterSettings>(settings);

        this.#factoryAdapterSettingsRegistry.map.set(
            settings_.token,
            settings_,
        );
    }

    init(): void {
        const missingOptionalFactories =
            this.#factoriesForMissingOptionalDependency();
        const missingNoneOptionalFactories =
            this.#factoriesForMissingNoneOptionalDependency();

        for (const [token, settings] of [
            ...missingOptionalFactories,
            ...missingNoneOptionalFactories,
        ]) {
            this.#factoryAdapterSettingsRegistry.map.set(token, settings);
        }

        const factoryTokens = new Set(
            this.#factoryAdapterSettingsRegistry.map.keys(),
        );

        while (factoryTokens.size > 0) {
            const sizeBefore = factoryTokens.size;
            for (const token of factoryTokens) {
                const factoryAdapter =
                    this.#factoryAdapterSettingsRegistry.getOrFail(token);

                const canInitialize = this.#canInitialize(factoryAdapter);

                if (canInitialize) {
                    const service = this.#buildService(token);
                    this.#serviceRegistry.setOrFail(
                        factoryAdapter.token,
                        service,
                    );
                    factoryTokens.delete(token);
                }
            }
            const sizeAfter = factoryTokens.size;
            const noProgress = sizeBefore === sizeAfter && sizeBefore !== 0;

            if (noProgress) {
                throw ValidationDiError.create(
                    "cyclic dependency detected",
                    factoryTokens,
                );
            }
        }
    }

    deInit(): void {
        this.#serviceRegistry.map.clear();
        this.#factoryAdapterSettingsRegistry.map.clear();
    }

    #assumeType<TService>(value: unknown): TService {
        return value as TService;
    }

    #buildService(token: DiToken): unknown {
        const factoryAdapter =
            this.#factoryAdapterSettingsRegistry.getOrFail(token);
        const args = this.#getServiceArgs(token);
        const service = callInvocable(factoryAdapter.factory, args);
        return service;
    }

    #getServiceArgs(token: DiToken): Record<string, unknown> {
        const factoryAdapter =
            this.#factoryAdapterSettingsRegistry.getOrFail(token);
        const dependencyValues = new TokenMap(
            Object.values(factoryAdapter.deps).map((depsToken) => {
                return [
                    depsToken,
                    this.#serviceRegistry.getOrFail(depsToken),
                ] as const;
            }),
        );
        const args = toServiceArgs(factoryAdapter.deps, dependencyValues);
        return args;
    }

    #canInitialize(
        factoryAdapter: RegisterFactoryAdapterSettings<
            unknown,
            Partial<Record<string, unknown>>
        >,
    ): boolean {
        const dependencyTokens = Object.values(factoryAdapter.deps);

        const serviceHaveNoArgs = dependencyTokens.length === 0;

        if (serviceHaveNoArgs) {
            return true;
        }

        const allServiceDepsHaveValue = dependencyTokens.every((token) =>
            this.#serviceRegistry.map.has(token),
        );

        return allServiceDepsHaveValue;
    }

    #factoriesForMissingNoneOptionalDependency(): TokenMap<
        DiToken,
        RegisterFactoryAdapterSettings
    > {
        const factoryTokens = new Set(
            this.#factoryAdapterSettingsRegistry.map.keys(),
        );
        const dependencyTokens = new Set<DiToken>();

        for (const token of factoryTokens) {
            const factoryAdapter =
                this.#factoryAdapterSettingsRegistry.getOrFail(token);
            for (const dependency of Object.values(factoryAdapter.deps)) {
                dependencyTokens.add(dependency);
            }
        }

        const missingNoneOptionalTokens = [...dependencyTokens].filter(
            (token) => !token.optional && !factoryTokens.has(token),
        );

        const missingFactories = new TokenMap<
            DiToken,
            RegisterFactoryAdapterSettings
        >();
        for (const missingNoneOptionalToken of missingNoneOptionalTokens) {
            missingFactories.set(missingNoneOptionalToken, {
                deps: {},
                factory: () => {
                    throw UnexpectedError.create(
                        "non-optional dependency token is not registered",
                        missingNoneOptionalToken,
                    );
                },
                token: missingNoneOptionalToken,
            });
        }
        return missingFactories;
    }

    #factoriesForMissingOptionalDependency(): TokenMap<
        DiToken,
        RegisterFactoryAdapterSettings
    > {
        const factoryTokens = new Set(
            this.#factoryAdapterSettingsRegistry.map.keys(),
        );
        const dependencyTokens = new Set<DiToken>();

        for (const token of factoryTokens) {
            const factoryAdapter =
                this.#factoryAdapterSettingsRegistry.getOrFail(token);
            for (const dependency of Object.values(factoryAdapter.deps)) {
                dependencyTokens.add(dependency);
            }
        }

        const allTokens = new Set([...dependencyTokens, ...factoryTokens]);
        const missingOptionalTokens = [...allTokens].filter(
            (token) => token.optional && !factoryTokens.has(token),
        );

        const DEFAULT_VALUE_FOR_MISSING_OPTIONAL_NODE = null;

        const missingFactories = new TokenMap<
            DiToken,
            RegisterFactoryAdapterSettings
        >();
        for (const missingOptionalToken of missingOptionalTokens) {
            missingFactories.set(missingOptionalToken, {
                deps: {},
                factory: () => DEFAULT_VALUE_FOR_MISSING_OPTIONAL_NODE,
                token: missingOptionalToken,
            });
        }
        return missingFactories;
    }

    fork(): IContainerAdapter {
        const forked = new EagerContainerAdapter();

        for (const [token, settings] of this.#factoryAdapterSettingsRegistry
            .map) {
            forked.#factoryAdapterSettingsRegistry.map.set(token, settings);
        }

        for (const [token, service] of this.#serviceRegistry.map) {
            forked.#serviceRegistry.map.set(token, service);
        }

        return forked;
    }
}
