# OG Image Generator Plugin

This Astro integration generates a branded Open Graph image for every page of
the site at build time. `starlight-seo` writes the matching `og:image` and
`twitter:image` meta tags into each page using the `/preview_images/{slug}.png`
pattern.

Rendering uses [`@vercel/og`](https://vercel.com/docs/functions/og-image-generation/og-image-api)
(Satori + resvg), which provides CSS flexbox layouts, gradients, custom fonts,
and vector-rendered output without native dependencies.

## How it works

During `astro:build:done`:

1. Each rendered HTML page is scanned for its `<title>` and meta description.
2. The configured generator renders a 1200x630 PNG into `dist/preview_images/`.
3. `starlight-seo` emits `og:image`, `twitter:image`, width, height, and alt
   meta tags that point at the generated file.

The integration runs before Starlight's SEO audit so missing images are caught
during the build.

## Configuration

The integration is enabled in `astro.config.ts`:

```ts
integrations: [
    ogImagesPlugin({
        // Optional: custom branded generator. Defaults to the clean
        // @vercel/og card in default-og-generator.ts.
        ogGenerator,
        // Directory (relative to the website root) holding OG assets such as
        // fonts. Defaults to "og-assets".
        assetsDir: "og-assets",
    }),
],
```

The site's branded generator lives in `utilities/og-generator.ts` and shares
helpers from `utilities/og-image.ts` (fonts, logo, colors, layout primitives).

Set `OG_IMAGES=false` to skip per-page image generation during a build.

## Assets

- `og-assets/fonts/*.ttf` - Poppins (Regular, Medium, SemiBold, Bold) used by
  the generators. They are loaded at build time and never shipped to the
  browser.

## Site-wide social card

The site-wide social card (`dist/img/og-social-card.png`) is generated during
the build by `plugins/og-social-card.ts`, which uses the same branded
generator and package metadata as the per-page images.
