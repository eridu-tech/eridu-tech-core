import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/impl/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/impl/core/execution-context/execution-context.js";
import { LOG_LEVEL } from "@/log/contracts/_module-exports.js";
import { LogResolver } from "@/log/impl/core/log-resolver/log.resolver.js";
import { ProxyLogResolver } from "@/log/impl/core/proxy-log-resolver/proxy-log.resolver.js";
import { NoOpLogAdapter } from "@/log/impl/adapters/no-op-log-adapter/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

type Adapters = "adapter1" | "adapter2";

describe("class: ProxyLogResolver", { tags: ["Derivables", "Implementations", "Log"] }, () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.clearAllMocks();
    });

    let executionContext: ExecutionContext;
    let adapter1: NoOpLogAdapter;
    let adapter2: NoOpLogAdapter;
    let proxyLogResolver: ProxyLogResolver<Adapters>;

    beforeEach(async () => {
        executionContext = new ExecutionContext({
            adapter: new AlsExecutionContextAdapter(),
        });
        adapter1 = new NoOpLogAdapter();
        adapter2 = new NoOpLogAdapter();

        const container = new Container({
            adapter: new EagerContainerAdapter(),
        });
        const token = container.registerFactory({
            label: "logResolver",
            factory: () => {
                return new LogResolver<Adapters>({
                    adapters: {
                        adapter1,
                        adapter2,
                    },
                    defaultAdapter: "adapter1",
                    executionContext,
                });
            },
            onAfterInit: (resolver) => {
                resolver.init();
            },
            deps: {},
        });
        proxyLogResolver = new ProxyLogResolver<Adapters>({
            get: () => {
                return container.resolveOrFail(token);
            },
        });

        await container.init();
    });

    test("Should delegate every level method to the default adapter:", () => {
        const logSpy = vi.spyOn(adapter1, "log");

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

    test("Should use the selected adapter:", () => {
        const log1 = vi.spyOn(adapter1, "log");
        const log2 = vi.spyOn(adapter2, "log");

        proxyLogResolver.use("adapter2").info(["hello"]);

        expect(log2).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ messages: ["hello"] }),
        );
        expect(log1).not.toHaveBeenCalled();
    });

    test("Should delegate run and return its value:", () => {
        expect(proxyLogResolver.run(() => 42)).toBe(42);
    });

    test("Should attach the span of the run scope:", () => {
        const logSpy = vi.spyOn(adapter1, "log");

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
        const logSpy = vi.spyOn(adapter1, "log");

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
        const logSpy = vi.spyOn(adapter1, "log");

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
        const logSpy = vi.spyOn(adapter1, "log");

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
        const logSpy = vi.spyOn(adapter1, "log");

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
        const logSpy = vi.spyOn(adapter1, "log");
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
        const logSpy = vi.spyOn(adapter1, "log");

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
});
