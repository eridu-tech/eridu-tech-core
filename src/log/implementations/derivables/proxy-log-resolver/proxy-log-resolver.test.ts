import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/execution-context/execution-context.js";
import { LOG_LEVEL } from "@/log/contracts/_module-exports.js";
import { LogResolver } from "@/log/implementations/derivables/log-resolver/log-resolver.js";
import { ProxyLogResolver } from "@/log/implementations/derivables/proxy-log-resolver/proxy-log-resolver.js";
import { NoOpLogTransport } from "@/log/implementations/transports/no-op-log-transport/_module-exports.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

type Transports = "transport1" | "transport2";

describe(
    "class: ProxyLogResolver",
    { tags: ["Derivables", "Implementations", "Log"] },
    () => {
        afterEach(() => {
            vi.restoreAllMocks();
            vi.clearAllMocks();
        });

        let executionContext: ExecutionContext;
        let transport1: NoOpLogTransport;
        let transport2: NoOpLogTransport;
        let proxyLogResolver: ProxyLogResolver<Transports>;

        beforeEach(async () => {
            executionContext = new ExecutionContext({
                adapter: new AlsExecutionContextAdapter(),
            });
            transport1 = new NoOpLogTransport();
            transport2 = new NoOpLogTransport();

            const container = new Container({
                adapter: new EagerContainerAdapter(),
            });
            const token = container.registerFactory({
                label: "logResolver",
                factory: () => {
                    return new LogResolver<Transports>({
                        transports: {
                            transport1,
                            transport2,
                        },
                        defaultTransport: "transport1",
                        executionContext,
                    });
                },
                onAfterInit: (resolver) => {
                    resolver.init();
                },
                deps: {},
            });
            proxyLogResolver = new ProxyLogResolver<Transports>({
                get: () => {
                    return container.resolveOrFail(token);
                },
            });

            await container.init();
        });

        test("Should delegate every level method to the default transport:", () => {
            const logSpy = vi.spyOn(transport1, "log");

            proxyLogResolver.debug(["a"]);
            proxyLogResolver.verbose(["b"]);
            proxyLogResolver.info(["c"]);
            proxyLogResolver.warn(["d"]);
            proxyLogResolver.error(["e"]);
            proxyLogResolver.fatal(["f"]);

            const levels = logSpy.mock.calls.map(([data]) => {
                return data.level;
            });
            expect(levels).toStrictEqual([
                LOG_LEVEL.DEBUG,
                LOG_LEVEL.VERBOSE,
                LOG_LEVEL.INFO,
                LOG_LEVEL.WARN,
                LOG_LEVEL.ERROR,
                LOG_LEVEL.FATAL,
            ]);
        });

        test("Should use the selected transport:", () => {
            const log1 = vi.spyOn(transport1, "log");
            const log2 = vi.spyOn(transport2, "log");

            proxyLogResolver.use("transport2").info(["hello"]);

            expect(log2).toHaveBeenCalledExactlyOnceWith(
                expect.objectContaining({ messages: ["hello"] }),
            );
            expect(log1).not.toHaveBeenCalled();
        });

        test("Should delegate run and return its value:", () => {
            expect(proxyLogResolver.run(() => 42)).toBe(42);
        });

        test("Should attach the span of the run scope:", () => {
            const logSpy = vi.spyOn(transport1, "log");

            proxyLogResolver.run(
                () => {
                    proxyLogResolver.info(["inside"]);
                },
                { span: "db" },
            );

            expect(logSpy).toHaveBeenCalledExactlyOnceWith(
                expect.objectContaining({
                    messages: ["inside"],
                    spans: { db: expect.any(TimeSpan) as TimeSpan },
                }),
            );
        });

        test("Should attach the metadata of the run scope:", () => {
            const logSpy = vi.spyOn(transport1, "log");

            proxyLogResolver.run(
                () => {
                    proxyLogResolver.info(["inside"]);
                },
                { metadata: { requestId: "r1" } },
            );

            expect(logSpy).toHaveBeenCalledExactlyOnceWith(
                expect.objectContaining({
                    messages: ["inside"],
                    metadata: { requestId: "r1" },
                }),
            );
        });

        test("Should attach the group of the run scope:", () => {
            const logSpy = vi.spyOn(transport1, "log");

            proxyLogResolver.run(
                () => {
                    proxyLogResolver.info(["inside"]);
                },
                { group: "auth" },
            );

            expect(logSpy).toHaveBeenCalledExactlyOnceWith(
                expect.objectContaining({
                    messages: ["inside"],
                    group: "auth",
                }),
            );
        });

        test("Should not attach the span to entries logged after the run returns:", () => {
            const logSpy = vi.spyOn(transport1, "log");

            proxyLogResolver.run(() => {}, { span: "db" });
            proxyLogResolver.info(["after"]);

            expect(logSpy).toHaveBeenCalledExactlyOnceWith(
                expect.objectContaining({
                    messages: ["after"],
                    spans: undefined,
                }),
            );
        });

        test("Should forward the extra info of the entry:", () => {
            const logSpy = vi.spyOn(transport1, "log");

            proxyLogResolver.info(["inside"], {
                group: "auth",
                metadata: { userId: "42" },
            });

            expect(logSpy).toHaveBeenCalledExactlyOnceWith(
                expect.objectContaining({
                    messages: ["inside"],
                    group: "auth",
                    metadata: { userId: "42" },
                }),
            );
        });

        test("Should forward the error details of a failure level:", () => {
            const logSpy = vi.spyOn(transport1, "log");
            const error = new Error("timeout");

            proxyLogResolver.error(["failed"], { error });

            expect(logSpy).toHaveBeenCalledExactlyOnceWith(
                expect.objectContaining({
                    messages: ["failed"],
                    error,
                }),
            );
        });

        test("Should delegate putMetadata with both forms:", () => {
            const logSpy = vi.spyOn(transport1, "log");

            executionContext.run(() => {
                proxyLogResolver.putMetadata({ requestId: "r1" });
                proxyLogResolver.putMetadata("userId", "u1");
                proxyLogResolver.info(["inside"]);
            });

            expect(logSpy).toHaveBeenCalledExactlyOnceWith(
                expect.objectContaining({
                    messages: ["inside"],
                    metadata: { requestId: "r1", userId: "u1" },
                }),
            );
        });
    },
);
