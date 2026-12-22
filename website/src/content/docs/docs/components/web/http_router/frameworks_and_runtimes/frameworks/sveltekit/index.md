---
title: "SvelteKit"
description: "HttpRouter works with SvelteKit server endpoints via the standard Request/Response API."
sidebar:
    label: "SvelteKit"
    order: 5
tags:
    - "httprouter"
    - "sveltekit"
seo:
    keywords:
        - "HttpRouter"
        - "SvelteKit"
---

`HttpRouter` works with SvelteKit server endpoints via the standard `Request`/`Response` API.

### 1. Install

```sh
npm install eridu-tech hono
```

### 2. Create the handler

```ts file=./samples/create-handler.ts name=src/routes/api/[...route]/+server.ts

```

**File structure**

```
.
├── src
│   └── routes
│       └── api
│           └── [...route]
│               └── +server.ts
├── package.json
```

### 3. Develop

```sh
npm run dev
```

### 4. Build

```sh
npm run build
```

**Reference:** [SvelteKit Server Endpoints](https://kit.svelte.dev/docs/routing#server)
