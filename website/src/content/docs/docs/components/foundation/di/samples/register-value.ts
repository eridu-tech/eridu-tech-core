import { container } from "./container.js";

import type { AppConfig } from "./app-config.js";

export const CONFIG = container.registerValue({
    label: "AppConfig",
    value: {
        apiUrl: "https://api.example.com",
        timeout: 5000,
    } satisfies AppConfig,
});
