# Working in this repo with AI tools

This project was built with AI-assisted development (Claude and Cursor). The conventions those tools follow live in:

- `.claude/skills/frontend-best-practices/SKILL.md` — the rules (also surfaced to Cursor by `.cursor/rules/frontend.mdc`)
- `.claude/skills/add-ui-component/SKILL.md` — checklist for new design-system components
- `scripts/fe-rules.mjs` — the enforceable subset of the rules, run by `npm run check:rules` and covered by tests

Backend: `backend/` (Django + DRF).
Always finish with `npm run check` and `python backend/manage.py test`.
