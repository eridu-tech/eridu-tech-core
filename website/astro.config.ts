import path from "node:path";
import { fileURLToPath } from "node:url";

import { satteri } from "@astrojs/markdown-satteri";
import sitemap from "@astrojs/sitemap";
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import starlightAnnouncement from "starlight-announcement";
import starlightBlog from "starlight-blog";
import starlightChangelogs, { makeChangelogsSidebarLinks } from "starlight-changelogs";
import starlightDiff from "starlight-diff";
import starlightGitHubAlerts from "starlight-github-alerts";
import starlightGroupPages from "starlight-group-pages";
import starlightLinksValidator from "starlight-links-validator";
import starlightLlmsTxt from "starlight-llms-txt";
import starlightMdTxt from "starlight-md-txt";
import starlightRecipes from "starlight-recipes";
import starlightSeo from "starlight-seo";
import starlightSidebarTopics from "starlight-sidebar-topics";
import starlightTags from "starlight-tags";
import starlightTypeDoc, { typeDocSidebarGroup } from "starlight-typedoc";

import ogImagesPlugin from "./plugins/og-plugin";
import ogSocialCardPlugin from "./plugins/og-social-card";
import satteriCodeImport from "./plugins/satteri-code-import";
import { componentsSidebar, docsSidebar } from "./src/sidebar";
import { viteConfig } from "./vite.config";
import packageJson from "../packages/eridu-tech/package.json" with { type: "json" };

const SITE_URL = "https://www.eridu-tech.dev";
const PACKAGE_NAME = packageJson.name;
const TYPEDOC_PACKAGE_EXPORTS_PLUGIN = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "plugins/typedoc-package-exports.mjs",
);
const SITE_DESCRIPTION =
    "Write business logic once. Replace infrastructure anytime. The adapter-first backend toolkit for TypeScript with interchangeable components — cache, locks, file storage, event bus, and more.";

const generatedRouteExclusions = [
    "/docs/tags",
    "/docs/tags/**",
    "/blog",
    "/blog/**",
    "/recipes",
    "/recipes/**",
];

const plugins = [
    starlightTags({
        configPath: "src/config/tags.yml",
        tagsPagesPrefix: "docs/tags",
        tagsIndexSlug: "docs/tags",
        onInlineTagsNotFound: "error",
        itemsPerPage: 12,
        sidebar: false,
    }),
    starlightSidebarTopics(
        [
            {
                label: "Docs",
                id: "docs",
                icon: "open-book",
                link: "/docs/",
                items: docsSidebar,
            },
            {
                label: "Components",
                id: "components",
                icon: "puzzle",
                link: "/docs/components/",
                items: componentsSidebar,
            },
            {
                label: "Roadmap",
                icon: "rocket",
                link: "/roadmap/",
            },
            {
                label: "API docs",
                id: "api",
                icon: "code",
                link: "/api/",
                items: [typeDocSidebarGroup],
            },
            {
                label: "Changelog",
                id: "changelog",
                icon: "list-format",
                link: "/changelog/",
                items: makeChangelogsSidebarLinks([
                    {
                        type: "latest",
                        base: "changelog",
                        label: "Latest version",
                    },
                    {
                        type: "all",
                        base: "changelog",
                        label: "All versions",
                    },
                ]),
            },
        ],
        {
            exclude: generatedRouteExclusions,
            topics: {
                docs: ["/docs", "/docs/guides", "/docs/guides/**"],
                components: ["/docs/components", "/docs/components/**"],
                api: ["/api", "/api/**"],
                changelog: ["/changelog", "/changelog/**"],
            },
        },
    ),
    starlightTypeDoc({
        entryPoints: ["../packages/eridu-tech/src/**/_module-exports.ts"],
        tsconfig: "../packages/eridu-tech/tsconfig.json",
        output: "api",
        sidebar: {
            label: "Modules",
        },
        typeDoc: {
            plugin: [TYPEDOC_PACKAGE_EXPORTS_PLUGIN],
            excludePrivate: true,
            excludeInternal: true,
            disableSources: true,
            entryFileName: "index",
            expandObjects: true,
            expandParameters: true,
            useCodeBlocks: true,
        },
    }),
    starlightBlog({
        title: "Blog",
        navigation: "header-end",
        rss: true,
        structuredData: false,
        metrics: { readingTime: true, words: false },
        authors: {
            yousif: {
                name: "Yousif Abdulkarim",
                title: "Creator of eridu-tech",
                picture: "/portrait.jpg",
                url: "https://www.linkedin.com/in/yousef-abdulkarim/",
            },
        },
    }),
    starlightGroupPages({
        exclude: ["blog", "blog/**", "recipes", "recipes/**"],
        extendIndexPages: true,
        layout: "grid",
        sidebarLink: "item",
    }),
    starlightChangelogs(),
    starlightGitHubAlerts({
        types: {
            note: "note",
            tip: "tip",
            important: "caution",
            warning: "caution",
            caution: "danger",
        },
    }),
    starlightAnnouncement({
        displayMode: "first",
        announcements: [
            {
                id: "pre-v1-announcement",
                content:
                    "eridu-tech is pre-v1 and evolving quickly. Read the announcement and roadmap.",
                variant: "note",
                dismissible: true,
                link: {
                    text: "Read the announcement",
                    href: "/blog/2026-08-06-announcing-eridu-tech/",
                },
                showOn: ["/docs/**"],
            },
        ],
    }),
    starlightSeo({
        site: {
            name: PACKAGE_NAME,
            description: SITE_DESCRIPTION,
        },
        publisher: {
            name: "eridu-tech",
            url: "https://github.com/eridu-tech/eridu-tech-core",
            logo: `${SITE_URL}/img/logo.svg`,
        },
        image: {
            src: "/preview_images/{slug}.png",
            width: 1200,
            height: 630,
            alt: SITE_DESCRIPTION,
        },
        exclude: ["/api/**"],
        audit: {
            failOn: "error",
            rules: {
                "title.duplicate": "warn",
                "description.duplicate": "warn",
            },
        },
    }),
    starlightMdTxt({
        format: ".md",
        alternateLink: true,
        absoluteLinks: true,
    }),
    starlightRecipes({
        prefix: "recipes",
        authors: {
            yousif: {
                name: "Yousif Abdulkarim",
                title: "Creator of eridu-tech",
                url: "https://www.linkedin.com/in/yousef-abdulkarim/",
                picture: "/portrait.jpg",
            },
        },
    }),
    starlightLlmsTxt({
        projectName: PACKAGE_NAME,
        description: SITE_DESCRIPTION,
        details:
            "eridu-tech is an adapter-first backend foundation toolkit for TypeScript. The documentation covers Foundation, Storage, Reliability, Concurrency, Messaging, Web, Observability, and Utilities components.",
        optionalLinks: [
            {
                label: "API docs",
                url: `${SITE_URL}/api/`,
                description: "Generated TypeDoc API reference.",
            },
        ],
        exclude: ["blog/**"],
    }),
    ...(process.env["CHECK_LINKS"] === "true"
        ? [
              starlightLinksValidator({
                  errorOnRelativeLinks: true,
                  errorOnInvalidHashes: true,
                  exclude: [
                      ...generatedRouteExclusions,
                      "/roadmap",
                      "/roadmap/",
                      "/docs/components/**/*.md",
                  ],
                  reporters: {
                      githubActions: process.env["GITHUB_ACTIONS"] === "true",
                      json: false,
                  },
              }),
          ]
        : []),
    ...(process.env["STARLIGHT_DIFF"] === "true"
        ? [
              starlightDiff({
                  baseBranch: "main",
                  docsDir: "src/content/docs",
                  docsPattern: ["**/*.{md,mdx}"],
              }),
          ]
        : []),
];

export default defineConfig({
    site: SITE_URL,
    trailingSlash: "always",
    integrations: [
        ogImagesPlugin({ assetsDir: "og-assets", exclude: ["/api/**"] }),
        ogSocialCardPlugin({ assetsDir: "og-assets" }),
        starlight({
            title: PACKAGE_NAME,
            description: SITE_DESCRIPTION,
            logo: {
                src: "./src/assets/logo.svg",
                alt: `${PACKAGE_NAME} Logo`,
            },
            favicon: "/img/favicon.ico",
            editLink: {
                baseUrl:
                    "https://github.com/eridu-tech/eridu-tech-core/tree/main/website/src/content/docs/docs/",
            },
            social: [
                {
                    icon: "github",
                    label: "GitHub",
                    href: "https://github.com/eridu-tech/eridu-tech-core/",
                },
                {
                    icon: "npm",
                    label: "NPM",
                    href: "https://www.npmjs.com/package/eridu-tech",
                },
            ],
            components: {
                Head: "./src/components/Head.astro",
                MarkdownContent: "./src/components/MarkdownContent.astro",
            },
            plugins,
        }),
        sitemap(),
    ],
    markdown: {
        processor: satteri({
            features: {
                attributes: true,
            },
            mdastPlugins: [satteriCodeImport()],
        }),
    },
    vite: viteConfig,
});
