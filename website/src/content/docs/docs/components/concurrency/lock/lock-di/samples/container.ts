import { Container } from "eridu-tech/di";
import { EagerContainerAdapter } from "eridu-tech/di/eager-container-adapter";
import { executionContextProvider } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";

export const container = new Container({ adapter: new EagerContainerAdapter() });

export const { executionContext } = container.registerProvider(
    executionContextProvider({
        adapter: new AlsExecutionContextAdapter(),
    }),
);
