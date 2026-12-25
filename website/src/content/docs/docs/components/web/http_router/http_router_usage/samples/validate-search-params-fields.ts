import { HttpRes } from "eridu-tech/http-router";
import { z } from "zod";

import { router } from "./http-router-initial-config.js";

const searchParamsSchema = z.object({
    include: z.string().optional(),
    tags: z.array(z.string()).optional(),
});

const fieldsSchema = z.object({
    name: z.string(),
    age: z.string().pipe(z.coerce.number()),
});

router.endpoint({
    url: "/signup",
    method: ["POST"],
    handler: async ({ req }) => {
        const searchParams = req.searchParams(searchParamsSchema);
        const fields = await req.fields(fieldsSchema);

        return HttpRes.json({
            include: searchParams.include,
            tags: searchParams.tags,
            name: fields.name,
            age: fields.age,
        });
    },
});
