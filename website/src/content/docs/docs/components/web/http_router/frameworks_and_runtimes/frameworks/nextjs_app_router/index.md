---
title: "Next.js App Router"
description: "HttpRouter can be used directly with Next.js App Router route handlers."
sidebar:
    label: "Next.js App Router"
    order: 1
tags:
    - "httprouter"
    - "next-js-app-router"
seo:
    keywords:
        - "HttpRouter"
        - "Next.js App Router"
---

`HttpRouter` can be used directly with Next.js App Router route handlers.

### 1. Install

```sh
npm install eridu-tech hono
```

### 2. Create the handler

```ts file=./samples/create-handler.ts name=app/api/[[...route]]/route.ts

```

**File structure**

```
.
├── app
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
> Next.js automatically maps HTTP methods to the exported handler names (`GET`, `POST`, etc.). Route groups and prefixes defined via `HttpRouter.route()` map to the file-system route.

**Reference:** [Next.js Route Handlers](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)
