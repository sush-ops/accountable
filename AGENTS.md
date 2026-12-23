# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: **read this first** — the full product specification: problem, data model, API, UI, design system, and testing strategy
- `docs/TECH_STACK.md`: the stack
- `docs/BRAND.md`: the look, for UI work
- `docs/STATUS.md`: what's done so far
- `docs/STANDARDS.md`: coding standards — follow these when writing or reviewing code

Each change has its own folder at `docs/changes/<branch name>/`, containing `intent.md` (what this change sets out to do) and `plan.md` (how to build it). Read only the current branch's folder; ignore the others.

Update `docs/STATUS.md` when you finish a piece of work

## Checks

Run `npm run check` before finishing any piece of work. It runs, in order:

1. Prettier + ESLint (TypeScript/React Hooks rules) on the frontend
2. `tsc` on the frontend
3. `ruff format --check` + `ruff check` on the backend
4. `gitleaks detect --no-git` across the repo (`.env` is allowed via `.gitleaks.toml`)
5. The full test suite (`pytest`, frontend Vitest, Playwright e2e)

`npm run check:quick` runs the same checks but skips the e2e tests — useful during development.

`npm run format` auto-fixes Prettier and ruff formatting.
