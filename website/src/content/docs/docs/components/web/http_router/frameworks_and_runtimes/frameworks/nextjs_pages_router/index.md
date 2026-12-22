---
title: "Next.js Pages Router"
description: "HttpRouter can be used directly with Next.js Pages Router route handlers."
sidebar:
    label: "Next.js Pages Router"
    order: 2
tags:
    - "httprouter"
    - "next-js-pages-router"
seo:
    keywords:
        - "HttpRouter"
        - "Next.js Pages Router"
---

`HttpRouter` can be used directly with Next.js Pages Router route handlers.

### 1. Install

```sh
npm install eridu-tech hono @hono/node-server
```

### 2. Create the handler

```ts file=./samples/create-handler.ts name=pages/api/[[...route]].ts

```

**File structure**

```
.
├── pages
│   └── api
│       └── [[...route]]
│           └── route.ts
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

### 5. Start

```sh
npm start
```

> [!NOTE]
>
> In order for this to work with the Pages Router, disable Vercel Node.js helpers by setting an environment variable in your project dashboard or in your `.env` file:
>
> ```sh
> NODEJS_HELPERS=0
> ```

**Reference:** [Next.js Pages Router API Routes](https://nextjs.org/docs/pages/building-your-application/routing/api-routes)
