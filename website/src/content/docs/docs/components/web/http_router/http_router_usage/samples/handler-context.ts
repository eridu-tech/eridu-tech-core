import { contextToken } from "eridu-tech/execution-context/contracts";
import { HttpRes } from "eridu-tech/http-router";

import { router } from "./http-router-initial-config.js";

type IUser = {
    id: string;
    firstName: string;
    lastName: string;
};

async function loadUser(): Promise<IUser> {
    const response = await fetch("/api/user");
    return response.json();
}

const token = contextToken<IUser>("USER");

router.use(async ({ req, next }) => {
    req.context.put(token, await loadUser());
    return await next();
});

router.endpoint({
    url: "/profile",
    method: ["GET"],
    handler: async ({ req }) => {
        const user = req.context.getOrFail(token);
        return HttpRes.json(user);
    },
});
