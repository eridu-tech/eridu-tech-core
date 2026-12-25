import { executionContextProvider } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";

import { container } from "./container.js";

export const { executionContext } = container.registerProvider(
    executionContextProvider({
        adapter: new AlsExecutionContextAdapter(),
    }),
);
