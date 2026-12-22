---
title: "Node.js"
description: "Use the @hono/node-server adapter to serve HttpRouter on Node.js."
sidebar:
    label: "Node.js"
    order: 3
tags:
    - "httprouter"
    - "node-js"
seo:
    keywords:
        - "HttpRouter"
        - "Node.js"
---

Use the `@hono/node-server` adapter to serve `HttpRouter` on Node.js.

### 1. Install

```sh
npm install eridu-tech hono @hono/node-server
```

### 2. Create the handler

```ts file=./samples/create-handler.ts

```

**File structure**

```
.
├── src
│   └── index.ts
├── package.json
└── tsconfig.json
```

### 3. Develop

```sh
npx tsx watch src/index.ts
```

### 4. Build

```sh
npx tsc
```

### 5. Deploy

```sh
node dist/index.js
```

**Dockerfile**

```dockerfile
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json tsconfig.json ./
RUN npm ci
COPY src ./src
RUN npm run build && npm prune --production

FROM node:22-alpine
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./
EXPOSE 3000
CMD ["node", "dist/index.js"]
```

**Reference:** [Hono on Node.js](https://hono.dev/docs/getting-started/nodejs)
