import { memorySemaphoreProvider } from "eridu-tech/semaphore/memory-semaphore-adapter";

import { container } from "./container.js";

export const { memorySemaphore } = container.registerProvider(memorySemaphoreProvider());
