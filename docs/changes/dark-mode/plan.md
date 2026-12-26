# Plan: dark mode

## Phase 1 — CSS tokens + theme hook ✅
- Add `[data-theme="dark"]` block to `frontend/src/styles/tokens.css`
  - Page bg `#04232E`, surface `#073B4C`, ink `#E0EEF2`, mist `#1A4A5E`
  - Stage tint backgrounds as low-opacity rgba for dark surfaces
  - Adjusted shadow tokens
- Create `frontend/src/lib/theme.ts`: `useTheme()` hook
  - Reads `localStorage` key `theme`, defaults to `light`
  - Applies `data-theme` attribute to `document.documentElement` via effect
  - Returns `{ theme, toggleTheme }`
- Test: `frontend/src/lib/theme.test.ts` (Vitest unit tests for localStorage read/write)

## Phase 2 — Toggle in sidebar ✅
- Update `frontend/src/app/Shell.tsx`
  - Import `Moon` / `Sun` from `lucide-react`
  - Add toggle button to footer area, wired to `useTheme()`
  - Replace three hardcoded `#F0F4F5` color values with `var(--color-bg)` token

## Phase 3 — Charts follow theme ✅
- Update `frontend/src/features/dashboard/DashboardPage.tsx`
  - Replace hardcoded `rgba(7,59,76,.06)` grid stroke with `var(--color-mist)`-derived CSS variable
  - Replace hardcoded `rgba(7,59,76,.4)` tick fill with a CSS variable
  - Tooltip background `#fff` → `var(--color-surface)`; border → `var(--color-mist)`
  - Activity feed row divider `#F4F7F8` → `var(--color-mist)`
  - Follow-up backgrounds `#FFF0F3` / `#F0FBF8` → token-derived dark variants

## Phase 4 — Playwright e2e test ✅
- Add `e2e/dark-mode.spec.ts`
  - Navigate to app, click toggle, reload, verify `data-theme="dark"` on `<html>`
  - Click toggle again, reload, verify `data-theme="light"`
