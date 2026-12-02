# Supply Desk

A small offline proof of concept for a B2B supplies marketplace front end: a searchable catalog where each product has several vendor offers, a cart, and idempotent checkout. The point of the repo is the front-end architecture around it: a shared design system, a framework-free core, React Query data flow, windowed lists, accessibility checks, and AI-tool conventions that are enforced by code.

Built with AI-assisted development (Claude and Cursor). The conventions those tools follow are committed in the repo (see "AI-assisted workflow" below).

Everything runs locally with no paid APIs and no network. SQLite stands in for Postgres.

## Stack

- **Front end:** React 19, TypeScript (strict), TanStack React Query v5, Vite, Vitest, Testing Library, vitest-axe
- **Back end:** Python, Django 6, Django REST Framework
- **Data:** SQLite (swap `DATABASES` for Postgres; nothing in the models is SQLite-specific)

## Layout

```
packages/core   Framework-free TypeScript: types, money, cart reducer, typed API client (injected fetch)
packages/ui     Design system: tokens.css, Button, TextField, Badge, VirtualList
web             The app: React Query hooks, catalog, cart, checkout
backend         Django + DRF API: products with vendor offers, categories, idempotent orders
scripts         Rule checker and bundle budget
.claude/skills  Frontend best-practice skills for Claude
.cursor/rules   The same rules surfaced to Cursor
```

## Run it

```bash
# once
python3 -m venv .venv && .venv/bin/pip install django djangorestframework
npm install
.venv/bin/python backend/manage.py migrate
.venv/bin/python backend/manage.py seed --count 3000

# two terminals
.venv/bin/python backend/manage.py runserver 8000
npm run dev          # http://localhost:5173 (proxies /api to :8000)
```

## Test and check

```bash
.venv/bin/python backend/manage.py test catalog   # 9 API tests
npm run check                                     # typecheck + rule checker + 28 front-end tests
npm run check:bundle                              # builds, then enforces the gzipped JS budget (120 KB)
```

## What is in here, and why

**Design system** (`packages/ui`). Components read CSS variables from `tokens.css`; no raw colors in components. `TextField` wires label, hint, and error together so a caller cannot forget. A test computes WCAG contrast for every text/background token pair, and each component has an axe test. `VirtualList` renders only the rows in view, so a 3,000-row catalog costs the same DOM as a 20-row one, and it requests the next page as you near the end.

**Shared core** (`packages/core`). Types, integer-cents money, the pure cart reducer, and the typed API client have no React or DOM imports, so another client (for example React Native) can reuse them as they are. The API client takes an injected `fetch`, which is also how the tests fake the server.

**Data flow** (`web/src/hooks.ts`). Server state lives in React Query with the filters in the query key, so each search is its own cache entry and going back is instant. Search is debounced and aborts stale requests through the query `signal`. Cart state is a reducer persisted to `localStorage`.

**Checkout correctness.** The client sends an `Idempotency-Key`; a failed checkout keeps the cart and reuses the same key on retry, and the server returns the original order instead of creating a second. The server recomputes every price from vendor offers, merges duplicate lines, and rejects the whole order (409) if any line is out of stock, with no partial order created.

**Back end** (`backend/catalog`). Search requires every term to match name, brand, or SKU. `best_price_cents` is annotated in the query and ignores out-of-stock offers. Offers are prefetched to avoid N+1 queries.

## AI-assisted workflow

The repo was built with Claude and Cursor, and the guidance they follow is part of the code:

- `.claude/skills/frontend-best-practices/SKILL.md`: the rules (server state, money, windowing, accessibility, tokens, perf budget) and the definition of done.
- `.claude/skills/add-ui-component/SKILL.md`: a checklist for adding to the design system.
- `.cursor/rules/frontend.mdc`: points Cursor at the same rules.
- `scripts/fe-rules.mjs`: the enforceable part of those rules as code (no raw colors, no `any`, no `dangerouslySetInnerHTML`, `<img>` needs `alt`, no click handlers on `div`/`span`, no `fetch` outside the API client). It runs in `npm run check` and has its own tests, so the skills are checked, not just hoped for.

## Not covered

No React Native app (the core package is written to be reusable by one), no GraphQL layer, no Elasticsearch/Redis/ClickHouse (search is a database query; there is no cache or analytics store), no auth, and no distributor integrations (the seed data is fictional).
