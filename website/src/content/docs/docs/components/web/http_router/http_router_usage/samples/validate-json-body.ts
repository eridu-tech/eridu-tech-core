import { HttpRes } from "eridu-tech/http-router";
import { z } from "zod";

import { router } from "./http-router-initial-config.js";

const jsonSchema = z.object({
    name: z.string(),
    age: z.number(),
});

router.endpoint({
    url: "/users",
    method: ["POST"],
    handler: async ({ req }) => {
        const body = await req.json(jsonSchema);

        return HttpRes.json({ name: body.name, age: body.age });
    },
});
