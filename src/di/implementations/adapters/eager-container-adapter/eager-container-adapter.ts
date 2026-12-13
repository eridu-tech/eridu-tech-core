/**
 * @module DI
 */

import { callInvocable, UnexpectedError } from "@/utilities/_module-exports.js";

import type {
    Deps,
    DiToken,
    IContainerAdapter,
    RegisterFactoryAdapterSettings,
    ToTokenDeps,
} from "@/di/contracts/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/di/eager-container-adapter"`
 * @group Adapters
 */
export class EagerContainerAdapter implements IContainerAdapter {
    #registeredFactories: Map<
        DiToken,
        RegisterFactoryAdapterSettings<unknown, Deps>
    > = new Map();
    readonly #values: Map<DiToken, unknown> = new Map();
    readonly #DiTokenToArgMap: Map<DiToken, Map<DiToken, string>> = new Map();

    resolve<TService>(token: DiToken<TService>): TService | null {
        if (this.#hasValue(token) === false) {
            return null;
        }
        return this.#unsafeConvert(this.#getValue(token));
    }

    registerFactory<TService, TDeps extends Deps>(
        settings: RegisterFactoryAdapterSettings<TService, TDeps>,
    ): void {
        const _settings = settings as RegisterFactoryAdapterSettings;

        this.#registeredFactories.set(_settings.token, _settings);
        this.#registerDiTokenToArgsMap(_settings)
    }

    #registerDiTokenToArgsMap( settings:RegisterFactoryAdapterSettings){
           const args: [string, DiToken][] = Object.entries(settings.deps);
        const reversedArgs = new Map<DiToken, string>();

        for (const [currentKey, diToken] of args) {
            const isDiTokenUsedByPreviousKey = reversedArgs.has(diToken);

            if (isDiTokenUsedByPreviousKey) {
                const previousKey = reversedArgs.get(diToken);
                throw UnexpectedError.create(
                    "Dependency token is used by more than one argument name",
                    {
                        token: diToken,
                        argumentNames: [previousKey, currentKey],
                    },
                );
            }
            reversedArgs.set(diToken, currentKey);
        }

        this.#DiTokenToArgMap.set(settings.token, reversedArgs);
    }

    #addFactoriesForMissingNoneOptionalDependency() {
        const factoryTokens = new Set(this.#registeredFactories.keys());
        const dependencyTokens = new Set<DiToken>();

        for (const token of factoryTokens) {
            const factoryAdapter = this.#getFactoryAdapterSetting(token);
            for (const dependency of this.#getDependencies(factoryAdapter)) {
                dependencyTokens.add(dependency);
            }
        }

        const missingNoneOptionalTokens = [...dependencyTokens].filter(
            (token) => !token.optional && !factoryTokens.has(token),
        );

        missingNoneOptionalTokens.forEach((missingOptionalToken) => {
            this.#registeredFactories.set(missingOptionalToken, {
                deps: {},
                factory: () => {
                    throw UnexpectedError.create(
                        "non-optional dependency token is not registered",
                        missingOptionalToken,
                    );
                },
                token: missingOptionalToken,
            });
        });
    }

    #addFactoriesForMissingOptionalDependency() {
        const factoryTokens = new Set(this.#registeredFactories.keys());
        const dependencyTokens = new Set<DiToken>();

        for (const token of factoryTokens) {
            const factoryAdapter = this.#getFactoryAdapterSetting(token);
            for (const dependency of this.#getDependencies(factoryAdapter)) {
                dependencyTokens.add(dependency);
            }
        }

        const allTokens = new Set([...dependencyTokens, ...factoryTokens]);
        const missingOptionalTokens = [...allTokens].filter(
            (token) => token.optional && !factoryTokens.has(token),
        );

        const DEFAULT_VALUE_FOR_MISSING_OPTIONAL_NODE = null;

        missingOptionalTokens.forEach((missingOptionalToken) => {
            this.#registeredFactories.set(missingOptionalToken, {
                deps: {},
                factory: () => DEFAULT_VALUE_FOR_MISSING_OPTIONAL_NODE,
                token: missingOptionalToken,
            });
        });
    }

    /**
     * Note: Not handled properly:
     * - J: an optional dependency created with `optionalDiToken(...)` at the
     *   dependency site is a different token reference than the registered
     *   token, so it resolves to `null` even when a same-label service is
     *   registered.
     */
    init(): void {
        this.#addFactoriesForMissingOptionalDependency();
        this.#addFactoriesForMissingNoneOptionalDependency();

        const factoryTokens = new Set(this.#registeredFactories.keys());

        while (factoryTokens.size > 0) {
            const sizeBefore = factoryTokens.size;
            for (const token of factoryTokens) {
                const factoryAdapter = this.#getFactoryAdapterSetting(token);

                const isReadyForInit = this.#isReadyForInit(factoryAdapter);

                if (isReadyForInit) {
                    const value = this.#initNode(factoryAdapter);
                    this.#setValue(factoryAdapter.token, value);
                    factoryTokens.delete(token);
                }
            }
            const sizeAfter = factoryTokens.size;
            const noProgress = sizeBefore === sizeAfter && sizeBefore !== 0;

            if (noProgress) {
                throw UnexpectedError.create(
                    "cyclic dependency detected",
                    factoryTokens,
                );
            }
        }
    }

    deInit(): void {
        this.#values.clear();
        this.#registeredFactories.clear();
        this.#DiTokenToArgMap.clear();
    }

    #unsafeConvert<TService>(value: unknown): TService {
        return value as TService;
    }

    #getFactoryAdapterSetting(
        factoryToken: DiToken,
    ): RegisterFactoryAdapterSettings<
        unknown,
        Partial<Record<string, unknown>>
    > {
        if (this.#registeredFactories.has(factoryToken) === false) {
            throw UnexpectedError.create(
                "factory is not registered",
                factoryToken,
            );
        }

        const factoryAdapterSetting =
            this.#registeredFactories.get(factoryToken);
        if (factoryAdapterSetting === undefined) {
            throw UnexpectedError.create(
                "registered factory is missing",
                factoryToken,
            );
        }
        return factoryAdapterSetting;
    }

    #getDependencies(
        factoryAdapter: RegisterFactoryAdapterSettings<
            unknown,
            Partial<Record<string, unknown>>
        >,
    ): Array<DiToken> {
        return Object.values(factoryAdapter.deps);
    }

    #getValue(token: DiToken): unknown {
        if (this.#values.has(token) === false) {
            throw UnexpectedError.create("uninitialized value", token);
        }
        return this.#values.get(token);
    }

    #setValue(factoryToken: DiToken, value: unknown) {
        if (this.#values.has(factoryToken)) {
            throw UnexpectedError.create(
                "value is already initialized",
                factoryToken,
            );
        }

        this.#values.set(factoryToken, value);
    }

    #getArgStr(
        factoryAdapter: RegisterFactoryAdapterSettings<
            unknown,
            Partial<Record<string, unknown>>
        >,
        depsToken: DiToken,
    ): string {
        if (this.#DiTokenToArgMap.has(factoryAdapter.token) === false) {
            throw UnexpectedError.create(
                "argument map is missing for factory",
                factoryAdapter.token,
            );
        }
        const factoryDiToArgsMap = this.#DiTokenToArgMap.get(
            factoryAdapter.token,
        );

        if (factoryDiToArgsMap instanceof Map === false) {
            throw UnexpectedError.create(
                "argument map for factory is invalid",
                factoryAdapter.token,
            );
        }

        if (factoryDiToArgsMap.has(depsToken) === false) {
            throw UnexpectedError.create(
                "argument name is missing for dependency",
                depsToken,
            );
        }

        const argStr = factoryDiToArgsMap.get(depsToken);

        if (typeof argStr !== "string") {
            throw UnexpectedError.create(
                "argument name for dependency is not a string",
                depsToken,
            );
        }

        return argStr;
    }

    #getArgs(
        factoryAdapter: RegisterFactoryAdapterSettings<
            unknown,
            Partial<Record<string, unknown>>
        >,
    ): { [arg: string]: unknown } {
        const values = this.#getDependencies(factoryAdapter).map(
            (depsToken) => {
                const argStr = this.#getArgStr(factoryAdapter, depsToken);
                return [argStr, this.#getValue(depsToken)] as const;
            },
        );

        const args = Object.fromEntries(values);
        return args;
    }

    #hasValue(token: DiToken): boolean {
        return this.#values.has(token);
    }

    #isReadyForInit(
        factoryAdapter: RegisterFactoryAdapterSettings<
            unknown,
            Partial<Record<string, unknown>>
        >,
    ): boolean {
        const dependencyTokens = this.#getDependencies(factoryAdapter);

        if (dependencyTokens.length === 0) {
            return true;
        }

        const allDepsInitialized = dependencyTokens.every((token) =>
            this.#hasValue(token),
        );

        return allDepsInitialized;
    }

    #initNode(
        factoryAdapter: RegisterFactoryAdapterSettings<
            unknown,
            Partial<Record<string, unknown>>
        >,
    ) {
        const args = this.#getArgs(factoryAdapter);
        const result = callInvocable(factoryAdapter.factory, args);
        return result;
    }
}
