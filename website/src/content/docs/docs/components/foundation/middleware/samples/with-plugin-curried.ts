import { withPlugin } from "eridu-tech/middleware";

import { loggingPlugin, UserService } from "./with-plugin-class.js";

// Configure the plugins once
const configure = withPlugin<UserService>(loggingPlugin);

// Apply the same configuration to any number of instances
const firstService: UserService = configure(new UserService());
const secondService: UserService = configure(new UserService());

await firstService.getUser("123");
await secondService.getUser("456");
