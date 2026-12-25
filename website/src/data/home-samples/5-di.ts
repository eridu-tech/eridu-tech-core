import { diToken } from "eridu-tech/di/contracts";
import { withPlugin } from "eridu-tech/middleware";

import { UserController } from "./2-controller.js";
import { UserService } from "./3-service.js";
import { enhanceUserService } from "./4-aop.js";
import { container } from "./eridu/container.js";

import type { Tables } from "./tables.js";
import type { ITransactionConnection } from "eridu-tech/transaction-context/contracts";
import type { Kysely } from "kysely";

const transactionConnection =
    diToken<ITransactionConnection<Kysely<Tables>>>("transactionConnection");

export const userServiceToken = container.registerFactory({
    label: "UserService",
    factory: (deps) => {
        return withPlugin(new UserService(deps.transactionConnection), enhanceUserService);
    },
    deps: {
        transactionConnection,
    },
});

export const userControllerToken = container.registerFactory({
    label: "UserController",
    factory: (deps) => {
        return new UserController(deps.userService);
    },
    deps: {
        userService: userServiceToken,
    },
});
