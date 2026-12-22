---
title: "TanStack Start"
description: "TanStack Start uses Vinxi under the hood and supports standard fetch handlers."
sidebar:
    label: "TanStack Start"
    order: 7
tags:
    - "httprouter"
    - "tanstack-start"
seo:
    keywords:
        - "HttpRouter"
        - "TanStack Start"
---

TanStack Start uses Vinxi under the hood and supports standard fetch handlers.

### 1. Install

```sh
npm install eridu-tech hono
```

### 2. Create the handler

```ts file=./samples/create-handler.ts name=app/routes/api.$.ts hide-suppressions

```

**File structure**

```
.
├── app
│   └── routes
│       └── api.$.ts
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

**Reference:** [TanStack Start API Routes](https://tanstack.com/start/latest/docs/framework/react/api-routes)
