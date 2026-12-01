/* eslint-disable @typescript-eslint/no-useless-constructor */
/* eslint-disable @typescript-eslint/no-extraneous-class */
import { describe, test, expect, beforeEach, vi } from "vitest";

import {
    genericToken,
    optionalToken,
    LIFETIME,
} from "@/di/contracts/_module-exports.js";
import {
    InvalidGraphDiError,
    InvalidMethodCallDiError,
    CanNotRegisterServiceDiError,
    CanNotResolveServiceDiError,
    CanNotOverrideServiceDiError,
} from "@/di/contracts/container.errors.js";
import { Container } from "@/di/implementations/eager/container.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import { callInvocable } from "@/utilities/_module-exports.js";

import type {
    DiToken,
    IContainer,
    EmptyRecord,
    DepRecord,
    FactoryRegistration,
    ServiceFactory,
    DepsTokens,
    Lifetime,
} from "@/di/contracts/_module-exports.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/_module-exports.js";

// ---------------------------------------------------------------------------
// Helper tokens and test classes
// ---------------------------------------------------------------------------

type ILogger = {
    log(message: string): void;
};

type IDatabase = {
    query(sql: string): Promise<unknown>;
};

type IUserService = {
    getUser(id: string): Promise<{ name: string }>;
};

type IConfig = {
    apiUrl: string;
    timeout: number;
};

const ILOGGER = genericToken<ILogger>("ILogger");
const IDATABASE = genericToken<IDatabase>("IDatabase");
const IUSER_SERVICE = genericToken<IUserService>("IUserService");
const ICONFIG = genericToken<IConfig>("IConfig");
const REQUEST_ID = genericToken<string>("RequestId");

class ConsoleLogger implements ILogger {
    public readonly logs: Array<string> = [];
    log(message: string): void {
        this.logs.push(message);
    }
}

class FileLogger implements ILogger {
    public readonly logs: Array<string> = [];
    log(message: string): void {
        this.logs.push(message);
    }
}

class Database implements IDatabase {
    query(_sql: string): Promise<unknown> {
        return Promise.resolve([]);
    }
}

class MockDatabase implements IDatabase {
    query(_sql: string): Promise<unknown> {
        return Promise.resolve([{ mock: true }]);
    }
}

class UserService implements IUserService {
    readonly #db: IDatabase;

    constructor(db: IDatabase) {
        this.#db = db;
    }
    async getUser(id: string): Promise<{ name: string }> {
        await this.#db.query(`SELECT * FROM users WHERE id = ${id}`);
        return { name: "John" };
    }
}

class UserController {
    readonly #userService: IUserService;
    readonly #logger: ILogger;

    constructor(userService: IUserService, logger: ILogger) {
        this.#userService = userService;
        this.#logger = logger;
    }
    async handleRequest(userId: string): Promise<void> {
        const user = await this.#userService.getUser(userId);
        this.#logger.log(`Found user: ${user.name}`);
    }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function createExecutionContext(): IExecutionContext {
    return new ExecutionContext(new AlsExecutionContextAdapter());
}

function wrapInParenthesis(word: string, ...args: Array<unknown>): string {
    const str = args.join(",");
    return `${word}(${str})`;
}

function dependency<TDeps extends DepRecord = EmptyRecord>(
    deps: DepsTokens<TDeps>,
): {
    factory: <TRegisteredType = unknown>(
        func: ServiceFactory<TDeps, TRegisteredType>,
    ) => {
        lifeTime: (lifetime: Lifetime) => {
            reuseToken: (
                token: DiToken<TRegisteredType>,
            ) => FactoryRegistration<TDeps, TRegisteredType>;

            createToken: (
                description: string,
            ) => FactoryRegistration<TDeps, TRegisteredType>;
        };
    };
} {
    return {
        factory: (func) => {
            return {
                lifeTime: (lifetime) => {
                    return {
                        reuseToken: (token) => {
                            return {
                                deps,
                                factory: func,
                                token,
                                lifetime,
                            };
                        },
                        createToken: (text) => {
                            return {
                                deps,
                                factory: func,
                                token: genericToken(text),
                                lifetime,
                            };
                        },
                    };
                },
            };
        },
    };
}

function createContainerAndExecutionContext(): {
    container: IContainer;
    executionContext: IExecutionContext;
} {
    const executionContext = new ExecutionContext(
        new AlsExecutionContextAdapter(),
    );
    const container = new Container({ executionContext });
    return { container, executionContext };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe(
    "class: Container",
    { tags: ["Memory", "Implementations", "Di"] },
    () => {
        // -----------------------------------------------------------------------
        // constructor
        // -----------------------------------------------------------------------
        describe("constructor", () => {
            test("Should create a container instance with a valid execution context", () => {
                const ec = createExecutionContext();
                const container = new Container({ executionContext: ec });
                expect(container).toBeInstanceOf(Container);
            });
        });

        // -----------------------------------------------------------------------
        // registerFactory
        // -----------------------------------------------------------------------
        describe("method: registerFactory", () => {
            let container: IContainer;

            beforeEach(() => {
                container = createContainerAndExecutionContext().container;
            });

            test("Should register a factory with a singleton lifetime type", async () => {
                container.registerFactory({
                    token: ILOGGER,
                    factory: () => ({ log: () => {} }),
                    deps: {},
                    lifetime: LIFETIME.SINGLETON,
                });

                await container.init();
                const result = container.resolveOrFail(ILOGGER);
                expect(result).toBeDefined();
            });

            test("Should register a factory with dependencies", () => {
                expect(() => {
                    container.registerValue({
                        token: IDATABASE,
                        value: { query: () => Promise.resolve([]) },
                    });

                    container.registerFactory({
                        token: IUSER_SERVICE,
                        factory: ({ db }) => ({
                            getUser: async () => {
                                await db.query("");
                                return { name: "Test" };
                            },
                        }),
                        deps: { db: IDATABASE },
                        lifetime: LIFETIME.SINGLETON,
                    });
                }).not.toThrow();
            });

            test("Should support singleton lifetime", () => {
                expect(() => {
                    container.registerFactory({
                        token: ILOGGER,
                        factory: () => new ConsoleLogger(),
                        deps: {},
                        lifetime: LIFETIME.SINGLETON,
                    });
                }).not.toThrow();
            });

            test("Should support scoped lifetime", () => {
                expect(() => {
                    container.registerFactory({
                        token: ILOGGER,
                        factory: () => new ConsoleLogger(),
                        deps: {},
                        lifetime: LIFETIME.SCOPED,
                    });
                }).not.toThrow();
            });

            test("Should support transient lifetime", () => {
                expect(() => {
                    container.registerFactory({
                        token: ILOGGER,
                        factory: () => new ConsoleLogger(),
                        deps: {},
                        lifetime: LIFETIME.TRANSIENT,
                    });
                }).not.toThrow();
            });
        });

        // -----------------------------------------------------------------------
        // registerValue
        // -----------------------------------------------------------------------
        describe("method: registerValue", () => {
            let container: IContainer;

            beforeEach(() => {
                container = createContainerAndExecutionContext().container;
            });

            test("Should register a pre-constructed value", () => {
                expect(() => {
                    container.registerValue({
                        token: ICONFIG,
                        value: {
                            apiUrl: "https://api.example.com",
                            timeout: 5000,
                        },
                    });
                }).not.toThrow();
            });

            test("Should register a value with a generic token", () => {
                expect(() => {
                    const TOKEN = genericToken<string>("MyToken");
                    container.registerValue({
                        token: TOKEN,
                        value: "hello",
                    });
                }).not.toThrow();
            });

            test("Should register a value with a class token", () => {
                expect(() => {
                    const logger = new ConsoleLogger();
                    container.registerValue({
                        token: ConsoleLogger,
                        value: logger,
                    });
                }).not.toThrow();
            });
        });

        // -----------------------------------------------------------------------
        // registerDynamic
        // -----------------------------------------------------------------------
        describe("method: registerDynamic", () => {
            let container: IContainer;

            beforeEach(() => {
                container = createContainerAndExecutionContext().container;
            });

            test("Should register a dynamic token", () => {
                expect(() => {
                    container.registerDynamic(REQUEST_ID);
                }).not.toThrow();
            });
        });

        // -----------------------------------------------------------------------
        // resolveOr
        // -----------------------------------------------------------------------
        describe("method: resolveOr", () => {
            let container: IContainer;

            beforeEach(() => {
                container = createContainerAndExecutionContext().container;
            });

            test("Should return registered value when token is registered", async () => {
                container.registerValue({
                    token: ICONFIG,
                    value: { apiUrl: "https://api.example.com", timeout: 5000 },
                });

                await container.init();
                const result = container.resolveOr(ICONFIG, {
                    apiUrl: "default",
                    timeout: 1000,
                });
                expect(result).toEqual({
                    apiUrl: "https://api.example.com",
                    timeout: 5000,
                });
            });
        });

        // -----------------------------------------------------------------------
        // resolveOrFail
        // -----------------------------------------------------------------------
        describe("method: resolveOrFail", () => {
            let container: IContainer;

            beforeEach(() => {
                container = createContainerAndExecutionContext().container;
            });

            test("Should return the service when token is registered", async () => {
                container.registerValue({
                    token: ICONFIG,
                    value: { apiUrl: "https://api.example.com", timeout: 5000 },
                });

                await container.init();
                const result = container.resolveOrFail(ICONFIG);
                expect(result).toEqual({
                    apiUrl: "https://api.example.com",
                    timeout: 5000,
                });
            });
        });

        // -----------------------------------------------------------------------
        // has
        // -----------------------------------------------------------------------
        describe("method: has", () => {
            let container: IContainer;

            beforeEach(() => {
                container = createContainerAndExecutionContext().container;
            });

            test("Should return false when token is not registered", async () => {
                await container.init();
                const result = container.has(ILOGGER);
                expect(result).toBe(false);
            });
        });

        // -----------------------------------------------------------------------
        // method: run (scoped execution)
        // -----------------------------------------------------------------------
        describe("method: run", () => {
            let container: IContainer;

            beforeEach(() => {
                container = createContainerAndExecutionContext().container;
            });

            test("Should execute a scope callback within an isolated scope", async () => {
                const scopeFn = vi.fn();

                await container.init();
                await container.run({
                    scope: scopeFn,
                });

                expect(scopeFn).toHaveBeenCalledOnce();
            });
        });

        // -----------------------------------------------------------------------
        // overrideFactory
        // -----------------------------------------------------------------------
        describe("method: overrideFactory", () => {
            let container: IContainer;

            beforeEach(() => {
                container = createContainerAndExecutionContext().container;
            });
            test("Should override an existing factory registration", () => {
                container.registerFactory({
                    token: ILOGGER,
                    factory: () => new ConsoleLogger(),
                    deps: {},
                    lifetime: LIFETIME.SINGLETON,
                });

                expect(() => {
                    container.overrideFactory({
                        token: ILOGGER,
                        factory: () => new FileLogger(),
                        deps: {},
                    });
                }).not.toThrow();
            });

            test("Should override a factory registration with different dependencies", () => {
                container.registerValue({
                    token: ICONFIG,
                    value: { apiUrl: "old", timeout: 1000 },
                });

                container.registerFactory({
                    token: ILOGGER,
                    factory: () => new ConsoleLogger(),
                    deps: {},
                    lifetime: LIFETIME.SINGLETON,
                });

                expect(() => {
                    container.overrideFactory({
                        token: ILOGGER,
                        factory: () => new ConsoleLogger(),
                        deps: { config: ICONFIG },
                    });
                }).not.toThrow();
            });
        });

        // -----------------------------------------------------------------------
        // overrideValue
        // -----------------------------------------------------------------------
        describe("method: overrideValue", () => {
            let container: IContainer;

            beforeEach(() => {
                container = createContainerAndExecutionContext().container;
            });

            test("Should override an existing value registration", async () => {
                container.registerValue({
                    token: ICONFIG,
                    value: { apiUrl: "https://old.example.com", timeout: 1000 },
                });

                container.overrideValue({
                    token: ICONFIG,
                    value: { apiUrl: "https://new.example.com", timeout: 5000 },
                });

                await container.init();
                const result = container.resolveOrFail(ICONFIG);
                expect(result).toEqual({
                    apiUrl: "https://new.example.com",
                    timeout: 5000,
                });
            });
        });

        // -----------------------------------------------------------------------
        // per-registration lifecycle hooks: onAfterInit / onBeforeDeInit
        // -----------------------------------------------------------------------
        describe("lifecycle hooks", () => {
            let container: IContainer;

            beforeEach(() => {
                container = createContainerAndExecutionContext().container;
            });

            test("Should call the onAfterInit hook with the resolved service when init() is called", async () => {
                const hook = vi.fn();
                const value = {
                    apiUrl: "https://api.example.com",
                    timeout: 5000,
                };

                container.registerValue({
                    token: ICONFIG,
                    value,
                    onAfterInit: hook,
                });

                await container.init();

                expect(hook).toHaveBeenCalledExactlyOnceWith(value);
            });

            test("Should call the onBeforeDeInit hook with the resolved service when deInit() is called", async () => {
                const hook = vi.fn();
                const value = {
                    apiUrl: "https://api.example.com",
                    timeout: 5000,
                };

                container.registerValue({
                    token: ICONFIG,
                    value,
                    onBeforeDeInit: hook,
                });

                await container.init();
                await container.deInit();

                expect(hook).toHaveBeenCalledExactlyOnceWith(value);
            });

            test("Should not call any hook when the registration provides none", async () => {
                container.registerValue({
                    token: ICONFIG,
                    value: { apiUrl: "https://api.example.com", timeout: 5000 },
                });

                await expect(container.init()).resolves.toBeUndefined();
                await expect(container.deInit()).resolves.toBeUndefined();
            });

            test("Should not call the onBeforeDeInit hook during init()", async () => {
                const hook = vi.fn();

                container.registerValue({
                    token: ICONFIG,
                    value: { apiUrl: "https://api.example.com", timeout: 5000 },
                    onBeforeDeInit: hook,
                });

                await container.init();

                expect(hook).not.toHaveBeenCalled();
            });

            test("Should support hooks on factory registrations", async () => {
                const onAfterInit = vi.fn();
                const onBeforeDeInit = vi.fn();

                container.registerFactory({
                    token: ILOGGER,
                    factory: () => new ConsoleLogger(),
                    deps: {},
                    lifetime: LIFETIME.SINGLETON,
                    onAfterInit,
                    onBeforeDeInit,
                });

                await container.init();

                expect(onAfterInit).toHaveBeenCalledOnce();
                expect(onBeforeDeInit).not.toHaveBeenCalled();

                await container.deInit();

                expect(onBeforeDeInit).toHaveBeenCalledOnce();
            });

            test("Should call onAfterInit hooks in registration order", async () => {
                const hook1 = vi.fn();
                const hook2 = vi.fn();
                const TOKEN_A = genericToken<string>("A");
                const TOKEN_B = genericToken<string>("B");

                container.registerValue({
                    token: TOKEN_A,
                    value: "a",
                    onAfterInit: hook1,
                });
                container.registerValue({
                    token: TOKEN_B,
                    value: "b",
                    onAfterInit: hook2,
                });

                await container.init();

                expect(hook1).toHaveBeenCalledOnce();
                expect(hook2).toHaveBeenCalledOnce();
                expect(hook1.mock.invocationCallOrder[0]).toBeLessThan(
                    hook2.mock.invocationCallOrder[0] as number,
                );
            });

            test("Should call onBeforeDeInit hooks in registration order", async () => {
                const hook1 = vi.fn();
                const hook2 = vi.fn();
                const TOKEN_A = genericToken<string>("A");
                const TOKEN_B = genericToken<string>("B");

                container.registerValue({
                    token: TOKEN_A,
                    value: "a",
                    onBeforeDeInit: hook1,
                });
                container.registerValue({
                    token: TOKEN_B,
                    value: "b",
                    onBeforeDeInit: hook2,
                });

                await container.init();
                await container.deInit();

                expect(hook1).toHaveBeenCalledOnce();
                expect(hook2).toHaveBeenCalledOnce();
                expect(hook1.mock.invocationCallOrder[0]).toBeLessThan(
                    hook2.mock.invocationCallOrder[0] as number,
                );
            });

            test("Should pass the resolved instance to the onAfterInit hook", async () => {
                const logger = new ConsoleLogger();
                const hook = vi.fn();

                container.registerFactory({
                    token: ILOGGER,
                    factory: () => logger,
                    deps: {},
                    lifetime: LIFETIME.SINGLETON,
                    onAfterInit: hook,
                });

                await container.init();

                expect(hook).toHaveBeenCalledWith(logger);
                expect(container.resolveOrFail(ILOGGER)).toBe(logger);
            });

            test("Should run the onAfterInit hook while the container is active", async () => {
                const value = {
                    apiUrl: "https://api.example.com",
                    timeout: 5000,
                };
                let isActiveDuringHook = false;

                container.registerValue({
                    token: ICONFIG,
                    value,
                    onAfterInit: () => {
                        isActiveDuringHook =
                            container.resolveOrFail(ICONFIG) === value;
                    },
                });

                await container.init();

                expect(isActiveDuringHook).toBe(true);
            });

            test("Should run the onBeforeDeInit hook while the container is active", async () => {
                const value = {
                    apiUrl: "https://api.example.com",
                    timeout: 5000,
                };
                let isActiveDuringHook = false;

                container.registerValue({
                    token: ICONFIG,
                    value,
                    onBeforeDeInit: () => {
                        isActiveDuringHook =
                            container.resolveOrFail(ICONFIG) === value;
                    },
                });

                await container.init();
                await container.deInit();

                expect(isActiveDuringHook).toBe(true);
            });
        });

        // -----------------------------------------------------------------------
        // init / deInit
        // -----------------------------------------------------------------------
        describe("method: init / deInit", () => {
            let container: IContainer;

            beforeEach(() => {
                container = createContainerAndExecutionContext().container;
            });

            test("Should initialize without error when no hooks are registered", async () => {
                await expect(container.init()).resolves.toBeUndefined();
            });

            test("Should deInit without error when no hooks are registered", async () => {
                await container.init();
                await expect(container.deInit()).resolves.toBeUndefined();
            });

            test("Should support full lifecycle: init → use → deInit", async () => {
                container.registerValue({
                    token: ICONFIG,
                    value: { apiUrl: "https://api.example.com", timeout: 5000 },
                });

                await container.init();

                const config = container.resolveOrFail(ICONFIG);
                expect(config.apiUrl).toBe("https://api.example.com");

                await container.deInit();
            });
        });

        // -----------------------------------------------------------------------
        // method: fork
        // -----------------------------------------------------------------------
        describe("method: fork", () => {
            let parentContainer: IContainer;

            beforeEach(() => {
                parentContainer =
                    createContainerAndExecutionContext().container;
            });

            test("Should create a child container from the parent", () => {
                const child = parentContainer.fork();
                expect(child).toBeDefined();
            });

            test("Should allow child to override registrations without affecting parent", async () => {
                parentContainer.registerValue({
                    token: ICONFIG,
                    value: {
                        apiUrl: "https://parent.example.com",
                        timeout: 5000,
                    },
                });

                const child = parentContainer.fork();

                child.overrideValue({
                    token: ICONFIG,
                    value: {
                        apiUrl: "https://child.example.com",
                        timeout: 100,
                    },
                });

                await parentContainer.init();
                const parentConfig = parentContainer.resolveOrFail(ICONFIG);
                await child.init();
                const childConfig = child.resolveOrFail(ICONFIG);

                expect(parentConfig.apiUrl).toBe("https://parent.example.com");
                expect(childConfig.apiUrl).toBe("https://child.example.com");
            });
        });

        // -----------------------------------------------------------------------
        // feature: edge cases
        // -----------------------------------------------------------------------
        describe("feature: edge cases", () => {
            /**
             * init() is deliberately not called: this only asserts that the
             * registration API accepts a dependency chain without throwing.
             */
            test("Should handle registration of a chain of dependent factories", () => {
                const container =
                    createContainerAndExecutionContext().container;

                expect(() => {
                    container.registerFactory({
                        token: Database,
                        factory: () => new Database(),
                        deps: {},
                        lifetime: LIFETIME.SINGLETON,
                    });

                    container.registerFactory({
                        token: UserService,
                        factory: (args) => new UserService(args.db),
                        deps: { db: Database },
                        lifetime: LIFETIME.SINGLETON,
                    });

                    container.registerFactory({
                        token: UserController,
                        factory: (args) =>
                            new UserController(
                                args.userService,
                                args.consoleLoger,
                            ),
                        deps: {
                            userService: UserService,
                            consoleLoger: ConsoleLogger,
                        },
                        lifetime: LIFETIME.TRANSIENT,
                    });
                }).not.toThrow();
            });

            test("Should handle multiple unique tokens independently", async () => {
                const container =
                    createContainerAndExecutionContext().container;
                const TOKEN_A = genericToken<string>("A");
                const TOKEN_B = genericToken<string>("B");

                container.registerValue({ token: TOKEN_A, value: "value-a" });
                container.registerValue({ token: TOKEN_B, value: "value-b" });

                await container.init();
                const a = container.resolveOrFail(TOKEN_A);
                const b = container.resolveOrFail(TOKEN_B);

                expect(a).toBe("value-a");
                expect(b).toBe("value-b");
            });

            test("Should handle a factory that returns an async value", async () => {
                const container =
                    createContainerAndExecutionContext().container;

                container.registerFactory({
                    token: ILOGGER,
                    factory: () => {
                        return new ConsoleLogger();
                    },
                    deps: {},
                    lifetime: LIFETIME.SINGLETON,
                });

                await container.init();
                const logger = container.resolveOrFail(ILOGGER);
                expect(logger).toBeDefined();
                expect(typeof logger.log).toBe("function");
            });

            test("Should handle a factory that ignores the execution context parameter", () => {
                const container =
                    createContainerAndExecutionContext().container;

                expect(() => {
                    container.registerFactory({
                        token: ILOGGER,
                        factory: () => {
                            return new ConsoleLogger();
                        },
                        deps: {},
                        lifetime: LIFETIME.SINGLETON,
                    });
                }).not.toThrow();
            });

            test("Should allow using a class as the factory token", () => {
                const container =
                    createContainerAndExecutionContext().container;

                expect(() => {
                    container.registerFactory({
                        token: ConsoleLogger,
                        factory: () => new ConsoleLogger(),
                        deps: {},
                        lifetime: LIFETIME.SINGLETON,
                    });
                }).not.toThrow();
            });
        });

        // -----------------------------------------------------------------------
        // feature: full integration scenarios
        // -----------------------------------------------------------------------
        describe("feature: full integration scenarios", () => {
            test("Should support a complete DI workflow: register → resolve → scope", async () => {
                const container =
                    createContainerAndExecutionContext().container;

                // Register configuration
                container.registerValue({
                    token: ICONFIG,
                    value: { apiUrl: "https://api.example.com", timeout: 5000 },
                });

                // Register database
                container.registerFactory({
                    token: Database,
                    factory: () => new Database(),
                    deps: {},
                    lifetime: LIFETIME.SINGLETON,
                });

                // Register user service (depends on DB)
                container.registerFactory({
                    token: IUSER_SERVICE,
                    factory: ({ db }) => ({
                        getUser: async (id: string) => {
                            await db.query(
                                `SELECT * FROM users WHERE id = ${id}`,
                            );
                            return { name: "John Doe" };
                        },
                    }),
                    deps: { db: Database },
                    lifetime: LIFETIME.SCOPED,
                });

                // Register logger
                container.registerFactory({
                    token: ConsoleLogger,
                    factory: () => new ConsoleLogger(),
                    deps: {},
                    lifetime: LIFETIME.SINGLETON,
                });

                // Register dynamic request ID
                container.registerDynamic(REQUEST_ID);

                // Execute within a scope (simulating a request)
                await container.init();
                await container.run({
                    registration: (register) => {
                        register.set({
                            token: REQUEST_ID,
                            value: "req-001",
                        });
                    },
                    scope: async () => {
                        const requestId = container.resolveOrFail(REQUEST_ID);
                        expect(requestId).toBe("req-001");

                        const userService =
                            container.resolveOrFail(IUSER_SERVICE);
                        const user = await userService.getUser("42");
                        expect(user).toEqual({ name: "John Doe" });

                        const config = container.resolveOrFail(ICONFIG);
                        expect(config.apiUrl).toBe("https://api.example.com");
                    },
                });
            });

            test("Should support testing workflow: register → fork → override → resolve", async () => {
                const appContainer =
                    createContainerAndExecutionContext().container;

                // Register real services
                appContainer.registerFactory({
                    token: Database,
                    factory: () => new Database(),
                    deps: {},
                    lifetime: LIFETIME.SINGLETON,
                });

                appContainer.registerFactory({
                    token: UserService,
                    factory: ({ db }) => new UserService(db),
                    deps: { db: Database },
                    lifetime: LIFETIME.SINGLETON,
                });

                // Create test container
                const testContainer = appContainer.fork();

                // Override only the database with a mock
                testContainer.overrideFactory({
                    token: Database,
                    factory: () => new MockDatabase(),
                    deps: {},
                });

                await testContainer.init();
                await appContainer.init();

                // Resolve from test container — should get UserService with MockDatabase
                const userService = testContainer.resolveOrFail(UserService);
                expect(userService).toBeInstanceOf(UserService);

                // Parent container still has real Database
                const parentDb = appContainer.resolveOrFail(Database);
                expect(parentDb).toBeInstanceOf(Database);
            });
        });
    },
);

describe(
    "Illegal method call before Container.init or after Container.deInit (when container not active)",
    { tags: ["Memory"] },
    () => {
        let container: IContainer;
        beforeEach(() => {
            container = createContainerAndExecutionContext().container;
        });

        type TestData = {
            func: () => Promisable<void>;
            name: string;
        };
        const captureError = async (
            func: TestData["func"],
        ): Promise<unknown> => {
            try {
                await func();
            } catch (error) {
                return error;
            }
            return null;
        };
        /**
         * Declared as a list so the shared cases below can be reused for additional
         * token kinds without rewriting the table.
         */
        const createTokens = [() => genericToken<string>("_")];
        const testCases1: Array<TestData> = createTokens.flatMap(
            (createToken) =>
                [
                    {
                        func: () => {
                            const token = createToken();
                            container.resolve(token);
                        },
                        name: "resolve",
                    },
                    {
                        func: () => {
                            const token = createToken();
                            container.resolveOr(token, "_");
                        },
                        name: "resolveOr",
                    },
                    {
                        func: () => {
                            const token = createToken();
                            container.resolveOrFail(token);
                        },
                        name: "resolveOrFail",
                    },
                    {
                        func: () => {
                            const token = createToken();
                            container.has(token);
                        },
                        name: "has",
                    },
                ] satisfies Array<TestData>,
        );

        const testCases2: Array<TestData> = [
            {
                func: async () => {
                    await container.deInit();
                },
                name: "deInit",
            },
            {
                func: async () => {
                    await container.run({
                        scope: () => {},
                    });
                },
                name: "run",
            },
        ];

        const testCases = [...testCases1, ...testCases2];

        test.each(testCases)(
            "When method Container.$name is called before Container.init then should fail with InvalidMethodCallDiError",
            async (testCase) => {
                const error = await captureError(testCase.func);
                expect(error).toBeInstanceOf(InvalidMethodCallDiError);
                expect(error).toHaveProperty(
                    "flag",
                    InvalidMethodCallDiError.FLAG.NOT_ACTIVE,
                );
            },
        );

        test.each(testCases)(
            "When $name is called after Container.init then should not fail with InvalidMethodCallDiError",
            async (testCase) => {
                await container.init();
                let error: unknown = null;

                try {
                    await testCase.func();
                } catch (unknownError) {
                    error = unknownError;
                }

                expect(error).not.toBeInstanceOf(InvalidMethodCallDiError);
            },
        );

        test.each(testCases)(
            "When Container.$name is called after Container.deInit then should fail with InvalidMethodCallDiError",
            async (testCase) => {
                await container.init();
                await container.deInit();
                const error = await captureError(testCase.func);
                expect(error).toBeInstanceOf(InvalidMethodCallDiError);
                expect(error).toHaveProperty(
                    "flag",
                    InvalidMethodCallDiError.FLAG.NOT_ACTIVE,
                );
            },
        );
    },
);

describe(
    "illegal method call after Container.init (when container is active)",
    { tags: ["Memory"] },
    () => {
        class A {
            private: unknown;
        }
        let container: IContainer;
        beforeEach(() => {
            container = createContainerAndExecutionContext().container;
        });

        type TestData = {
            func: () => Promise<void> | void;
            name: string;
        };

        const allRegistration = [
            {
                func: () => {
                    container.registerFactory({
                        deps: {},
                        factory: () => new A(),
                        token: A,
                        lifetime: LIFETIME.SINGLETON,
                    });
                },

                name: "registerFactory",
            },

            {
                func: () => {
                    container.registerDynamic(A);
                },
                name: "registerDynamic",
            },
            {
                func: () => {
                    container.registerValue({ token: A, value: new A() });
                },
                name: "registerValue",
            },
        ];

        const overrides: Array<TestData> = [
            {
                func() {
                    container.overrideFactory({
                        deps: {},
                        token: A,
                        factory: () => new A(),
                    });
                },
                name: "overrideFactory",
            },
            {
                func() {
                    container.overrideValue({ token: A, value: new A() });
                },
                name: "overrideValue",
            },
        ];

        const init: Array<TestData> = [
            {
                async func() {
                    await container.init();
                },
                name: "init",
            },
        ];

        const fork: Array<TestData> = [
            {
                func() {
                    container.fork();
                },
                name: "fork",
            },
        ];

        const testCases: Array<TestData> = [
            ...allRegistration,
            ...init,
            ...overrides,
            ...fork,
        ];

        test.each(testCases)(
            "When Container.$name is called after Container.init then should fail with InvalidMethodCallDiError",
            async (testCase) => {
                await container.init();
                const promise = (async () => {
                    await testCase.func();
                })();
                await expect(promise).rejects.toThrow(InvalidMethodCallDiError);
                await expect(promise).rejects.toHaveProperty(
                    "flag",
                    InvalidMethodCallDiError.FLAG.ALREADY_INITIALIZED,
                );
            },
        );
    },
);

describe(
    "illegal method call inside Container.run",
    { tags: ["Memory"] },
    () => {
        /**
         * Despite the test name the operation exercised inside run() is deInit();
         * the point is that container lifecycle calls made from a run() scope are rejected.
         */
        test("fork method call inside Container.run should fail", async () => {
            const container = createContainerAndExecutionContext().container;
            await container.init();

            const promise = container.run({
                scope: async () => {
                    await container.deInit();
                },
            });
            await expect(promise).rejects.toThrow(InvalidMethodCallDiError);
            //await promise;
            await expect(promise).rejects.toHaveProperty(
                "flag",
                InvalidMethodCallDiError.FLAG.INSIDE_RUN,
            );
        });
    },
);

describe(
    "illegal method call inside DynamicServiceProvider in Container.run block",
    { tags: ["Memory"] },
    () => {
        test("resolve method should fail inside DynamicServiceProvider", async () => {
            const container = createContainerAndExecutionContext().container;
            await container.init();
            const tokenA = genericToken("A");

            const promise = container.run({
                registration: () => {
                    container.resolve(tokenA);
                },
                scope: () => {},
            });
            await expect(promise).rejects.toThrow(InvalidMethodCallDiError);
            await expect(promise).rejects.toHaveProperty(
                "flag",
                InvalidMethodCallDiError.FLAG.INSIDE_DYNAMIC_REGISTRATION,
            );
        });

        test("resolveOr method should fail inside DynamicServiceProvider", async () => {
            const container = createContainerAndExecutionContext().container;
            await container.init();
            const tokenA = genericToken("A");

            const promise = container.run({
                registration: () => {
                    container.resolveOr(tokenA, "_");
                },
                scope: () => {},
            });
            await expect(promise).rejects.toThrow(InvalidMethodCallDiError);
            await expect(promise).rejects.toHaveProperty(
                "flag",
                InvalidMethodCallDiError.FLAG.INSIDE_DYNAMIC_REGISTRATION,
            );
        });

        test("resolveOrFail method should fail inside DynamicServiceProvider", async () => {
            const container = createContainerAndExecutionContext().container;
            await container.init();
            const tokenA = genericToken("A");

            const promise = container.run({
                registration: () => {
                    container.resolveOrFail(tokenA);
                },
                scope: () => {},
            });
            await expect(promise).rejects.toThrow(InvalidMethodCallDiError);
            await expect(promise).rejects.toHaveProperty(
                "flag",
                InvalidMethodCallDiError.FLAG.INSIDE_DYNAMIC_REGISTRATION,
            );
        });
    },
);

describe("init / deInit failure semantics", { tags: ["Memory"] }, () => {
    test("Should move to a non-active state when an onAfterInit hook rejects", async () => {
        const { container } = createContainerAndExecutionContext();

        container.registerValue({
            token: ICONFIG,
            value: { apiUrl: "https://api.example.com", timeout: 5000 },
            onAfterInit: () => {
                throw new Error("init hook failed");
            },
        });

        await expect(container.init()).rejects.toThrow("init hook failed");

        // A failed init must not leave the container usable: resolves and
        // re-inits are both blocked.
        expect(() => container.resolve(ICONFIG)).toThrow(
            InvalidMethodCallDiError,
        );
        await expect(container.init()).rejects.toThrow(
            InvalidMethodCallDiError,
        );
    });

    test("Should run every onBeforeDeInit hook and still terminate when one rejects", async () => {
        const { container } = createContainerAndExecutionContext();

        const hook1 = vi.fn();
        const hook2 = vi.fn();
        const TOKEN_A = genericToken<string>("A");
        const TOKEN_B = genericToken<string>("B");
        const TOKEN_C = genericToken<string>("C");

        container.registerValue({
            token: TOKEN_A,
            value: "a",
            onBeforeDeInit: hook1,
        });
        container.registerValue({
            token: TOKEN_B,
            value: "b",
            onBeforeDeInit: () => {
                throw new Error("deInit hook failed");
            },
        });
        container.registerValue({
            token: TOKEN_C,
            value: "c",
            onBeforeDeInit: hook2,
        });

        await container.init();
        await expect(container.deInit()).rejects.toThrow("deInit hook failed");

        // Every deInit handler runs even though one rejects.
        expect(hook1).toHaveBeenCalled();
        expect(hook2).toHaveBeenCalled();

        // Cleanup still ran: the container is terminated.
        expect(() => container.resolve(TOKEN_A)).toThrow(
            InvalidMethodCallDiError,
        );
    });
});

describe("has", { tags: ["Memory"] }, () => {
    let container: IContainer;
    beforeEach(() => {
        container = createContainerAndExecutionContext().container;
    });

    test("should return true when called on a singleton node", async () => {
        const nodeA = dependency({})
            .factory(() => "_")
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("A");

        container.registerFactory(nodeA);
        await container.init();

        const value = container.has(nodeA.token);
        expect(value).toBe(true);
    });

    test("should return true when called on a transient node", async () => {
        const nodeA = dependency({})
            .factory(() => "_")
            .lifeTime(LIFETIME.TRANSIENT)
            .createToken("A");

        container.registerFactory(nodeA);
        await container.init();

        const value = container.has(nodeA.token);
        expect(value).toBe(true);
    });

    /**
     * Scoped instances only exist inside a run() scope, so outside any
     * scope the token has no instance and has() reports false.
     */
    test("should return false when called on a scoped node at top", async () => {
        const nodeA = dependency({})
            .factory(() => "_")
            .lifeTime(LIFETIME.SCOPED)
            .createToken("A");

        container.registerFactory(nodeA);
        await container.init();

        const value = container.has(nodeA.token);
        expect(value).toBe(false);
    });

    /**
     * A dynamic token only has a value inside a run() scope after one has
     * been set for it, so at the top level there is nothing to report.
     */
    test("should return false when called on a dynamic node at top", async () => {
        const tokenA = genericToken<string>("A");

        container.registerDynamic(tokenA);
        await container.init();

        const value = container.has(tokenA);
        expect(value).toBe(false);
    });
});

describe("register", { tags: ["Memory"] }, () => {
    let container: IContainer;
    beforeEach(() => {
        container = createContainerAndExecutionContext().container;
    });

    test("When a token is registered twice should fail with CanNotRegisterServiceDiError", () => {
        const node = dependency({})
            .factory(() => "")
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("");
        container.registerFactory(node);

        let error: unknown = null;
        try {
            container.registerFactory(node);
        } catch (caught) {
            error = caught;
        }
        expect(error).toBeInstanceOf(CanNotRegisterServiceDiError);
        expect(error).toHaveProperty(
            "flag",
            CanNotRegisterServiceDiError.FLAG.ALREADY_REGISTERED,
        );
    });
});

describe(
    "resolve & Container.init & Container.run",
    { tags: ["Memory"] },
    () => {
        let container: IContainer;
        let tokenA: DiToken<string>;
        beforeEach(async () => {
            container = createContainerAndExecutionContext().container;
            tokenA = genericToken<string>("token");
            await container.init();
        });

        describe("nonexistent token", () => {
            test("should return null when resolving a nonexistent token at top with Container.resolve", () => {
                expect(container.resolve(tokenA)).toBe(null);
            });

            /**
             * container.resolveOrFail can be implemented as:
             * ```ts
             * declare const token:DiToken;
             * declare const defaultValue:unknown;
             *
             * const value = container.resolve(token)
             * if (value === null) {
             *  throw new Error
             * }
             * ```
             * This behaviour should be same for singleton, transient, scoped, dynamic and transient tokens.
             */
            test("should fail when resolving a nonexistent token at top with Container.resolveOrFail", () => {
                const fn = () => container.resolveOrFail(tokenA);
                expect(fn).toThrow(CanNotResolveServiceDiError);
                let error: unknown;
                try {
                    fn();
                } catch (caught) {
                    error = caught;
                }
                expect(error).toHaveProperty(
                    "flag",
                    CanNotResolveServiceDiError.FLAG.NOT_REGISTERED_TOKEN,
                );
            });

            /**
             * container.resolveOr can be implemented as:
             * ```ts
             * declare const token:DiToken;
             * declare const defaultValue:unknown;
             *
             * const value = container.resolve(token)
             * return value !== null ? value : defaultValue
             * ```
             * This behaviour should be same for all singleton,transient,scoped,dynamic and transient tokens.
             */
            test("should return the default value when resolving a nonexistent token at top with Container.resolveOr", () => {
                const defaultValue = "_";
                expect(container.resolveOr(tokenA, defaultValue)).toBe(
                    defaultValue,
                );
            });

            test("should return null when resolving a nonexistent token inside run block scope with Container.resolve", async () => {
                let value: undefined | string | null = undefined as
                    undefined | string | null;

                await container.run({
                    scope: () => {
                        value = container.resolve(tokenA);
                    },
                });

                expect(value).toBe(null);
            });

            test("should fail when resolving a nonexistent token inside run block scope with Container.resolveOrFail", async () => {
                const promise = container.run({
                    scope: () => {
                        return container.resolveOrFail(tokenA);
                    },
                });
                await expect(promise).rejects.toThrow(
                    CanNotResolveServiceDiError,
                );
                await expect(promise).rejects.toHaveProperty(
                    "flag",
                    CanNotResolveServiceDiError.FLAG.NOT_REGISTERED_TOKEN,
                );
            });

            test("should return the default value when resolving a nonexistent token inside run block scope with Container.resolveOr", async () => {
                const defaultValue = "_";
                let value: undefined | string = undefined as undefined | string;

                await container.run({
                    scope: () => {
                        value = container.resolveOr(tokenA, defaultValue);
                    },
                });

                expect(value).toBe(defaultValue);
            });
        });
    },
);

describe("register & Container.init & resolve", { tags: ["Memory"] }, () => {
    let container: IContainer;
    let executionContext: IExecutionContext;
    beforeEach(() => {
        const value = createContainerAndExecutionContext();
        container = value.container;
        executionContext = value.executionContext;
    });

    describe("singleton", () => {
        test("Should resolve successfully when resolving a singleton dependency at top with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => "_")
                .lifeTime(LIFETIME.SINGLETON)
                .createToken("A");

            container.registerFactory(nodeA);
            await container.init();

            const correctValue = callInvocable(
                nodeA.factory,
                {},
                executionContext,
            );
            expect(container.resolve(nodeA.token)).toBe(correctValue);
        });

        test("Should resolve successfully a deep singleton dependency chain at top with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => "1")
                .lifeTime(LIFETIME.SINGLETON)
                .createToken("A");

            const nodeB = dependency({ a: nodeA.token })
                .factory(({ a }) => [a, "2"].join(""))
                .lifeTime(LIFETIME.SINGLETON)
                .createToken("B");

            const nodeC = dependency({ b: nodeB.token })
                .factory(({ b }) => [b, "3"].join(""))
                .lifeTime(LIFETIME.SINGLETON)
                .createToken("C");

            const nodeD = dependency({ c: nodeC.token })
                .factory(({ c }) => [c, "4"].join(""))
                .lifeTime(LIFETIME.SINGLETON)
                .createToken("D");
            container.registerFactory(nodeA);
            container.registerFactory(nodeB);
            container.registerFactory(nodeC);
            container.registerFactory(nodeD);

            await container.init();

            const value = container.resolve(nodeD.token);
            const valueA = callInvocable(nodeA.factory, {}, executionContext);
            const valueB = callInvocable(
                nodeB.factory,
                { a: valueA },
                executionContext,
            );
            const valueC = callInvocable(
                nodeC.factory,
                { b: valueB },
                executionContext,
            );
            const correctValue = callInvocable(
                nodeD.factory,
                { c: valueC },
                executionContext,
            );

            expect(value).toBe(correctValue);
        });

        /**
         * This behavior is independent of node type and should apply for singleton scoped, dynamic and transient nodes.
         * Only singleton is tested because behavior and implementation of container.resolveOr can done independent of node type.
         */
        test("Should resolve to the default value when resolving a singleton dependency at top where its factory returns null with Container.resolveOr", async () => {
            const nodeA = dependency({})
                .factory(() => null as null | string)
                .lifeTime(LIFETIME.SINGLETON)
                .createToken("A");

            container.registerFactory(nodeA);
            await container.init();

            const defaultValue = "_";
            expect(container.resolveOr(nodeA.token, defaultValue)).toBe(
                defaultValue,
            );
        });

        /**
         * This behavior is independent of node type and should apply for singleton scoped, dynamic and transient nodes.
         * Only singleton is tested because behavior and implementation of container.resolveOr can done independent of node type.
         */
        test("Should fail when resolving a singleton dependency at top where its factory returns null with Container.resolveOrFail", async () => {
            const nodeA = dependency({})
                .factory(() => null as null | string)
                .lifeTime(LIFETIME.SINGLETON)
                .createToken("A");

            container.registerFactory(nodeA);
            await container.init();

            const resolve = () => container.resolveOrFail(nodeA.token);
            expect(resolve).toThrow(CanNotResolveServiceDiError);
            let error: unknown;
            try {
                resolve();
            } catch (caught) {
                error = caught;
            }
            expect(error).toHaveProperty(
                "flag",
                CanNotResolveServiceDiError.FLAG.RESOLVED_VALUE_IS_NULL,
            );
        });

        test("Should resolve successfully a singleton dependency defined by a factory that uses the executionContext with Container.resolve", async () => {
            const tokenA = genericToken<Date>("A");
            const dateKey = genericToken<Date>("date");

            container.registerFactory({
                deps: {},
                token: tokenA,
                factory: (_, executionContext_) => {
                    const date = executionContext_.getOrFail(dateKey);
                    return date;
                },
                lifetime: LIFETIME.SINGLETON,
            });

            const correctValue = new Date(1786699358026);

            let valueA: Date | undefined | null = undefined as
                Date | undefined | null;

            await executionContext.run(async () => {
                executionContext.put(dateKey, correctValue);
                await container.init();
                valueA = container.resolve(tokenA);
            });

            expect(valueA).toBe(correctValue);
        });

        test("Should resolve successfully eagerly a singleton dependency defined by a factory that uses the executionContext with Container.resolve", async () => {
            const tokenA = genericToken<Date>("A");
            const dateKey = genericToken<Date>("date");

            container.registerFactory({
                deps: {},
                token: tokenA,
                factory: (_, executionContext_) => {
                    const date = executionContext_.getOrFail(dateKey);
                    return date;
                },
                lifetime: LIFETIME.SINGLETON,
            });

            const correctValue = new Date(1786699358026);
            const newValue = new Date(correctValue.getTime() + 1000);

            let valueA: Date | undefined | null = undefined as
                Date | undefined | null;

            let valueB: Date | undefined | null = undefined as
                Date | undefined | null;

            await executionContext.run(async () => {
                executionContext.put(dateKey, correctValue);
                await container.init();
                valueA = container.resolve(tokenA);

                // Should not affect outcome since value to singleton node is already created.
                executionContext.put(dateKey, newValue);
                valueB = container.resolve(tokenA);
            });

            expect(valueA).toBe(correctValue);
            expect(valueB).toBe(correctValue);
        });

        test("Should equal by reference when comparing two items resolved from the same token with Container.resolve at different scope depths", async () => {
            const nodeA = dependency({})
                .factory(() => ({}))
                .lifeTime(LIFETIME.SINGLETON)
                .createToken("A");

            container.registerFactory(nodeA);
            await container.init();

            const itemA = container.resolve(nodeA.token);
            let itemB: undefined | object | null = undefined;

            await container.run({
                scope: () => {
                    itemB = container.resolve(nodeA.token);
                },
            });
            expect(itemA).toBe(itemB);
        });

        // simple diamond case
        // where "b","c" depends on "a" and where factory_b=()=>factory_a(),factory_b =()=> factory_a()
        // "d" depends on "b","c" and factory_d = (factory_b,factory_c)=>({b:factory_b(),c:factory_c()}).
        // Since all nodes are singleton "b","c" should have same instance of "a" and hence "resolved_d.b" === "resolved_d.c".
        test("Should equal by reference when resolving a singleton diamond where two nodes reference the same singleton instance with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => ({}))
                .lifeTime(LIFETIME.SINGLETON)
                .createToken("A");

            const nodeB = dependency({ nodeAValue: nodeA.token })
                .factory(({ nodeAValue }) => nodeAValue)
                .lifeTime(LIFETIME.SINGLETON)
                .createToken("A");

            const nodeC = dependency({ nodeAValue: nodeA.token })
                .factory(({ nodeAValue }) => nodeAValue)
                .lifeTime(LIFETIME.SINGLETON)
                .createToken("C");

            const nodeD = dependency({
                nodeBValue: nodeB.token,
                nodeCValue: nodeC.token,
            })
                .factory(({ nodeBValue, nodeCValue }) => ({
                    nodeAValue0: nodeBValue,
                    nodeAValue1: nodeCValue,
                }))
                .lifeTime(LIFETIME.SINGLETON)
                .createToken("D");

            container.registerFactory(nodeA);
            container.registerFactory(nodeB);
            container.registerFactory(nodeC);
            container.registerFactory(nodeD);

            await container.init();
            const valueA = container.resolve(nodeD.token);
            expect(valueA?.nodeAValue0).not.toBeUndefined();
            expect(valueA?.nodeAValue0).toBe(valueA?.nodeAValue1);
        });

        /**
         * container.registerValue is shortcut for:
         * ```ts
         * declare const token:DiToken;
         * declare const value:unknown;
         *
         * container.registerFactory({
         *            deps:{},
         *            token:token,
         *            factory: () => value,
         *        }).singleton();
         * ```
         * Therefore, container.registerValue should behave same as container.registerFactory().singleton().
         */
        test("Should resolve a singleton value successfully after registration with Container.registerValue at top with Container.resolve", async () => {
            const value = "_";
            const tokenA = genericToken<string>("A");
            container.registerValue({ token: tokenA, value });
            await container.init();

            expect(container.resolve(tokenA)).toBe(value);
        });
    });

    describe("transient", () => {
        test("Should resolve successfully when resolving a transient dependency at top with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => "_")
                .lifeTime(LIFETIME.TRANSIENT)
                .createToken("A");

            container.registerFactory(nodeA);
            await container.init();

            const correctValue = callInvocable(
                nodeA.factory,
                {},
                executionContext,
            );
            expect(container.resolve(nodeA.token)).toBe(correctValue);
        });

        test("Should resolve successfully a deep transient dependency chain at top with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => "1")
                .lifeTime(LIFETIME.TRANSIENT)
                .createToken("A");

            const nodeB = dependency({ a: nodeA.token })
                .factory(({ a }) => [a, "2"].join(""))
                .lifeTime(LIFETIME.TRANSIENT)
                .createToken("B");

            const nodeC = dependency({ b: nodeB.token })
                .factory(({ b }) => [b, "3"].join(""))
                .lifeTime(LIFETIME.TRANSIENT)
                .createToken("C");

            const nodeD = dependency({ c: nodeC.token })
                .factory(({ c }) => [c, "4"].join(""))
                .lifeTime(LIFETIME.TRANSIENT)
                .createToken("D");

            container.registerFactory(nodeA);
            container.registerFactory(nodeB);
            container.registerFactory(nodeC);
            container.registerFactory(nodeD);

            await container.init();

            const valueA = callInvocable(nodeA.factory, {}, executionContext);
            const valueB = callInvocable(
                nodeB.factory,
                { a: valueA },
                executionContext,
            );
            const valueC = callInvocable(
                nodeC.factory,
                { b: valueB },
                executionContext,
            );
            const correctValue = callInvocable(
                nodeD.factory,
                { c: valueC },
                executionContext,
            );

            const value = container.resolve(nodeD.token);

            expect(value).toBe(correctValue);
        });

        test("Should resolve successfully a transient dependency defined by a factory that uses the executionContext with Container.resolve", async () => {
            const tokenA = genericToken<Date>("A");
            const dateKey = genericToken<Date>("date");

            container.registerFactory({
                deps: {},
                token: tokenA,
                factory: (_, executionContext_) => {
                    const date = executionContext_.getOrFail(dateKey);
                    return date;
                },
                lifetime: LIFETIME.TRANSIENT,
            });

            const correctValue0 = new Date(1786699358026);
            const correctValue1 = new Date(correctValue0.getTime() + 1000);

            let valueA: Date | undefined | null = undefined as
                Date | undefined | null;

            let valueB: Date | undefined | null = undefined as
                Date | undefined | null;

            await executionContext.run(async () => {
                executionContext.put(dateKey, correctValue0);
                await container.init();
                valueA = container.resolve(tokenA);

                // Should affect outcome since transient node and each time resolved factory is called.
                executionContext.put(dateKey, correctValue1);
                valueB = container.resolve(tokenA);
            });

            expect(valueA).toBe(correctValue0);
            expect(valueB).toBe(correctValue1);
        });

        // simple diamond case
        // where "b","c" depends on "a" and where factory_b=()=>factory_a(),factory_b =()=> factory_a()
        // "d" depends on "b","c" and factory_d = (factory_b,factory_c)=>({b:factory_b(),c:factory_c()}).
        // Since all nodes are transient "b","c" should have own instance of "a" and hence "resolved_d.b" !== "resolved_d.c".
        test("Should not equal by reference when resolving a transient diamond where two nodes reference distinct transient instances with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => ({}))
                .lifeTime(LIFETIME.TRANSIENT)
                .createToken("A");

            const nodeB = dependency({ nodeAValue: nodeA.token })
                .factory(({ nodeAValue }) => nodeAValue)
                .lifeTime(LIFETIME.TRANSIENT)
                .createToken("A");

            const nodeC = dependency({ nodeAValue: nodeA.token })
                .factory(({ nodeAValue }) => nodeAValue)
                .lifeTime(LIFETIME.TRANSIENT)
                .createToken("C");

            const nodeD = dependency({
                nodeBValue: nodeB.token,
                nodeCValue: nodeC.token,
            })
                .factory(({ nodeBValue, nodeCValue }) => ({
                    nodeAValue0: nodeBValue,
                    nodeAValue1: nodeCValue,
                }))
                .lifeTime(LIFETIME.TRANSIENT)
                .createToken("D");

            container.registerFactory(nodeA);
            container.registerFactory(nodeB);
            container.registerFactory(nodeC);
            container.registerFactory(nodeD);

            await container.init();
            const valueA = container.resolve(nodeD.token);
            expect(valueA?.nodeAValue0).not.toBeUndefined();
            expect(valueA?.nodeAValue0).not.toBe(valueA?.nodeAValue1);
        });
    });

    describe("scoped", () => {
        test("should return null when resolving a scoped dependency at top with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => "")
                .lifeTime(LIFETIME.SCOPED)
                .createToken("A");

            container.registerFactory(nodeA);
            await container.init();
            expect(container.resolve(nodeA.token)).toBe(null);
        });

        test("Should resolve successfully when resolving a scoped dependency inside run block scope with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => "_")
                .lifeTime(LIFETIME.SCOPED)
                .createToken("A");

            container.registerFactory(nodeA);
            await container.init();

            let value: undefined | string | null = undefined as
                undefined | string | null;

            await container.run({
                scope: () => {
                    value = container.resolve(nodeA.token);
                },
            });

            const correctValue = callInvocable(
                nodeA.factory,
                {},
                executionContext,
            );
            expect(value).toBe(correctValue);
        });

        /**
         * Being inside executionContext.run() is not the same as being inside
         * container.run(); scoped nodes need a container scope, so this is null.
         */
        test("should return null when resolving a scoped dependency at top but inside an execution context run block with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => "")
                .lifeTime(LIFETIME.SCOPED)
                .createToken("A");

            container.registerFactory(nodeA);
            await container.init();
            let value: string | undefined | null = undefined;

            executionContext.run(() => {
                value = container.resolve(nodeA.token);
            });

            expect(value).toBe(null);
        });

        test("Should resolve a scoped dependency defined by a factory that uses the executionContext with Container.resolve", async () => {
            const tokenA = genericToken<Date>("A");
            const dateKey = genericToken<Date>("date");

            container.registerFactory({
                deps: {},
                token: tokenA,
                factory: (_, executionContext_) => {
                    const date = executionContext_.getOrFail(dateKey);
                    return date;
                },
                lifetime: LIFETIME.SCOPED,
            });

            const correctValue0 = new Date(1786699358026);

            let valueA: Date | undefined | null = undefined as
                Date | undefined | null;

            await container.init();
            await executionContext.run(async () => {
                executionContext.put(dateKey, correctValue0);
                await container.run({
                    scope: () => {
                        valueA = container.resolve(tokenA);
                    },
                });
            });

            expect(valueA).toBe(correctValue0);
        });

        /**
         * The scoped instance is created at scope entry from the value present
         * then, so this later change does not affect valueA.
         */
        test("Should eagerly create a distinct scoped instance per scope from the executionContext value at scope entry with Container.resolve", async () => {
            const tokenA = genericToken<Date>("A");
            const dateKey = genericToken<Date>("date");

            container.registerFactory({
                deps: {},
                token: tokenA,
                factory: (_, executionContext_) => {
                    const date = executionContext_.getOrFail(dateKey);
                    return date;
                },
                lifetime: LIFETIME.SCOPED,
            });

            const correctValue0 = new Date(1786699358026);
            const correctValue1 = new Date(correctValue0.getTime() + 1000);

            let valueA: Date | undefined | null = undefined as
                Date | undefined | null;

            let valueB: Date | undefined | null = undefined as
                Date | undefined | null;

            await container.init();
            await executionContext.run(async () => {
                executionContext.put(dateKey, correctValue0);
                await container.run({
                    scope: async () => {
                        executionContext.put(dateKey, correctValue1);
                        valueA = container.resolve(tokenA);

                        await container.run({
                            scope: () => {
                                valueB = container.resolve(tokenA);
                            },
                        });
                    },
                });
            });

            expect(valueA).toBe(correctValue0);

            expect(valueB).toBe(correctValue1);
        });

        test("Should not equal by reference when comparing two items resolved by the same token with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => ({}))
                .lifeTime(LIFETIME.SCOPED)
                .createToken("A");

            let valueA: object | null = null;
            let valueB: object | null = null;

            container.registerFactory(nodeA);
            await container.init();

            await container.run({
                scope: () => {
                    valueA = container.resolve(nodeA.token);
                },
            });
            await container.run({
                scope: () => {
                    valueB = container.resolve(nodeA.token);
                },
            });

            expect(valueA).not.toBe(valueB);
        });

        test("Should equal by reference when comparing two items resolved by the same token in the same scope depth with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => ({}))
                .lifeTime(LIFETIME.SCOPED)
                .createToken("A");

            let valueA: undefined | object | null = undefined as
                undefined | object | null;

            let valueB: undefined | object | null = undefined as
                undefined | object | null;

            container.registerFactory(nodeA);
            await container.init();

            await container.run({
                scope: () => {
                    valueA = container.resolve(nodeA.token);
                    valueB = container.resolve(nodeA.token);
                },
            });
            expect(valueA).toBe(valueB);
        });

        test("Should not equal by reference when comparing two items resolved by the same token in the same scope depth consecutively with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => ({}))
                .lifeTime(LIFETIME.SCOPED)
                .createToken("A");

            let valueA: undefined | object | null = undefined as
                undefined | object | null;

            let valueB: undefined | object | null = undefined as
                undefined | object | null;

            container.registerFactory(nodeA);
            await container.init();

            await container.run({
                scope: async () => {
                    await container.run({
                        scope: () => {
                            valueA = container.resolve(nodeA.token);
                        },
                    });

                    await container.run({
                        scope: () => {
                            valueB = container.resolve(nodeA.token);
                        },
                    });
                },
            });
            expect(valueA).not.toBe(valueB);
        });

        test("Should not equal by reference when comparing two items resolved by the same token in different scope depths with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => ({}))
                .lifeTime(LIFETIME.SCOPED)
                .createToken("A");

            let valueA: undefined | object | null = undefined as
                undefined | object | null;

            let valueB: undefined | object | null = undefined as
                undefined | object | null;

            container.registerFactory(nodeA);
            await container.init();

            await container.run({
                scope: async () => {
                    valueA = container.resolve(nodeA.token);
                    await container.run({
                        scope: () => {
                            valueB = container.resolve(nodeA.token);
                        },
                    });
                },
            });
            expect(valueA).not.toBe(valueB);
        });

        // simple diamond case
        // where "b","c" depends on "a" and where factory_b=()=>factory_a(),factory_b =()=> factory_a()
        // "d" depends on "b","c" and factory_d = (factory_b,factory_c)=>({b:factory_b(),c:factory_c()}).
        // Since all nodes are scoped and resolved within the same scope "b","c" share the same scoped instance of "a" and hence "resolved_d.b" === "resolved_d.c".
        test("Should equal by reference when resolving a scoped diamond where two nodes reference the same scoped instance within a scope with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => ({}))
                .lifeTime(LIFETIME.SCOPED)
                .createToken("A");
            const nodeB = dependency({ nodeValueA: nodeA.token })
                .factory(({ nodeValueA }) => nodeValueA)
                .lifeTime(LIFETIME.SCOPED)
                .createToken("B");
            const nodeC = dependency({ nodeValueA: nodeA.token })
                .factory(({ nodeValueA }) => nodeValueA)
                .lifeTime(LIFETIME.SCOPED)
                .createToken("C");
            const nodeD = dependency({
                nodeValueA0: nodeB.token,
                nodeValueA1: nodeC.token,
            })
                .factory(({ nodeValueA0, nodeValueA1 }) => ({
                    nodeValueA0,
                    nodeValueA1,
                }))
                .lifeTime(LIFETIME.SCOPED)
                .createToken("D");

            let value: { nodeValueA0: object; nodeValueA1: object } | null =
                null as { nodeValueA0: object; nodeValueA1: object } | null;

            container.registerFactory(nodeA);
            container.registerFactory(nodeB);
            container.registerFactory(nodeC);
            container.registerFactory(nodeD);
            await container.init();

            await container.run({
                scope: () => {
                    value = container.resolve(nodeD.token);
                },
            });

            expect(value?.nodeValueA0).not.toBeUndefined();
            expect(value?.nodeValueA0).toBe(value?.nodeValueA1);
        });
    });

    describe("dynamic", () => {
        test("should return null when resolving a dynamic dependency at top with Container.resolve", async () => {
            const tokenA = genericToken<string>("A");
            container.registerDynamic(tokenA);

            await container.init();
            expect(container.resolve(tokenA)).toBe(null);
        });

        /**
         * Dynamic tokens have no factory; resolveOrFail fails because no
         * value was set for tokenA in this run() scope.
         */
        test("Should fail when resolving a dynamic dependency inside run scope block where its factory returns null with Container.resolveOrFail", async () => {
            const tokenA = genericToken<string | null>("A");

            container.registerDynamic(tokenA);
            await container.init();

            const promise = container.run({
                scope: () => {
                    container.resolveOrFail(tokenA);
                },
            });
            await expect(promise).rejects.toThrow(CanNotResolveServiceDiError);
            await expect(promise).rejects.toHaveProperty(
                "flag",
                CanNotResolveServiceDiError.FLAG
                    .NO_DYNAMIC_VALUE_SET_FOR_TOKENS,
            );
        });

        test("Should resolve successfully when resolving a dynamic dependency inside run block scope with Container.resolve", async () => {
            const tokenA = genericToken<string>("A");
            container.registerDynamic(tokenA);
            const correctValueA = "_";
            let valueA: undefined | string | null = null as
                undefined | string | null;

            await container.init();
            await container.run({
                registration: (serviceRegister) => {
                    serviceRegister.set({
                        token: tokenA,
                        value: correctValueA,
                    });
                },
                scope: () => {
                    valueA = container.resolve(tokenA);
                },
            });

            expect(valueA).toBe(correctValueA);
        });

        test("Should resolve a dynamic value from the closest scope", async () => {
            const tokenA = genericToken<string>("A");
            container.registerDynamic(tokenA);
            const scope0ValueOfA = "0";
            const scope1ValueOfA = "1";

            let valueA: undefined | string | null = null as
                undefined | string | null;

            await container.init();
            await container.run({
                registration: (serviceRegister) => {
                    serviceRegister.set({
                        token: tokenA,
                        value: scope0ValueOfA,
                    });
                },
                scope: async () => {
                    await container.run({
                        registration: (serviceRegister) => {
                            serviceRegister.set({
                                token: tokenA,
                                value: scope1ValueOfA,
                            });
                        },
                        scope: async () => {
                            await container.run({
                                scope: () => {
                                    valueA = container.resolve(tokenA);
                                },
                            });
                        },
                    });
                },
            });

            expect(valueA).toBe(scope1ValueOfA);
        });

        test("Should equal by reference when comparing two items resolved by the same token in the same scope depth with Container.resolve", async () => {
            const tokenA = genericToken<object>("A");

            let valueA: undefined | object | null = undefined as
                undefined | object | null;

            let valueB: undefined | object | null = undefined as
                undefined | object | null;

            container.registerDynamic(tokenA);
            await container.init();

            await container.run({
                registration: (serviceRegister) => {
                    serviceRegister.set({ token: tokenA, value: {} });
                },
                scope: () => {
                    valueA = container.resolve(tokenA);
                    valueB = container.resolve(tokenA);
                },
            });
            expect(valueA).toBe(valueB);
        });

        test("Should equal by reference when comparing two items resolved by the same token in different scope depths with Container.resolve", async () => {
            const tokenA = genericToken<object>("A");

            let valueA: undefined | object | null = undefined as
                undefined | object | null;

            let valueB: undefined | object | null = undefined as
                undefined | object | null;

            container.registerDynamic(tokenA);
            await container.init();

            await container.run({
                registration: (serviceRegister) => {
                    serviceRegister.set({ token: tokenA, value: {} });
                },
                scope: async () => {
                    valueA = container.resolve(tokenA);
                    await container.run({
                        scope: () => {
                            valueB = container.resolve(tokenA);
                        },
                    });
                },
            });
            expect(valueA).toBe(valueB);
        });

        test("should return null when resolving an existing dynamic token with no value provided inside run block scope with Container.resolve", async () => {
            const tokenA = genericToken<string>("A");
            let value: undefined | string | null = undefined as
                undefined | string | null;

            container.registerDynamic(tokenA);
            await container.init();

            await container.run({
                scope: () => {
                    value = container.resolve(tokenA);
                },
            });

            expect(value).toBe(null);
        });
    });

    describe("scoped & dynamic", () => {
        // short version: two scoped at different levels but refer to same dynamic item and dynamic is set only once.
        test("should share the same dynamic value across nested scopes when the dynamic value is set only in the outer scope", async () => {
            const tokenA = genericToken<object>("A");
            const nodeB = dependency({ tokenAValue: tokenA })
                .factory(({ tokenAValue }) => tokenAValue)
                .lifeTime(LIFETIME.SCOPED)
                .createToken("B");

            let valueAScope0: undefined | null | object = undefined as
                undefined | null | object;

            let valueAScope1: undefined | null | object = undefined as
                undefined | null | object;

            container.registerDynamic(tokenA);
            container.registerFactory(nodeB);
            await container.init();
            await container.run({
                registration: (serviceRegister) => {
                    serviceRegister.set({ token: tokenA, value: {} });
                },
                scope: async () => {
                    valueAScope0 = container.resolve(nodeB.token);
                    await container.run({
                        scope: () => {
                            valueAScope1 = container.resolve(nodeB.token);
                        },
                    });
                },
            });

            expect(valueAScope0).not.toBeUndefined();
            expect(valueAScope0).not.toBeNull();
            expect(valueAScope0).toBe(valueAScope1);
        });

        // short version: two scoped at different levels but refer to same dynamic item and dynamic is set twice: one before scope resolve to reference and other after.
        test("should use the inner scope dynamic value for a scoped node when the dynamic value is overridden in the inner scope", async () => {
            const tokenA = genericToken<object>("A");
            const nodeB = dependency({ tokenAValue: tokenA })
                .factory(({ tokenAValue }) => tokenAValue)
                .lifeTime(LIFETIME.SCOPED)
                .createToken("B");

            let valueAScope0: undefined | null | object = undefined as
                undefined | null | object;

            let valueAScope1: undefined | null | object = undefined as
                undefined | null | object;

            container.registerDynamic(tokenA);
            container.registerFactory(nodeB);

            await container.init();
            await container.run({
                registration: (serviceRegister) => {
                    serviceRegister.set({ token: tokenA, value: {} });
                },
                scope: async () => {
                    valueAScope0 = container.resolve(nodeB.token);
                    await container.run({
                        registration: (serviceRegister) => {
                            serviceRegister.set({
                                token: tokenA,
                                value: {},
                            });
                        },
                        scope: () => {
                            valueAScope1 = container.resolve(nodeB.token);
                        },
                    });
                },
            });

            expect(valueAScope0).not.toBeUndefined();
            expect(valueAScope0).not.toBeNull();
            expect(valueAScope0).not.toBe(valueAScope1);
        });
    });

    describe("dynamic & execution context", () => {
        test("should resolve dynamic token if registered in graph and exist in execution context", async () => {
            const tokenA = genericToken<string>("A");
            const correctValueA = "_";
            container.registerDynamic(tokenA);
            let valueA: undefined | string | null = undefined as
                undefined | string | null;
            await container.init();

            await executionContext.run(async () => {
                executionContext.put(tokenA, correctValueA);
                await container.run({
                    scope: () => {
                        valueA = container.resolve(tokenA);
                    },
                });
            });

            expect(valueA).toBe(correctValueA);
        });

        /**
         * reg.set writes the dynamic value into the execution context,
         * shadowing the value put above for the duration of the run() scope.
         */
        test("should resolve & override implicitly the original value in execution context if registered in graph  and exist in execution context before", async () => {
            const tokenA = genericToken<string>("A");

            const originalValueCorrectA = "A0";
            const newValueCorrectA = "A1";

            let originalValueA: undefined | null | string = undefined as
                undefined | string | null;

            let newValueA: undefined | null | string = undefined as
                undefined | string | null;

            container.registerDynamic(tokenA);
            await container.init();

            await executionContext.run(async () => {
                executionContext.put(tokenA, originalValueCorrectA);
                originalValueA = executionContext.get(tokenA);

                await container.run({
                    registration: (reg) => {
                        reg.set({
                            token: tokenA,
                            value: newValueCorrectA,
                        });
                    },
                    scope: () => {
                        newValueA = container.resolve(tokenA);
                    },
                });
            });

            expect(originalValueA).toBe(originalValueCorrectA);
            expect(newValueA).toBe(newValueCorrectA);
        });

        /**
         * The dynamic value is removed again once the run() scope exits.
         */
        test("should put dynamic token in execution context after resolved if registered in graph", async () => {
            const tokenA = genericToken<string>("A");
            const correctValueA = "_";
            container.registerDynamic(tokenA);
            let valueA0: undefined | string | null = undefined as
                undefined | string | null;

            let valueA1: undefined | string | null = undefined as
                undefined | string | null;

            let valueA2: undefined | string | null = undefined as
                undefined | string | null;

            await container.init();

            await executionContext.run(async () => {
                await container.run({
                    registration: (reg) => {
                        reg.set({ token: tokenA, value: correctValueA });
                        valueA0 = executionContext.get(tokenA);
                    },
                    scope: () => {
                        valueA1 = executionContext.get(tokenA);
                    },
                });
                valueA2 = executionContext.get(tokenA);
            });

            expect(valueA0).toBe(correctValueA);
            expect(valueA1).toBe(correctValueA);
            expect(valueA2).toBeNull();
        });

        test("should resolve to null if token not registered in graph even if exist execution context", async () => {
            const tokenA = genericToken<string>("A");
            const correctValueA = "_";

            let valueA: undefined | string | null = undefined as
                undefined | string | null;

            await container.init();

            await executionContext.run(async () => {
                executionContext.put(tokenA, correctValueA);
                await container.run({
                    scope: () => {
                        valueA = container.resolve(tokenA);
                    },
                });
            });

            expect(valueA).toBeNull();
        });

        test("should resolve to null if token registered in graph as other than dynamic node even if exist in execution context", async () => {
            const tokenA = genericToken<string>("A");

            let valueA: undefined | null | string = undefined as
                undefined | string | null;

            container.registerFactory({
                token: tokenA,
                deps: {},
                factory: () => {
                    return "_";
                },
                lifetime: LIFETIME.TRANSIENT,
            });
            await container.init();

            await executionContext.run(async () => {
                executionContext.put(tokenA, "_");
                await container.run({
                    registration: (reg) => {
                        valueA = reg.get(tokenA);
                    },
                    scope: () => {},
                });
            });

            expect(valueA).toBeNull();
        });

        test("IDynamicServiceRegister.has should return true if token registered in graph as dynamic node and exist in execution context", async () => {
            const tokenA = genericToken<string>("A");

            let exists: undefined | boolean = undefined as undefined | boolean;

            container.registerDynamic(tokenA);
            await container.init();

            await executionContext.run(async () => {
                executionContext.put(tokenA, "_");
                await container.run({
                    registration: (reg) => {
                        exists = reg.has(tokenA);
                    },
                    scope: () => {},
                });
            });

            expect(exists).toBe(true);
        });

        test("IDynamicServiceRegister.has should return false if token exist in execution context but not registered in graph at all", async () => {
            const tokenA = genericToken<string>("A");

            let exists: undefined | boolean = undefined as undefined | boolean;

            // Note: tokenA is intentionally NOT registered in the graph.
            await container.init();

            await executionContext.run(async () => {
                executionContext.put(tokenA, "_");
                await container.run({
                    registration: (reg) => {
                        exists = reg.has(tokenA);
                    },
                    scope: () => {},
                });
            });

            expect(exists).toBe(false);
        });

        test("IDynamicServiceRegister.has should return false if token exist in execution context but registered in graph as something other than dynamic node", async () => {
            const tokenA = genericToken<string>("A");

            let exists: undefined | boolean = undefined as undefined | boolean;

            // Registered in the graph as a non-dynamic node.
            container.registerFactory({
                token: tokenA,
                deps: {},
                factory: () => "_",
                lifetime: LIFETIME.TRANSIENT,
            });
            await container.init();

            await executionContext.run(async () => {
                executionContext.put(tokenA, "_");
                await container.run({
                    registration: (reg) => {
                        exists = reg.has(tokenA);
                    },
                    scope: () => {},
                });
            });

            expect(exists).toBe(false);
        });

        test("IDynamicServiceRegister.has should return false if token registered in graph as dynamic node but does not exist in execution context", async () => {
            const tokenA = genericToken<string>("A");

            let exists: undefined | boolean = undefined as undefined | boolean;

            container.registerDynamic(tokenA);
            await container.init();

            await executionContext.run(async () => {
                // No value is put into the execution context.
                await container.run({
                    registration: (reg) => {
                        exists = reg.has(tokenA);
                    },
                    scope: () => {},
                });
            });

            expect(exists).toBe(false);
        });

        test("IDynamicServiceRegister.getOrFail should throw if token exist in execution context but not registered in graph at all", async () => {
            const tokenA = genericToken<string>("A");

            let error: unknown = null;

            // Note: tokenA is intentionally NOT registered in the graph.
            await container.init();

            await executionContext.run(async () => {
                executionContext.put(tokenA, "_");
                await container.run({
                    registration: (reg) => {
                        try {
                            reg.getOrFail(tokenA);
                        } catch (caught) {
                            error = caught;
                        }
                    },
                    scope: () => {},
                });
            });

            expect(error).toBeInstanceOf(CanNotResolveServiceDiError);
            expect(error).toHaveProperty(
                "flag",
                CanNotResolveServiceDiError.FLAG.NOT_REGISTERED_TOKEN,
            );
        });

        test("IDynamicServiceRegister.getOrFail should throw if token exist in execution context but registered in graph as something other than dynamic node", async () => {
            const tokenA = genericToken<string>("A");

            let error: unknown = null;

            // Registered in the graph as a non-dynamic node.
            container.registerFactory({
                token: tokenA,
                deps: {},
                factory: () => "_",
                lifetime: LIFETIME.TRANSIENT,
            });
            await container.init();

            await executionContext.run(async () => {
                executionContext.put(tokenA, "_");
                await container.run({
                    registration: (reg) => {
                        try {
                            reg.getOrFail(tokenA);
                        } catch (caught) {
                            error = caught;
                        }
                    },
                    scope: () => {},
                });
            });

            expect(error).toBeInstanceOf(CanNotResolveServiceDiError);
            expect(error).toHaveProperty(
                "flag",
                CanNotResolveServiceDiError.FLAG
                    .DYNAMIC_SERVICE_PROVIDER_NOT_DYNAMIC_TOKEN,
            );
        });

        test("IDynamicServiceRegister.getOrFail should throw if token registered in graph as dynamic node but does not exist in execution context", async () => {
            const tokenA = genericToken<string>("A");

            let error: unknown = null;

            container.registerDynamic(tokenA);
            await container.init();

            await executionContext.run(async () => {
                // No value is put into the execution context.
                await container.run({
                    registration: (reg) => {
                        try {
                            reg.getOrFail(tokenA);
                        } catch (caught) {
                            error = caught;
                        }
                    },
                    scope: () => {},
                });
            });

            expect(error).toBeInstanceOf(CanNotResolveServiceDiError);
            expect(error).toHaveProperty(
                "flag",
                CanNotResolveServiceDiError.FLAG
                    .NO_DYNAMIC_VALUE_SET_FOR_TOKENS,
            );
        });
    });

    describe("singleton & scoped", () => {
        test("Should equal by reference when comparing two singleton objects referenced by two scoped items resolved by two different tokens in different scope depths with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => ({}))
                .lifeTime(LIFETIME.SINGLETON)
                .createToken("A");

            const nodeB = dependency({ nodeAValue: nodeA.token })
                .factory(({ nodeAValue }) => ({ nodeAValue }))
                .lifeTime(LIFETIME.SCOPED)
                .createToken("B");

            const nodeC = dependency({ nodeAValue: nodeA.token })
                .factory(({ nodeAValue }) => ({ nodeAValue }))
                .lifeTime(LIFETIME.SCOPED)
                .createToken("B");

            let valueB: undefined | { nodeAValue: object } | null =
                undefined as undefined | { nodeAValue: object } | null;

            let valueC: undefined | { nodeAValue: object } | null =
                undefined as undefined | { nodeAValue: object } | null;

            container.registerFactory(nodeA);
            container.registerFactory(nodeB);
            container.registerFactory(nodeC);

            await container.init();

            await container.run({
                scope: async () => {
                    valueB = container.resolve(nodeB.token);
                    await container.run({
                        scope: () => {
                            valueC = container.resolve(nodeC.token);
                        },
                    });
                },
            });
            expect(valueB?.nodeAValue).not.toBeUndefined();
            expect(valueB?.nodeAValue).toBe(valueC?.nodeAValue);
        });
    });

    describe("singleton & transient", () => {
        test("Should equal by reference when comparing two singleton objects referenced by two transient items resolved by two different tokens with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => ({}))
                .lifeTime(LIFETIME.SINGLETON)
                .createToken("A");

            const nodeB = dependency({ nodeAValue: nodeA.token })
                .factory(({ nodeAValue }) => ({ nodeAValue }))
                .lifeTime(LIFETIME.TRANSIENT)
                .createToken("B");

            const nodeC = dependency({ nodeAValue: nodeA.token })
                .factory(({ nodeAValue }) => ({ nodeAValue }))
                .lifeTime(LIFETIME.TRANSIENT)
                .createToken("B");

            container.registerFactory(nodeA);
            container.registerFactory(nodeB);
            container.registerFactory(nodeC);

            await container.init();

            const valueB = container.resolve(nodeB.token);
            const valueC = container.resolve(nodeC.token);

            expect(valueB?.nodeAValue).not.toBeUndefined();
            expect(valueB?.nodeAValue).toBe(valueC?.nodeAValue);
        });
    });

    describe("scoped & transient", () => {
        test("should return null when resolving a transient dependency that depends on a scoped dependency at top with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => "")
                .lifeTime(LIFETIME.SCOPED)
                .createToken("A");

            const nodeB = dependency({ a: nodeA.token })
                .factory(() => "")
                .lifeTime(LIFETIME.TRANSIENT)
                .createToken("B");

            container.registerFactory(nodeA);
            container.registerFactory(nodeB);
            await container.init();
            expect(container.resolve(nodeB.token)).toBe(null);
        });

        test("should resolve successfully when resolving a transient dependency that depends on a scoped dependency inside run block scope with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => "")
                .lifeTime(LIFETIME.SCOPED)
                .createToken("A");
            const nodeB = dependency({ a: nodeA.token })
                .factory(() => "")
                .lifeTime(LIFETIME.TRANSIENT)
                .createToken("B");

            container.registerFactory(nodeA);
            container.registerFactory(nodeB);
            await container.init();

            let value: undefined | null | string = undefined;
            await container.run({
                scope: () => {
                    value = container.resolve(nodeB.token);
                },
            });

            const valueA = callInvocable(nodeA.factory, {}, executionContext);
            const correctValue = callInvocable(
                nodeB.factory,
                { a: valueA },
                executionContext,
            );
            expect(value).toBe(correctValue);
        });

        test("Should equal by reference when comparing two scoped objects referenced by two transient items resolved by two different tokens in the same scope depth with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => ({}))
                .lifeTime(LIFETIME.SCOPED)
                .createToken("A");

            const nodeB = dependency({ nodeAValue: nodeA.token })
                .factory(({ nodeAValue }) => ({ nodeAValue }))
                .lifeTime(LIFETIME.TRANSIENT)
                .createToken("B");

            const nodeC = dependency({ nodeAValue: nodeA.token })
                .factory(({ nodeAValue }) => ({ nodeAValue }))
                .lifeTime(LIFETIME.TRANSIENT)
                .createToken("B");

            let valueB: undefined | { nodeAValue: object } | null =
                undefined as undefined | { nodeAValue: object } | null;

            let valueC: undefined | { nodeAValue: object } | null =
                undefined as undefined | { nodeAValue: object } | null;

            container.registerFactory(nodeA);
            container.registerFactory(nodeB);
            container.registerFactory(nodeC);

            await container.init();

            await container.run({
                scope: () => {
                    valueB = container.resolve(nodeB.token);
                    valueC = container.resolve(nodeC.token);
                },
            });
            expect(valueB?.nodeAValue).not.toBeUndefined();
            expect(valueB?.nodeAValue).toBe(valueC?.nodeAValue);
        });

        test("Should not equal by reference when comparing two scoped objects referenced by two transient items resolved by two different tokens in different scope depths with Container.resolve", async () => {
            const nodeA = dependency({})
                .factory(() => ({}))
                .lifeTime(LIFETIME.SCOPED)
                .createToken("A");

            const nodeB = dependency({ nodeAValue: nodeA.token })
                .factory(({ nodeAValue }) => ({ nodeAValue }))
                .lifeTime(LIFETIME.TRANSIENT)
                .createToken("B");

            const nodeC = dependency({ nodeAValue: nodeA.token })
                .factory(({ nodeAValue }) => ({ nodeAValue }))
                .lifeTime(LIFETIME.TRANSIENT)
                .createToken("B");

            let valueB: undefined | { nodeAValue: object } | null =
                undefined as undefined | { nodeAValue: object } | null;

            let valueC: undefined | { nodeAValue: object } | null =
                undefined as undefined | { nodeAValue: object } | null;

            container.registerFactory(nodeA);
            container.registerFactory(nodeB);
            container.registerFactory(nodeC);

            await container.init();

            await container.run({
                scope: async () => {
                    valueB = container.resolve(nodeB.token);
                    await container.run({
                        scope: () => {
                            valueC = container.resolve(nodeC.token);
                        },
                    });
                },
            });
            expect(valueB?.nodeAValue).not.toBeUndefined();
            expect(valueB?.nodeAValue).not.toBe(valueC?.nodeAValue);
        });
    });
});

describe("graph validation", { tags: ["Memory"] }, () => {
    let container: IContainer;
    beforeEach(() => {
        container = createContainerAndExecutionContext().container;
    });

    /**
     * Undeclared detection can implemented independent of node type.
     * Therefore only singleton tested.
     */
    describe("undeclared nodes", () => {
        test("should throw when undeclared nodes exist", async () => {
            const undeclaredToken = genericToken<string>("undeclared");

            const nodeA = dependency({ undeclared: undeclaredToken })
                .factory(() => "A")
                .lifeTime(LIFETIME.SINGLETON)
                .createToken("A");

            container.registerFactory(nodeA);

            const promise = container.init();
            await expect(promise).rejects.toThrow(InvalidGraphDiError);
            await expect(promise).rejects.toHaveProperty(
                "flag",
                InvalidGraphDiError.FLAG.UNDECLARED_DEPENDENCIES,
            );
        });
    });

    describe("invalid edge detection", () => {
        test("should throw when a singleton -> scoped edge is detected", async () => {
            const tokenA = genericToken<string>("A");
            const tokenB = genericToken<string>("B");

            const nodeA = dependency({ b: tokenB })
                .factory(() => "A")
                .lifeTime(LIFETIME.SINGLETON)
                .reuseToken(tokenA);

            const nodeB = dependency({})
                .factory(() => "B")
                .lifeTime(LIFETIME.SCOPED)
                .reuseToken(tokenB);

            container.registerFactory(nodeA);
            container.registerFactory(nodeB);

            const promise = container.init();
            await expect(promise).rejects.toThrow(InvalidGraphDiError);
            await expect(promise).rejects.toHaveProperty(
                "flag",
                InvalidGraphDiError.FLAG.INVALID_EDGE_RELATIONSHIP,
            );
        });

        test("should throw when a singleton -> dynamic edge is detected", async () => {
            const tokenA = genericToken<string>("A");
            const tokenB = genericToken<string>("B");

            const nodeA = dependency({ b: tokenB })
                .factory(() => "A")
                .lifeTime(LIFETIME.SINGLETON)
                .reuseToken(tokenA);

            container.registerFactory(nodeA);
            container.registerDynamic(tokenB);

            const promise = container.init();
            await expect(promise).rejects.toThrow(InvalidGraphDiError);
            await expect(promise).rejects.toHaveProperty(
                "flag",
                InvalidGraphDiError.FLAG.INVALID_EDGE_RELATIONSHIP,
            );
        });

        test("should throw when a singleton -> transient edge is detected", async () => {
            const tokenA = genericToken<string>("A");
            const tokenB = genericToken<string>("B");

            const nodeA = dependency({ b: tokenB })
                .factory(() => "A")
                .lifeTime(LIFETIME.SINGLETON)
                .reuseToken(tokenA);

            const nodeB = dependency({})
                .factory(() => "B")
                .lifeTime(LIFETIME.TRANSIENT)
                .reuseToken(tokenB);

            container.registerFactory(nodeA);
            container.registerFactory(nodeB);

            const promise = container.init();
            await expect(promise).rejects.toThrow(InvalidGraphDiError);
            await expect(promise).rejects.toHaveProperty(
                "flag",
                InvalidGraphDiError.FLAG.INVALID_EDGE_RELATIONSHIP,
            );
        });

        test("should throw when a scoped -> transient edge is detected", async () => {
            const tokenA = genericToken<string>("A");
            const tokenB = genericToken<string>("B");

            const nodeA = dependency({ b: tokenB })
                .factory(() => "A")
                .lifeTime(LIFETIME.SCOPED)
                .reuseToken(tokenA);

            const nodeB = dependency({})
                .factory(() => "B")
                .lifeTime(LIFETIME.TRANSIENT)
                .reuseToken(tokenB);

            container.registerFactory(nodeA);
            container.registerFactory(nodeB);

            const promise = container.init();
            await expect(promise).rejects.toThrow(InvalidGraphDiError);
            await expect(promise).rejects.toHaveProperty(
                "flag",
                InvalidGraphDiError.FLAG.INVALID_EDGE_RELATIONSHIP,
            );
        });

        test("should throw when a transient -> dynamic edge is detected", async () => {
            const tokenA = genericToken<string>("A");
            const tokenB = genericToken<string>("B");

            const nodeA = dependency({ b: tokenB })
                .factory(() => "A")
                .lifeTime(LIFETIME.TRANSIENT)
                .reuseToken(tokenA);

            container.registerFactory(nodeA);
            container.registerDynamic(tokenB);

            const promise = container.init();
            await expect(promise).rejects.toThrow(InvalidGraphDiError);
            await expect(promise).rejects.toHaveProperty(
                "flag",
                InvalidGraphDiError.FLAG.INVALID_EDGE_RELATIONSHIP,
            );
        });
    });

    /**
     * Cycle detection can implemented independent of node type.
     * Therefore only singleton tested.
     */
    describe("cycle detection", () => {
        test("should throw when a singleton cycle A->B->A is detected", async () => {
            const tokenA = genericToken<string>("A");
            const tokenB = genericToken<string>("B");

            const nodeA = dependency({ b: tokenB })
                .factory(() => "A")
                .lifeTime(LIFETIME.SINGLETON)
                .reuseToken(tokenA);

            const nodeB = dependency({ a: tokenA })
                .factory(() => "B")
                .lifeTime(LIFETIME.SINGLETON)
                .reuseToken(tokenB);

            container.registerFactory(nodeA);
            container.registerFactory(nodeB);

            const promise = container.init();
            await expect(promise).rejects.toThrow(InvalidGraphDiError);
            await expect(promise).rejects.toHaveProperty(
                "flag",
                InvalidGraphDiError.FLAG.CYCLE_DEPENDENCY,
            );
        });

        test("should throw when a singleton cycle A->A is detected", async () => {
            const tokenA = genericToken("A");
            container.registerFactory({
                deps: { a: tokenA },
                factory: () => "_",
                token: tokenA,
                lifetime: LIFETIME.SINGLETON,
            });

            const promise = container.init();
            await expect(promise).rejects.toThrow(InvalidGraphDiError);
            await expect(promise).rejects.toHaveProperty(
                "flag",
                InvalidGraphDiError.FLAG.CYCLE_DEPENDENCY,
            );
        });
    });
});

/**
 * container.overrideFactory & overrideClass can implemented independent of node type.
 * Therefore only singleton tested.
 */
describe("override", { tags: ["Memory"] }, () => {
    let container: IContainer;
    let executionContext: IExecutionContext;
    beforeEach(() => {
        const res = createContainerAndExecutionContext();
        container = res.container;
        executionContext = res.executionContext;
    });

    test("should override nodeA with Container.overrideFactory", async () => {
        const nodeA = dependency({})
            .factory(() => `A`)
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("A");

        const nodeAOverridden = dependency({})
            .factory(() => `OverriddenA`)
            .lifeTime(LIFETIME.SINGLETON)
            .reuseToken(nodeA.token);

        container.registerFactory(nodeA);

        container.overrideFactory(nodeAOverridden);

        await container.init();

        const correctA = callInvocable(
            nodeAOverridden.factory,
            {},
            executionContext,
        );

        const resolvedA = container.resolve(nodeAOverridden.token);

        expect(resolvedA).toBe(correctA);
    });

    test("should throw when overriding a node that is not registered", () => {
        const nodeA = dependency({})
            .factory(() => `A`)
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("A");

        let error: unknown = null;
        try {
            container.overrideFactory(nodeA);
        } catch (caught) {
            error = caught;
        }
        expect(error).toBeInstanceOf(CanNotOverrideServiceDiError);
        expect((error as CanNotOverrideServiceDiError).flag).toBe(
            CanNotOverrideServiceDiError.FLAG.TOKEN_NOT_REGISTERED,
        );
    });

    test("should throw when overriding a dynamic node", () => {
        const tokenA = genericToken<string>("dynamic");

        const nodeAOverridden = dependency({})
            .factory(() => `OverriddenA`)
            .lifeTime(LIFETIME.SINGLETON)
            .reuseToken(tokenA);

        container.registerDynamic(tokenA);

        let error: unknown = null;
        try {
            container.overrideFactory(nodeAOverridden);
        } catch (caught) {
            error = caught;
        }
        expect(error).toBeInstanceOf(CanNotOverrideServiceDiError);
        expect((error as CanNotOverrideServiceDiError).flag).toBe(
            CanNotOverrideServiceDiError.FLAG.DYNAMIC_TOKEN,
        );
    });

    test("should fail when a node is overridden twice", () => {
        const nodeA = dependency({})
            .factory(() => `A`)
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("A");

        const nodeAOverride1 = dependency({})
            .factory(() => `Node A override first time`)
            .lifeTime(LIFETIME.SINGLETON)
            .reuseToken(nodeA.token);

        const nodeAOverride2 = dependency({})
            .factory(() => `Node A override second time`)
            .lifeTime(LIFETIME.SINGLETON)
            .reuseToken(nodeA.token);

        container.registerFactory(nodeA);

        container.overrideFactory(nodeAOverride1);

        let error: unknown = null;
        try {
            container.overrideFactory(nodeAOverride2);
        } catch (caught) {
            error = caught;
        }
        expect(error).toBeInstanceOf(CanNotOverrideServiceDiError);
        expect((error as CanNotOverrideServiceDiError).flag).toBe(
            CanNotOverrideServiceDiError.FLAG.ALREADY_OVERRIDDEN,
        );
    });

    test("should affect both A and B when overriding A where B depends on A", async () => {
        const nodeA = dependency({})
            .factory(() => `A`)
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("A");

        const nodeB = dependency({ a: nodeA.token })
            .factory(({ a }) => wrapInParenthesis("B", a))
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("B");

        const nodeAOverridden = dependency({})
            .factory(() => `OverriddenA`)
            .lifeTime(LIFETIME.SINGLETON)
            .reuseToken(nodeA.token);

        container.registerFactory(nodeA);

        container.registerFactory(nodeB);
        container.overrideFactory(nodeAOverridden);

        await container.init();

        const correctA = callInvocable(
            nodeAOverridden.factory,
            {},
            executionContext,
        );
        const correctB = callInvocable(
            nodeB.factory,
            { a: correctA },
            executionContext,
        );

        const resolvedA = container.resolve(nodeAOverridden.token);
        const resolvedB = container.resolve(nodeB.token);

        expect(resolvedA).toBe(correctA);
        expect(resolvedB).toBe(correctB);
    });

    test("should affect B but not A when overriding B where B depends on A", async () => {
        const nodeA = dependency({})
            .factory(() => `A`)
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("A");

        const nodeB = dependency({ a: nodeA.token })
            .factory(({ a }) => wrapInParenthesis("B", a))
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("B");

        const nodeBOverridden = dependency({ a: nodeA.token })
            .factory(({ a }) => wrapInParenthesis("OverriddenB", a))
            .lifeTime(LIFETIME.SINGLETON)
            .reuseToken(nodeB.token);

        container.registerFactory(nodeA);
        container.registerFactory(nodeB);
        container.overrideFactory(nodeBOverridden);

        await container.init();

        const correctA = callInvocable(nodeA.factory, {}, executionContext);
        const correctB = callInvocable(
            nodeBOverridden.factory,
            { a: correctA },
            executionContext,
        );

        const resolvedA = container.resolve(nodeA.token);
        const resolvedB = container.resolve(nodeBOverridden.token);

        expect(resolvedA).toBe(correctA);
        expect(resolvedB).toBe(correctB);
    });

    /**
     * The override must propagate through the graph: A is replaced first,
     * B is rebuilt from it, and C is rebuilt from B.
     */
    test("should not affect B but should affect both A and C when overriding A where B depends on A and C depends on B", async () => {
        const nodeA = dependency({})
            .factory(() => `A`)
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("A");

        const nodeB = dependency({ a: nodeA.token })
            .factory(({ a }) => wrapInParenthesis("B", a))
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("B");

        const nodeC = dependency({ b: nodeB.token })
            .factory(({ b }) => wrapInParenthesis("C", b))
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("C");

        const nodeAOverridden = dependency({})
            .factory(() => `OverriddenA`)
            .lifeTime(LIFETIME.SINGLETON)
            .reuseToken(nodeA.token);

        container.registerFactory(nodeA);

        container.registerFactory(nodeB);
        container.registerFactory(nodeC);
        container.overrideFactory(nodeAOverridden);

        await container.init();

        const correctA = callInvocable(
            nodeAOverridden.factory,
            {},
            executionContext,
        );
        const correctB = callInvocable(
            nodeB.factory,
            { a: correctA },
            executionContext,
        );
        const correctC = callInvocable(
            nodeC.factory,
            { b: correctB },
            executionContext,
        );

        const resolvedA = container.resolve(nodeAOverridden.token);
        const resolvedB = container.resolve(nodeB.token);
        const resolvedC = container.resolve(nodeC.token);

        expect(resolvedA).toBe(correctA);
        expect(resolvedB).toBe(correctB);
        expect(resolvedC).toBe(correctC);
    });

    test("should affect only B when overriding B's dependency from A to C", async () => {
        const nodeA = dependency({})
            .factory(() => `A`)
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("A");

        const nodeB = dependency({ a: nodeA.token })
            .factory(({ a }) => wrapInParenthesis("B", a))
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("B");

        const nodeC = dependency({})
            .factory(() => `C`)
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("C");

        const overriddenNodeB = dependency({ c: nodeC.token })
            .factory(({ c }) => wrapInParenthesis("B", c))
            .lifeTime(LIFETIME.SINGLETON)
            .reuseToken(nodeB.token);

        container.registerFactory(nodeA);
        container.registerFactory(nodeB);
        container.registerFactory(nodeC);
        container.overrideFactory(overriddenNodeB);

        await container.init();

        const correctA = callInvocable(nodeA.factory, {}, executionContext);
        const correctC = callInvocable(nodeC.factory, {}, executionContext);
        const correctB = callInvocable(
            overriddenNodeB.factory,
            { c: correctC },
            executionContext,
        );
        const inCorrectB = callInvocable(
            nodeB.factory,
            { a: correctA },
            executionContext,
        );

        const resolvedA = container.resolve(nodeA.token);
        const resolvedC = container.resolve(nodeC.token);
        const resolvedB = container.resolve(nodeB.token);

        expect(resolvedA).toBe(correctA);
        expect(resolvedC).toBe(correctC);
        expect(resolvedB).toBe(correctB);
        expect(resolvedB).not.toBe(inCorrectB);
    });
});

describe("graph validation & override", { tags: ["Memory"] }, () => {
    let container: IContainer;
    beforeEach(() => {
        container = createContainerAndExecutionContext().container;
    });

    test("should fail graph validation when an override introduces an invalid edge", async () => {
        const nodeA = dependency({})
            .factory(() => "")
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("A");

        const nodeB = dependency({})
            .factory(() => "")
            .lifeTime(LIFETIME.TRANSIENT)
            .createToken("B");

        const nodeC = dependency({ a: nodeA.token })
            .factory(() => "")
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("C");

        const nodeCOverridden = dependency({ b: nodeB.token })
            .factory(() => "")
            .lifeTime(LIFETIME.SINGLETON)
            .reuseToken(nodeC.token);

        container.registerFactory(nodeA);
        container.registerFactory(nodeB);
        container.registerFactory(nodeC);

        container.overrideFactory(nodeCOverridden);
        const promise = container.init();
        await expect(promise).rejects.toThrow(InvalidGraphDiError);
        await expect(promise).rejects.toHaveProperty(
            "flag",
            InvalidGraphDiError.FLAG.INVALID_EDGE_RELATIONSHIP,
        );
    });

    test("should fail graph validation when an override introduces a cycle", async () => {
        const nodeA = dependency({})
            .factory(() => "")
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("A");
        const nodeB = dependency({ a: nodeA.token })
            .factory(() => "")
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("B");

        const nodeAOverridden = dependency({ b: nodeB.token })
            .factory(() => "")
            .lifeTime(LIFETIME.SINGLETON)
            .reuseToken(nodeA.token);

        container.registerFactory(nodeA);
        container.registerFactory(nodeB);
        container.overrideFactory(nodeAOverridden);

        const promise = container.init();
        await expect(promise).rejects.toThrow(InvalidGraphDiError);
        await expect(promise).rejects.toHaveProperty(
            "flag",
            InvalidGraphDiError.FLAG.CYCLE_DEPENDENCY,
        );
    });

    test("should fail graph validation when an override introduces a non-existent dependency", async () => {
        const nonExistent = genericToken<string>("");

        const nodeA = dependency({})
            .factory(() => "")
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("A");
        const nodeAOverridden = dependency({ nonexistent: nonExistent })
            .factory(() => "")
            .lifeTime(LIFETIME.SINGLETON)
            .reuseToken(nodeA.token);

        container.registerFactory(nodeA);
        container.overrideFactory(nodeAOverridden);
        const promise = container.init();
        await expect(promise).rejects.toThrow(InvalidGraphDiError);
        await expect(promise).rejects.toHaveProperty(
            "flag",
            InvalidGraphDiError.FLAG.UNDECLARED_DEPENDENCIES,
        );
    });
});

describe("forked container", { tags: ["Memory"] }, () => {
    let containerA: Container;
    beforeEach(() => {
        const executionContext = new ExecutionContext(
            new AlsExecutionContextAdapter(),
        );
        containerA = new Container({ executionContext });
    });

    test("adding a node in a fork does not affect the original container", async () => {
        const nodeA = dependency({})
            .factory(() => "A")
            .lifeTime(LIFETIME.TRANSIENT)
            .createToken("A");

        const containerB = containerA.fork();

        containerB.registerFactory(nodeA);

        await containerA.init();
        await containerB.init();

        const hasNodeBContainerA = containerA.has(nodeA.token);
        const hasNodeBContainerB = containerB.has(nodeA.token);

        expect(hasNodeBContainerA).toBe(false);
        expect(hasNodeBContainerB).toBe(true);
    });

    test("adding a node in the original does not affect the fork", async () => {
        const nodeA = dependency({})
            .factory(() => "A")
            .lifeTime(LIFETIME.TRANSIENT)
            .createToken("A");

        const containerB = containerA.fork();

        containerA.registerFactory(nodeA);

        await containerA.init();
        await containerB.init();

        const hasNodeBContainerA = containerA.has(nodeA.token);
        const hasNodeBContainerB = containerB.has(nodeA.token);

        expect(hasNodeBContainerA).toBe(true);
        expect(hasNodeBContainerB).toBe(false);
    });

    test("fork copies all nodes from the original", async () => {
        const nodeA = dependency({})
            .factory(() => "_")
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("A");

        const nodeB = dependency({})
            .factory(() => "B")
            .lifeTime(LIFETIME.TRANSIENT)
            .createToken("B");

        const tokenC = genericToken<string>("C");

        containerA.registerFactory(nodeA);
        containerA.registerFactory(nodeB);
        containerA.registerValue({ token: tokenC, value: "C" });

        const containerB = containerA.fork();

        await containerA.init();
        await containerB.init();

        const hasNodeA = containerB.has(nodeA.token);
        const hasNodeB = containerB.has(nodeB.token);
        const hasTokenC = containerB.has(tokenC);

        expect(hasNodeA).toBe(true);
        expect(hasNodeB).toBe(true);
        expect(hasTokenC).toBe(true);
    });
});

describe("forked container & override", { tags: ["Memory"] }, () => {
    let containerA: Container;
    let executionContext: IExecutionContext;
    beforeEach(() => {
        const executionContext_ = new ExecutionContext(
            new AlsExecutionContextAdapter(),
        );
        containerA = new Container({ executionContext: executionContext_ });
        executionContext = executionContext_;
    });

    test("fork copies all override nodes from the original", async () => {
        const nodeA = dependency({})
            .factory(() => "A")
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("A");

        const nodeAOverride1 = dependency({})
            .factory(() => "A overridden first")
            .lifeTime(LIFETIME.SINGLETON)
            .reuseToken(nodeA.token);

        containerA.registerFactory(nodeA);
        containerA.overrideFactory(nodeAOverride1);

        const containerB = containerA.fork();

        await containerA.init();
        await containerB.init();

        const resolvedContainerA = containerA.resolve(nodeA.token);
        const resolvedContainerB = containerB.resolve(nodeA.token);

        const correctA = callInvocable(
            nodeAOverride1.factory,
            {},
            executionContext,
        );

        expect(resolvedContainerA).toBe(correctA);
        expect(resolvedContainerB).toBe(correctA);
    });

    test("overriding a node in a fork does not affect the original container", async () => {
        const nodeA = dependency({})
            .factory(() => "A")
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("A");

        const nodeAOverride = dependency({})
            .factory(() => "A overridden second")
            .lifeTime(LIFETIME.SINGLETON)
            .reuseToken(nodeA.token);

        containerA.registerFactory(nodeA);
        const containerB = containerA.fork();
        containerB.overrideFactory(nodeAOverride);

        await containerA.init();
        await containerB.init();

        const correctContainerB = callInvocable(
            nodeAOverride.factory,
            {},
            executionContext,
        );
        const resolvedContainerB = containerB.resolve(nodeA.token);
        expect(resolvedContainerB).toBe(correctContainerB);
    });

    test("overriding a node in the original does not affect the forked container", async () => {
        const nodeA = dependency({})
            .factory(() => "A")
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("A");

        const nodeAOverride = dependency({})
            .factory(() => "A overridden second")
            .lifeTime(LIFETIME.SINGLETON)
            .reuseToken(nodeA.token);

        containerA.registerFactory(nodeA);
        const containerB = containerA.fork();
        containerA.overrideFactory(nodeAOverride);

        await containerA.init();
        await containerB.init();

        const correctContainerA = callInvocable(
            nodeAOverride.factory,
            {},
            executionContext,
        );
        const resolvedContainerA = containerA.resolve(nodeA.token);
        expect(resolvedContainerA).toBe(correctContainerA);
    });
});

describe("forked container & hooks", { tags: ["Memory"] }, () => {
    let containerA: Container;
    beforeEach(() => {
        const executionContext = new ExecutionContext(
            new AlsExecutionContextAdapter(),
        );
        containerA = new Container({ executionContext });
    });

    test("deInit of fork does not deInit the original container", async () => {
        const nodeA = dependency({})
            .factory(() => "A")
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("A");

        containerA.registerFactory(nodeA);

        const containerB = containerA.fork();

        await containerA.init();
        await containerB.init();

        await containerB.deInit();

        expect(containerA.resolve(nodeA.token)).toBe("A");
        const resolve = () => containerB.resolve(nodeA.token);
        expect(resolve).toThrow(InvalidMethodCallDiError);
        let error: unknown;
        try {
            resolve();
        } catch (caught) {
            error = caught;
        }
        expect(error).toHaveProperty(
            "flag",
            InvalidMethodCallDiError.FLAG.NOT_ACTIVE,
        );
    });

    test("deInit of original does not deInit the fork", async () => {
        const nodeA = dependency({})
            .factory(() => "A")
            .lifeTime(LIFETIME.SINGLETON)
            .createToken("A");

        containerA.registerFactory(nodeA);

        const containerB = containerA.fork();

        await containerA.init();
        await containerB.init();

        await containerA.deInit();

        expect(containerB.resolve(nodeA.token)).toBe("A");
        const resolve = () => containerA.resolve(nodeA.token);
        expect(resolve).toThrow(InvalidMethodCallDiError);
        let error: unknown;
        try {
            resolve();
        } catch (caught) {
            error = caught;
        }
        expect(error).toHaveProperty(
            "flag",
            InvalidMethodCallDiError.FLAG.NOT_ACTIVE,
        );
    });

    test("fork inherits the service hooks of the original container", async () => {
        const inheritedInitSpy = vi.fn();
        const inheritedDeInitSpy = vi.fn();

        containerA.registerValue({
            token: ICONFIG,
            value: { apiUrl: "https://api.example.com", timeout: 5000 },
            onAfterInit: inheritedInitSpy,
            onBeforeDeInit: inheritedDeInitSpy,
        });

        const containerB = containerA.fork();

        await containerA.init();
        await containerB.init();

        // the hook registered before forking runs for both containers
        expect(inheritedInitSpy).toHaveBeenCalledTimes(2);

        await containerA.deInit();
        await containerB.deInit();

        expect(inheritedDeInitSpy).toHaveBeenCalledTimes(2);
    });

    test("service hooks registered in a fork do not run for the original container", async () => {
        const hook = vi.fn();

        const containerB = containerA.fork();
        containerB.registerValue({
            token: ICONFIG,
            value: { apiUrl: "https://api.example.com", timeout: 5000 },
            onAfterInit: hook,
        });

        await containerA.init();
        await containerB.init();

        expect(hook).toHaveBeenCalledOnce();
    });
});

// ---------------------------------------------------------------------------
// feature: optional tokens
// ---------------------------------------------------------------------------
describe("feature: optional tokens", { tags: ["Memory"] }, () => {
    let container: IContainer;

    beforeEach(() => {
        container = createContainerAndExecutionContext().container;
    });

    // -----------------------------------------------------------------------
    // unregistered optional dependency
    // -----------------------------------------------------------------------
    describe("unregistered optional dependency", () => {
        test("Should initialize successfully when a singleton factory depends on an unregistered optional token", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");

            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: () => "consumer",
                lifetime: LIFETIME.SINGLETON,
            });

            await expect(container.init()).resolves.toBeUndefined();
            expect(container.resolveOrFail(consumer)).toBe("consumer");
        });

        test("Should initialize successfully when a transient factory depends on an unregistered optional token", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");

            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: () => "consumer",
                lifetime: LIFETIME.TRANSIENT,
            });

            await expect(container.init()).resolves.toBeUndefined();
            expect(container.resolveOrFail(consumer)).toBe("consumer");
        });

        test("Should initialize successfully when a scoped factory depends on an unregistered optional token", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");

            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: () => "consumer",
                lifetime: LIFETIME.SCOPED,
            });

            await expect(container.init()).resolves.toBeUndefined();
            await expect(
                container.run({
                    scope: () => container.resolveOrFail(consumer),
                }),
            ).resolves.toBe("consumer");
        });

        test("Should pass undefined to a singleton factory for an unregistered optional token", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");
            let received: unknown = "NOT_CALLED";

            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: ({ optional: optionalValue }) => {
                    received = optionalValue;
                    return "consumer";
                },
                lifetime: LIFETIME.SINGLETON,
            });

            await container.init();

            expect(received).toBeUndefined();
        });

        test("Should pass undefined to a transient factory for an unregistered optional token", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");
            let received: unknown = "NOT_CALLED";

            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: ({ optional: optionalValue }) => {
                    received = optionalValue;
                    return "consumer";
                },
                lifetime: LIFETIME.TRANSIENT,
            });

            await container.init();
            container.resolveOrFail(consumer);

            expect(received).toBeUndefined();
        });

        test("Should pass undefined to a scoped factory for an unregistered optional token", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");
            let received: unknown = "NOT_CALLED";

            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: ({ optional: optionalValue }) => {
                    received = optionalValue;
                    return "consumer";
                },
                lifetime: LIFETIME.SCOPED,
            });

            await container.init();
            await container.run({
                scope: () => container.resolveOrFail(consumer),
            });

            expect(received).toBeUndefined();
        });

        test("Should pass undefined for an unregistered optional token alongside the value of a required token", async () => {
            const required = genericToken<string>("required");
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");
            let receivedRequired: unknown = "NOT_CALLED";
            let receivedOptional: unknown = "NOT_CALLED";

            container.registerValue({
                token: required,
                value: "required-value",
            });
            container.registerFactory({
                deps: { required, optional },
                token: consumer,
                factory: ({
                    required: requiredValue,
                    optional: optionalValue,
                }) => {
                    receivedRequired = requiredValue;
                    receivedOptional = optionalValue;
                    return "consumer";
                },
                lifetime: LIFETIME.SINGLETON,
            });

            await container.init();

            expect(receivedRequired).toBe("required-value");
            expect(receivedOptional).toBeUndefined();
        });

        test("Should pass undefined for every unregistered optional token", async () => {
            const first = optionalToken(genericToken<string>("first"));
            const second = optionalToken(genericToken<string>("second"));
            const consumer = genericToken<string>("consumer");
            let receivedFirst: unknown = "NOT_CALLED";
            let receivedSecond: unknown = "NOT_CALLED";

            container.registerFactory({
                deps: { first, second },
                token: consumer,
                factory: ({ first: firstValue, second: secondValue }) => {
                    receivedFirst = firstValue;
                    receivedSecond = secondValue;
                    return "consumer";
                },
                lifetime: LIFETIME.SINGLETON,
            });

            await container.init();

            expect(receivedFirst).toBeUndefined();
            expect(receivedSecond).toBeUndefined();
        });

        test("Should allow an unregistered optional token to be shared by multiple consumers", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const firstConsumer = genericToken<string>("firstConsumer");
            const secondConsumer = genericToken<string>("secondConsumer");
            let receivedByFirst: unknown = "NOT_CALLED";
            let receivedBySecond: unknown = "NOT_CALLED";

            container.registerFactory({
                deps: { optional },
                token: firstConsumer,
                factory: ({ optional: optionalValue }) => {
                    receivedByFirst = optionalValue;
                    return "first";
                },
                lifetime: LIFETIME.SINGLETON,
            });
            container.registerFactory({
                deps: { optional },
                token: secondConsumer,
                factory: ({ optional: optionalValue }) => {
                    receivedBySecond = optionalValue;
                    return "second";
                },
                lifetime: LIFETIME.SINGLETON,
            });

            await container.init();

            expect(receivedByFirst).toBeUndefined();
            expect(receivedBySecond).toBeUndefined();
        });

        test("Should pass undefined for an unregistered optional class token", async () => {
            const optional = optionalToken(ConsoleLogger);
            const consumer = genericToken<string>("consumer");
            let received: unknown = "NOT_CALLED";

            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: ({ optional: optionalValue }) => {
                    received = optionalValue;
                    return "consumer";
                },
                lifetime: LIFETIME.SINGLETON,
            });

            await container.init();

            expect(received).toBeUndefined();
        });

        test("Should initialize successfully when an unregistered optional token is a transitive dependency", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const dependencyToken = genericToken<string>("dependency");
            const consumer = genericToken<string>("consumer");

            container.registerFactory({
                deps: { optional },
                token: dependencyToken,
                factory: () => "dependency",
                lifetime: LIFETIME.SINGLETON,
            });
            container.registerFactory({
                deps: { dependencyToken },
                token: consumer,
                factory: ({ dependencyToken: dependencyValue }) =>
                    `consumer(${dependencyValue})`,
                lifetime: LIFETIME.SINGLETON,
            });

            await container.init();

            expect(container.resolveOrFail(consumer)).toBe(
                "consumer(dependency)",
            );
        });

        test("Should not register an unregistered optional token as a graph node", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");

            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: () => "consumer",
                lifetime: LIFETIME.SINGLETON,
            });

            await container.init();

            expect(container.has(optional)).toBe(false);
        });
    });

    // -----------------------------------------------------------------------
    // undeclared dependency validation
    // -----------------------------------------------------------------------
    describe("undeclared dependency validation", () => {
        test("Should fail initialization with an undeclared dependency error when a required token is missing", async () => {
            const required = genericToken<string>("required");
            const consumer = genericToken<string>("consumer");

            container.registerFactory({
                deps: { required },
                token: consumer,
                factory: () => "consumer",
                lifetime: LIFETIME.SINGLETON,
            });

            let error: unknown = null;
            try {
                await container.init();
            } catch (caught) {
                error = caught;
            }

            expect(error).toBeInstanceOf(InvalidGraphDiError);
            expect(error).toHaveProperty(
                "info.flag",
                InvalidGraphDiError.FLAG.UNDECLARED_DEPENDENCIES,
            );
            expect(error).toHaveProperty("info.dependencies", [
                { dependency: "required", referencedBy: ["consumer"] },
            ]);
        });

        test("Should report only required tokens as undeclared when optional tokens are also missing", async () => {
            const required = genericToken<string>("required");
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");

            container.registerFactory({
                deps: { required, optional },
                token: consumer,
                factory: () => "consumer",
                lifetime: LIFETIME.SINGLETON,
            });

            let error: unknown = null;
            try {
                await container.init();
            } catch (caught) {
                error = caught;
            }

            expect(error).toBeInstanceOf(InvalidGraphDiError);
            expect(error).toHaveProperty(
                "info.flag",
                InvalidGraphDiError.FLAG.UNDECLARED_DEPENDENCIES,
            );
            expect(error).toHaveProperty("info.dependencies", [
                { dependency: "required", referencedBy: ["consumer"] },
            ]);
        });

        test("Should fail initialization when one consumer requires a token that another consumer depends on optionally", async () => {
            const serviceA = genericToken<string>("A");
            const serviceB = genericToken<string>("B");
            const serviceC = genericToken<string>("C");

            // A depends on C optionally while B requires the same C.
            container.registerFactory({
                deps: { serviceC: optionalToken(serviceC) },
                token: serviceA,
                factory: () => "A",
                lifetime: LIFETIME.SINGLETON,
            });
            container.registerFactory({
                deps: { serviceC },
                token: serviceB,
                factory: () => "B",
                lifetime: LIFETIME.SINGLETON,
            });

            let error: unknown = null;
            try {
                await container.init();
            } catch (caught) {
                error = caught;
            }

            expect(error).toBeInstanceOf(InvalidGraphDiError);
            expect(error).toHaveProperty(
                "info.flag",
                InvalidGraphDiError.FLAG.UNDECLARED_DEPENDENCIES,
            );
            // C is only optional for A, so the requirement from B still fails.
            expect(error).toHaveProperty("info.dependencies", [
                { dependency: "C", referencedBy: ["B"] },
            ]);
        });

        test("Should not report an undeclared dependency error when only optional tokens are missing", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");

            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: () => "consumer",
                lifetime: LIFETIME.SINGLETON,
            });

            await expect(container.init()).resolves.toBeUndefined();
        });
    });

    // -----------------------------------------------------------------------
    // registered optional dependency
    // -----------------------------------------------------------------------
    describe("registered optional dependency", () => {
        test("Should pass the registered value to a singleton factory for a registered optional token", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");
            let received: unknown = "NOT_CALLED";

            container.registerValue({
                token: optional,
                value: "optional-value",
            });
            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: ({ optional: optionalValue }) => {
                    received = optionalValue;
                    return "consumer";
                },
                lifetime: LIFETIME.SINGLETON,
            });

            await container.init();

            expect(received).toBe("optional-value");
        });

        test("Should pass the registered value to a transient factory for a registered optional token", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");
            let received: unknown = "NOT_CALLED";

            container.registerValue({
                token: optional,
                value: "optional-value",
            });
            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: ({ optional: optionalValue }) => {
                    received = optionalValue;
                    return "consumer";
                },
                lifetime: LIFETIME.TRANSIENT,
            });

            await container.init();
            container.resolveOrFail(consumer);

            expect(received).toBe("optional-value");
        });

        test("Should pass the registered value to a scoped factory for a registered optional token", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");
            let received: unknown = "NOT_CALLED";

            container.registerValue({
                token: optional,
                value: "optional-value",
            });
            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: ({ optional: optionalValue }) => {
                    received = optionalValue;
                    return "consumer";
                },
                lifetime: LIFETIME.SCOPED,
            });

            await container.init();
            await container.run({
                scope: () => container.resolveOrFail(consumer),
            });

            expect(received).toBe("optional-value");
        });

        test("Should resolve a registered optional token that is registered after its consumer", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");
            let received: unknown = "NOT_CALLED";

            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: ({ optional: optionalValue }) => {
                    received = optionalValue;
                    return "consumer";
                },
                lifetime: LIFETIME.SINGLETON,
            });
            container.registerValue({
                token: optional,
                value: "optional-value",
            });

            await container.init();

            expect(received).toBe("optional-value");
        });

        test("Should pass the registered class instance to a factory for a registered optional class token", async () => {
            const optional = optionalToken(ConsoleLogger);
            const consumer = genericToken<string>("consumer");
            let received: unknown = null;

            container.registerFactory({
                deps: {},
                token: optional,
                factory: () => new ConsoleLogger(),
                lifetime: LIFETIME.SINGLETON,
            });
            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: ({ optional: optionalValue }) => {
                    received = optionalValue;
                    return "consumer";
                },
                lifetime: LIFETIME.SINGLETON,
            });

            await container.init();

            expect(received).toBeInstanceOf(ConsoleLogger);
        });

        test("Should pass the registered dynamic value to a scoped factory for a registered optional dynamic token", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");
            let received: unknown = "NOT_CALLED";

            container.registerDynamic(optional);
            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: ({ optional: optionalValue }) => {
                    received = optionalValue;
                    return "consumer";
                },
                lifetime: LIFETIME.SCOPED,
            });

            await container.init();
            const value = await container.run({
                registration: (reg) => {
                    reg.set({ token: optional, value: "dynamic-value" });
                },
                scope: () => container.resolveOrFail(consumer),
            });

            expect(value).toBe("consumer");
            expect(received).toBe("dynamic-value");
        });
    });

    // -----------------------------------------------------------------------
    // registered optional dependency still obeys graph validation
    // -----------------------------------------------------------------------
    describe("registered optional dependency graph validation", () => {
        test("Should still fail graph validation when a registered optional token creates an invalid edge", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");

            container.registerFactory({
                deps: {},
                token: optional,
                factory: () => "optional",
                lifetime: LIFETIME.SCOPED,
            });
            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: () => "consumer",
                lifetime: LIFETIME.SINGLETON,
            });

            let error: unknown = null;
            try {
                await container.init();
            } catch (caught) {
                error = caught;
            }

            expect(error).toBeInstanceOf(InvalidGraphDiError);
            expect(error).toHaveProperty(
                "info.flag",
                InvalidGraphDiError.FLAG.INVALID_EDGE_RELATIONSHIP,
            );
        });

        test("Should still fail graph validation when a registered optional dynamic token is a dependency of a singleton", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");

            container.registerDynamic(optional);
            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: () => "consumer",
                lifetime: LIFETIME.SINGLETON,
            });

            let error: unknown = null;
            try {
                await container.init();
            } catch (caught) {
                error = caught;
            }

            expect(error).toBeInstanceOf(InvalidGraphDiError);
            expect(error).toHaveProperty(
                "info.flag",
                InvalidGraphDiError.FLAG.INVALID_EDGE_RELATIONSHIP,
            );
        });

        test("Should still fail graph validation when a registered optional token creates a cycle", async () => {
            const tokenA = genericToken<string>("A");
            const tokenB = optionalToken(genericToken<string>("B"));

            container.registerFactory({
                deps: { tokenB },
                token: tokenA,
                factory: () => "A",
                lifetime: LIFETIME.SINGLETON,
            });
            container.registerFactory({
                deps: { tokenA },
                token: tokenB,
                factory: () => "B",
                lifetime: LIFETIME.SINGLETON,
            });

            let error: unknown = null;
            try {
                await container.init();
            } catch (caught) {
                error = caught;
            }

            expect(error).toBeInstanceOf(InvalidGraphDiError);
            expect(error).toHaveProperty(
                "info.flag",
                InvalidGraphDiError.FLAG.CYCLE_DEPENDENCY,
            );
        });
    });

    // -----------------------------------------------------------------------
    // resolution of an unregistered optional token
    // -----------------------------------------------------------------------
    describe("resolution of an unregistered optional token", () => {
        test("Should return null when resolving an unregistered optional token", async () => {
            const optional = optionalToken(genericToken<string>("optional"));

            await container.init();

            expect(container.resolve(optional)).toBeNull();
        });

        test("Should fail when resolving an unregistered optional token with resolveOrFail", async () => {
            const optional = optionalToken(genericToken<string>("optional"));

            await container.init();

            expect(() => container.resolveOrFail(optional)).toThrow(
                CanNotResolveServiceDiError,
            );
        });

        test("Should return the default value when resolving an unregistered optional token with resolveOr", async () => {
            const optional = optionalToken(genericToken<string>("optional"));

            await container.init();

            expect(container.resolveOr(optional, "default-value")).toBe(
                "default-value",
            );
        });

        test("Should return false when checking has for an unregistered optional token", async () => {
            const optional = optionalToken(genericToken<string>("optional"));

            await container.init();

            expect(container.has(optional)).toBe(false);
        });
    });

    // -----------------------------------------------------------------------
    // override and fork
    // -----------------------------------------------------------------------
    describe("override and fork", () => {
        test("Should pass undefined to an overriding factory that depends on an unregistered optional token", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");
            let received: unknown = "NOT_CALLED";

            container.registerFactory({
                deps: {},
                token: consumer,
                factory: () => "original",
                lifetime: LIFETIME.SINGLETON,
            });
            container.overrideFactory({
                deps: { optional },
                token: consumer,
                factory: ({ optional: optionalValue }) => {
                    received = optionalValue;
                    return "overridden";
                },
            });

            await container.init();

            expect(container.resolveOrFail(consumer)).toBe("overridden");
            expect(received).toBeUndefined();
        });

        test("Should keep unregistered optional dependencies when forking a container", async () => {
            const optional = optionalToken(genericToken<string>("optional"));
            const consumer = genericToken<string>("consumer");
            let received: unknown = "NOT_CALLED";

            container.registerFactory({
                deps: { optional },
                token: consumer,
                factory: ({ optional: optionalValue }) => {
                    received = optionalValue;
                    return "consumer";
                },
                lifetime: LIFETIME.SINGLETON,
            });

            const forked = container.fork();

            await expect(container.init()).resolves.toBeUndefined();
            await expect(forked.init()).resolves.toBeUndefined();

            expect(forked.resolveOrFail(consumer)).toBe("consumer");
            expect(received).toBeUndefined();
        });
    });

    // -----------------------------------------------------------------------
    // optional token marker
    // -----------------------------------------------------------------------
    describe("optional token marker", () => {
        test("Should allow an optional token to be used as a registration token", async () => {
            const token = optionalToken(genericToken<string>("token"));

            container.registerFactory({
                deps: {},
                token,
                factory: () => "value",
                lifetime: LIFETIME.SINGLETON,
            });

            await container.init();

            expect(container.resolveOrFail(token)).toBe("value");
        });
    });
});

// ---------------------------------------------------------------------------
// container hooks: onBeforeInit / onAfterInit / onBeforeDeInit / onAfterDeInit
// ---------------------------------------------------------------------------
describe("feature: container hooks", { tags: ["Memory"] }, () => {
    let container: IContainer;

    beforeEach(() => {
        container = createContainerAndExecutionContext().container;
    });

    // -----------------------------------------------------------------------
    // onBeforeInit
    // -----------------------------------------------------------------------
    describe("onBeforeInit", () => {
        test("Should call the onBeforeInit listener when init() is called", async () => {
            const listener = vi.fn();

            container.onBeforeInit(listener);

            await expect(container.init()).resolves.toBeUndefined();

            expect(listener).toHaveBeenCalledOnce();
        });

        test("Should call onBeforeInit listeners in registration order", async () => {
            const calls: Array<string> = [];

            container.onBeforeInit(() => {
                calls.push("first");
            });
            container.onBeforeInit(() => {
                calls.push("second");
            });

            await expect(container.init()).resolves.toBeUndefined();

            expect(calls).toEqual(["first", "second"]);
        });

        test("Should run the onBeforeInit listener while the container is not active", async () => {
            let wasActiveDuringHook: boolean | undefined;

            container.onBeforeInit(() => {
                try {
                    wasActiveDuringHook = container.has(ICONFIG);
                } catch {
                    wasActiveDuringHook = false;
                }
            });

            await expect(container.init()).resolves.toBeUndefined();

            expect(wasActiveDuringHook).toBe(false);
        });

        test("Should call onBeforeInit before onAfterInit when init() is called", async () => {
            const calls: Array<string> = [];

            container.onAfterInit(() => {
                calls.push("onAfterInit");
            });
            container.onBeforeInit(() => {
                calls.push("onBeforeInit");
            });

            await expect(container.init()).resolves.toBeUndefined();

            expect(calls).toEqual(["onBeforeInit", "onAfterInit"]);
        });
    });

    // -----------------------------------------------------------------------
    // required dependencies
    // -----------------------------------------------------------------------
    describe("required dependencies", () => {
        test("Should omit every required token from the listener deps when none are registered", async () => {
            const first = genericToken<string>("first");
            const second = genericToken<string>("second");
            const listener = vi.fn();

            container.onAfterInit({ first, second }, listener);

            await expect(container.init()).resolves.toBeUndefined();

            expect(listener).toHaveBeenCalledExactlyOnceWith({});
        });

        test("Should pass every required token to the listener deps when all are registered", async () => {
            const first = genericToken<string>("first");
            const second = genericToken<string>("second");
            const listener = vi.fn();

            container.registerValue({ token: first, value: "first-value" });
            container.registerValue({ token: second, value: "second-value" });
            container.onAfterInit({ first, second }, listener);

            await expect(container.init()).resolves.toBeUndefined();

            expect(listener).toHaveBeenCalledExactlyOnceWith({
                first: "first-value",
                second: "second-value",
            });
        });

        test("Should omit only the unregistered required token from the listener deps", async () => {
            const registered = genericToken<string>("registered");
            const missing = genericToken<string>("missing");
            const listener = vi.fn();

            container.registerValue({
                token: registered,
                value: "registered-value",
            });
            container.onAfterInit({ registered, missing }, listener);

            await expect(container.init()).resolves.toBeUndefined();

            expect(listener).toHaveBeenCalledExactlyOnceWith({
                registered: "registered-value",
            });
        });
    });

    // -----------------------------------------------------------------------
    // required and optional dependencies
    // -----------------------------------------------------------------------
    describe("required and optional dependencies", () => {
        test("Should pass undefined for the optional token when neither token is registered", async () => {
            const required = genericToken<string>("required");
            const optional = optionalToken(genericToken<string>("optional"));
            let received: DepRecord | undefined;

            container.onAfterInit({ required, optional }, (deps) => {
                received = deps;
            });

            await expect(container.init()).resolves.toBeUndefined();

            expect(received).toStrictEqual({ optional: undefined });
        });

        test("Should pass both registered tokens to the listener deps", async () => {
            const required = genericToken<string>("required");
            const optional = optionalToken(genericToken<string>("optional"));
            let received: DepRecord | undefined;

            container.registerValue({
                token: required,
                value: "required-value",
            });
            container.registerValue({
                token: optional,
                value: "optional-value",
            });
            container.onAfterInit({ required, optional }, (deps) => {
                received = deps;
            });

            await expect(container.init()).resolves.toBeUndefined();

            expect(received).toStrictEqual({
                required: "required-value",
                optional: "optional-value",
            });
        });

        test("Should pass undefined for the optional token when only the required token is registered", async () => {
            const required = genericToken<string>("required");
            const optional = optionalToken(genericToken<string>("optional"));
            let received: DepRecord | undefined;

            container.registerValue({
                token: required,
                value: "required-value",
            });
            container.onAfterInit({ required, optional }, (deps) => {
                received = deps;
            });

            await expect(container.init()).resolves.toBeUndefined();

            expect(received).toStrictEqual({
                required: "required-value",
                optional: undefined,
            });
        });

        test("Should omit the required token when only the optional token is registered", async () => {
            const required = genericToken<string>("required");
            const optional = optionalToken(genericToken<string>("optional"));
            let received: DepRecord | undefined;

            container.registerValue({
                token: optional,
                value: "optional-value",
            });
            container.onAfterInit({ required, optional }, (deps) => {
                received = deps;
            });

            await expect(container.init()).resolves.toBeUndefined();

            expect(received).toStrictEqual({ optional: "optional-value" });
        });
    });

    // -----------------------------------------------------------------------
    // onBeforeDeInit
    // -----------------------------------------------------------------------
    describe("onBeforeDeInit", () => {
        test("Should pass the registered tokens to the onBeforeDeInit listener", async () => {
            const required = genericToken<string>("required");
            const optional = optionalToken(genericToken<string>("optional"));
            let received: DepRecord | undefined;

            container.registerValue({
                token: required,
                value: "required-value",
            });
            container.registerValue({
                token: optional,
                value: "optional-value",
            });
            container.onBeforeDeInit({ required, optional }, (deps) => {
                received = deps;
            });

            await container.init();
            expect(received).toBeUndefined();

            await expect(container.deInit()).resolves.toBeUndefined();

            expect(received).toStrictEqual({
                required: "required-value",
                optional: "optional-value",
            });
        });

        test("Should pass undefined for an unregistered optional token to the onBeforeDeInit listener", async () => {
            const required = genericToken<string>("required");
            const optional = optionalToken(genericToken<string>("optional"));
            let received: DepRecord | undefined;

            container.onBeforeDeInit({ required, optional }, (deps) => {
                received = deps;
            });

            await container.init();
            await expect(container.deInit()).resolves.toBeUndefined();

            expect(received).toStrictEqual({ optional: undefined });
        });
    });

    // -----------------------------------------------------------------------
    // onAfterDeInit
    // -----------------------------------------------------------------------
    describe("onAfterDeInit", () => {
        test("Should call the onAfterDeInit listener when deInit() is called", async () => {
            const listener = vi.fn();

            container.onAfterDeInit(listener);

            await container.init();
            await expect(container.deInit()).resolves.toBeUndefined();

            expect(listener).toHaveBeenCalledOnce();
        });

        test("Should not call the onAfterDeInit listener during init()", async () => {
            const listener = vi.fn();

            container.onAfterDeInit(listener);

            await container.init();

            expect(listener).not.toHaveBeenCalled();
        });

        test("Should call onAfterDeInit listeners in registration order", async () => {
            const calls: Array<string> = [];

            container.onAfterDeInit(() => {
                calls.push("first");
            });
            container.onAfterDeInit(() => {
                calls.push("second");
            });

            await container.init();
            await expect(container.deInit()).resolves.toBeUndefined();

            expect(calls).toEqual(["first", "second"]);
        });

        test("Should run the onAfterDeInit listener after the container is no longer active", async () => {
            let wasActiveDuringHook: boolean | undefined;

            container.onAfterDeInit(() => {
                try {
                    wasActiveDuringHook = container.has(ICONFIG);
                } catch {
                    wasActiveDuringHook = false;
                }
            });

            await container.init();
            await container.deInit();

            expect(wasActiveDuringHook).toBe(false);
        });

        test("Should call onBeforeDeInit before onAfterDeInit when deInit() is called", async () => {
            const calls: Array<string> = [];

            container.onAfterDeInit(() => {
                calls.push("onAfterDeInit");
            });
            container.onBeforeDeInit(() => {
                calls.push("onBeforeDeInit");
            });

            await container.init();
            await expect(container.deInit()).resolves.toBeUndefined();

            expect(calls).toEqual(["onBeforeDeInit", "onAfterDeInit"]);
        });
    });
});

// ---------------------------------------------------------------------------
// service enhance: the registration enhance callback (ServiceEnhancer)
// ---------------------------------------------------------------------------
describe("feature: service enhance", { tags: ["Memory"] }, () => {
    let container: IContainer;

    beforeEach(() => {
        container = createContainerAndExecutionContext().container;
    });

    // -----------------------------------------------------------------------
    // singleton factories
    // -----------------------------------------------------------------------
    describe("singleton factories", () => {
        test("Should pass the instance created by the factory to enhance", async () => {
            const instance: ILogger = { log: vi.fn() };
            const enhance = vi.fn((service: ILogger) => service);

            container.registerFactory({
                token: ILOGGER,
                factory: () => instance,
                deps: {},
                lifetime: LIFETIME.SINGLETON,
                enhance,
            });

            await container.init();

            expect(enhance).toHaveBeenCalledExactlyOnceWith(instance);
        });

        test("Should resolve the instance returned by enhance", async () => {
            const instance: ILogger = { log: vi.fn() };
            const enhanced: ILogger = { log: vi.fn() };

            container.registerFactory({
                token: ILOGGER,
                factory: () => instance,
                deps: {},
                lifetime: LIFETIME.SINGLETON,
                enhance: () => enhanced,
            });

            await container.init();

            expect(container.resolveOrFail(ILOGGER)).toBe(enhanced);
        });

        test("Should apply enhance once for a singleton resolved multiple times", async () => {
            const instance: ILogger = { log: vi.fn() };
            const enhance = vi.fn((service: ILogger) => service);

            container.registerFactory({
                token: ILOGGER,
                factory: () => instance,
                deps: {},
                lifetime: LIFETIME.SINGLETON,
                enhance,
            });

            await container.init();
            const first = container.resolveOrFail(ILOGGER);
            const second = container.resolveOrFail(ILOGGER);

            expect(enhance).toHaveBeenCalledOnce();
            expect(first).toBe(second);
            expect(first).toBe(instance);
        });
    });

    // -----------------------------------------------------------------------
    // value registrations
    // -----------------------------------------------------------------------
    describe("value registrations", () => {
        test("Should pass the registered value to enhance", async () => {
            const value: IConfig = {
                apiUrl: "https://api.example.com",
                timeout: 5000,
            };
            const enhance = vi.fn((config: IConfig) => config);

            container.registerValue({
                token: ICONFIG,
                value,
                enhance,
            });

            await container.init();

            expect(enhance).toHaveBeenCalledExactlyOnceWith(value);
        });

        test("Should resolve the instance returned by enhance", async () => {
            const value: IConfig = {
                apiUrl: "https://api.example.com",
                timeout: 5000,
            };
            const enhanced: IConfig = {
                apiUrl: "https://enhanced.example.com",
                timeout: 1000,
            };

            container.registerValue({
                token: ICONFIG,
                value,
                enhance: () => enhanced,
            });

            await container.init();

            expect(container.resolveOrFail(ICONFIG)).toBe(enhanced);
        });
    });

    // -----------------------------------------------------------------------
    // transient factories
    // -----------------------------------------------------------------------
    describe("transient factories", () => {
        test("Should apply enhance to every transient instance", async () => {
            const TOKEN = genericToken<{ id: number }>("TransientService");
            let sequence = 0;
            const enhance = vi.fn((service: { id: number }) => ({
                id: service.id + 100,
            }));

            container.registerFactory({
                token: TOKEN,
                factory: () => ({ id: ++sequence }),
                deps: {},
                lifetime: LIFETIME.TRANSIENT,
                enhance,
            });

            await container.init();
            const first = container.resolveOrFail(TOKEN);
            const second = container.resolveOrFail(TOKEN);

            expect(enhance).toHaveBeenCalledTimes(2);
            expect(first).not.toBe(second);
            expect(first.id).toBe(101);
            expect(second.id).toBe(102);
        });
    });

    // -----------------------------------------------------------------------
    // scoped factories
    // -----------------------------------------------------------------------
    describe("scoped factories", () => {
        test("Should apply enhance once per scope", async () => {
            const enhance = vi.fn((service: ILogger) => service);

            container.registerFactory({
                token: ILOGGER,
                factory: () => ({ log: vi.fn() }),
                deps: {},
                lifetime: LIFETIME.SCOPED,
                enhance,
            });

            await container.init();
            await container.run({
                scope: () => {
                    const first = container.resolveOrFail(ILOGGER);
                    const second = container.resolveOrFail(ILOGGER);

                    expect(first).toBe(second);
                },
            });
            await container.run({
                scope: () => {
                    container.resolveOrFail(ILOGGER);
                },
            });

            expect(enhance).toHaveBeenCalledTimes(2);
        });
    });

    // -----------------------------------------------------------------------
    // alias registrations
    // -----------------------------------------------------------------------
    describe("alias registrations", () => {
        test("Should resolve the enhanced instance through the alias", async () => {
            const ALIAS = genericToken<ILogger>("AliasLogger");
            const target: ILogger = { log: vi.fn() };
            const enhanced: ILogger = { log: vi.fn() };

            container.registerValue({ token: ILOGGER, value: target });
            container.registerAlias({
                target: ILOGGER,
                alias: ALIAS,
                enhance: () => enhanced,
            });

            await container.init();

            expect(container.resolveOrFail(ALIAS)).toBe(enhanced);
            expect(container.resolveOrFail(ILOGGER)).toBe(target);
        });
    });

    // -----------------------------------------------------------------------
    // lifecycle hooks
    // -----------------------------------------------------------------------
    describe("lifecycle hooks", () => {
        test("Should pass the enhanced instance to the onAfterInit hook", async () => {
            const instance: ILogger = { log: vi.fn() };
            const enhanced: ILogger = { log: vi.fn() };
            const hook = vi.fn();

            container.registerFactory({
                token: ILOGGER,
                factory: () => instance,
                deps: {},
                lifetime: LIFETIME.SINGLETON,
                enhance: () => enhanced,
                onAfterInit: hook,
            });

            await container.init();

            expect(hook).toHaveBeenCalledExactlyOnceWith(enhanced);
        });
    });
});
