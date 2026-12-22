import { spawnSync } from "node:child_process";

const result = spawnSync("astro", ["build"], {
    stdio: "inherit",
    shell: true,
    env: { ...process.env, CHECK_LINKS: "true" },
});

process.exit(result.status ?? 1);
