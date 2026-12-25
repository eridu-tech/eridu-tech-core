import { defineCollection } from "astro:content";
import { docsLoader } from "@astrojs/starlight/loaders";
import { docsSchema } from "@astrojs/starlight/schema";
import { blogSchema } from "starlight-blog/schema";
import { recipesSchema } from "starlight-recipes/schema";
import { seoSchema } from "starlight-seo/schema";
import { starlightTagsExtension } from "starlight-tags";
import { changelogsLoader } from "starlight-changelogs/loader";

export const collections = {
    docs: defineCollection({
        loader: docsLoader(),
        schema: docsSchema({
            extend: (context) =>
                seoSchema().extend({
                    ...starlightTagsExtension.shape,
                    ...blogSchema(context).shape,
                    ...recipesSchema(context).shape,
                }),
        }),
    }),
    changelogs: defineCollection({
        loader: changelogsLoader([
            {
                provider: "changeset",
                base: "changelog",
                changelog: "../packages/eridu-tech/CHANGELOG.md",
                title: "Changelog",
            },
        ]),
    }),
};
