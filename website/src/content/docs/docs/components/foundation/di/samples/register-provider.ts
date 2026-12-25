import { container } from "./container.js";
import { Database } from "./database.js";
import { FileLog, Log } from "./log.js";
import { UserProvider } from "./user-provider.js";

import type { IServiceRegister } from "eridu-tech/di/contracts";

// A plain function that groups related registrations
function registerLogging(register: IServiceRegister): void {
    register.registerFactory({
        label: "Log",
        factory: () => new Log(),
        deps: {},
    });

    register.registerFactory({
        label: "FileLog",
        factory: () => new FileLog(),
        deps: {},
    });
}

function registerDatabase(register: IServiceRegister): void {
    const databaseToken = register.registerFactory({
        label: "Database",
        factory: () => new Database(),
        deps: {},
    });

    register.registerFactory({
        label: "UserProvider",
        factory: ({ db }) => new UserProvider(db),
        deps: { db: databaseToken },
    });
}

// The container implements IServiceRegister, so pass it directly
registerLogging(container);
registerDatabase(container);
