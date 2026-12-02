---
name: add-ui-component
description: Use when adding a component to the shared design system in packages/ui.
---

# Add a design-system component

1. Create `packages/ui/src/<Name>.tsx`. Props extend the native element's props; forward `...rest`.
2. Style with classes defined in `tokens.css` and `var(--sd-*)` only. Add any new token there, and add its text/background pair to `contrast.test.ts`.
3. Build in accessibility: label wiring, `aria-*`, visible focus (`:focus-visible` rule in tokens.css), keyboard operation, `type="button"` for buttons.
4. Export it from `packages/ui/src/index.ts`.
5. Add tests to `ui.test.tsx`: behavior, plus `await axe(container)` with no violations.
6. Run `npm run check`.
