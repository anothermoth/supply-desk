---
name: frontend-best-practices
description: Use when writing or reviewing React/TypeScript code in this repo. Covers data fetching, state, accessibility, performance, and what scripts/check-fe-rules.mjs enforces.
---

# Frontend best practices (this repo)

Follow these on every change, then run `npm run check` before calling the work done.

## Structure
- `packages/core`: framework-free TypeScript (types, money, cart reducer, API client). No `react`, no DOM globals, so a React Native app can import it.
- `packages/ui`: the design system. Components use CSS variables from `tokens.css` only.
- `web`: the app. It composes `@sd/ui` and `@sd/core`; it does not restyle them.

## Rules
1. **Server state goes through React Query** (`web/src/hooks.ts`). Do not copy fetched data into `useState`. Put the filters in the query key.
2. **Client state is small and local.** Use `useReducer` with a pure reducer that lives in core when it has logic worth testing.
3. **Money is integer cents.** Format only at display with `formatCents`. Never compute totals with floats. The server recomputes prices; the client total is a preview.
4. **Mutations that create things carry an idempotency key**, reused on retry, reset on success.
5. **Long lists are windowed** (`VirtualList`). Never render an unbounded `.map` of server rows.
6. **Accessibility is part of done.** Inputs use `TextField` (label, hint, error wired). Clickable things are `<button>` or `<a>`. Status text uses `role="status"`; failures use `role="alert"`. Every component test file for new UI includes an axe check.
7. **Colors, spacing, and radii come from tokens.** No hex values in components. New text/background pairs must be added to the contrast test.
8. **No `any`, no `dangerouslySetInnerHTML`, no `fetch` outside the api client.**
9. **Memoize rows, not everything.** `memo` list rows; do not sprinkle `useMemo` without a reason you can state.
10. **Perf budget:** gzipped JS stays under the limit in `scripts/check-bundle.mjs`. Adding a dependency means checking `npm run check:bundle`.

## Definition of done
`npm run check` passes (typecheck, rule checker, tests). For UI changes, say what you verified by keyboard.
