import { Container } from "eridu-tech/di";
import { EagerContainerAdapter } from "eridu-tech/di/eager-container-adapter";

export const container = new Container({
    adapter: new EagerContainerAdapter(),
});
