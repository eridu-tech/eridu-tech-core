---
title: "SolidStart"
description: "SolidStart supports fetch-based route handlers natively."
sidebar:
    label: "SolidStart"
    order: 6
tags:
    - "httprouter"
    - "solidstart"
seo:
    keywords:
        - "HttpRouter"
        - "SolidStart"
---

SolidStart supports fetch-based route handlers natively.

### 1. Install

```sh
npm install eridu-tech hono
```

### 2. Create the handler

```ts file=./samples/create-handler.ts name=src/routes/api/[...route].ts

```

**File structure**

```
.
├── src
│   └── routes
│       └── api
│           └── [...route].ts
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

**Reference:** [SolidStart API Routes](https://start.solidjs.com/api-routes)
