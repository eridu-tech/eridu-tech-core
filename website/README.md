# Website

This website is built using [Astro Starlight](https://starlight.astro.build/) and Tailwind CSS.

## Requirements

- Node.js `>=24.15.0`
- Vite+ (`vp`)

## Installation

```sh
vp install
```

## Local Development

```sh
cd website
vp dev
```

or from the repository root:

```sh
vp -C website run dev
```

This command starts a local development server at `http://localhost:4321`.

## Build

```sh
cd website
vp run build
```

The build generates skill archives and the social card, then outputs static files to `website/dist`.

## Preview

```sh
cd website
vp run preview
```

## Checks

```sh
cd website
vp run check
```

## Link Validation

```sh
cd website
vp run linkcheck
```

Link validation runs a full Astro build with `starlight-links-validator` enabled.
