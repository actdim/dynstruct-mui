---
protocol: along
protocol_version: "4.8.1"
slug: toast-bottom-chrome-offset
type: bug
status: done
completed: 2026-11-24
priority: medium
created: 2026-11-14
updated: 2026-11-24
agent: claude-code
tags: [toast, layout]
milestone: v2.0.0-along-transition
blocked_by: []
related: []
plan_status: approved
---

# Toast bottom offset ignores footer and audio mini-player

## Problem
`src/Toast.tsx` (line 139 at `5014d1e`) positions bottom toasts at
`calc(16px + var(--toast-bottom-offset, 0px))`. `--toast-bottom-offset` comes from
`@actdim/ui-core` `theme.css`: `0px` by default (line 987) and the bottom navigation height on the
compact tier (line 1094). So on medium and expanded tiers a toast overlaps the Mempart footer, and
on every tier it overlaps the audio mini-player (height published by the webapp as `--player-bar-h`).

Found as a follow-up of the Mempart issue `bug--audio-mini-player-footer-overlap` (its plan,
"Follow-ups"), filed by the Mempart audit `bug--intake-ui-audit-leftovers` on 2026-11-14. The
Mempart webapp already computes the full bottom inset as `--app-bottom-chrome` plus `--player-bar-h`
(`src/apps/webapp/src/global.css`).

## Requirements
- REQ-1: A bottom toast MUST sit above every fixed bottom chrome of the host app (bottom navigation, footer, floating player bars).
- REQ-2: The package MUST read one documented inset variable with a fallback chain that keeps today's behaviour when the host sets nothing (for example `var(--app-bottom-inset, var(--toast-bottom-offset, 0px))`).
- REQ-3: The variable name MUST be agreed with `@actdim/ui-core` / `@actdim/app-shell` (the shell should own the bottom inset); cross-subproject work needs an issue in each.

## Acceptance Criteria
- [x] Toast reads the shared inset variable with a fallback
- [x] Storybook story shows a toast above a fixed bottom bar
- [x] Automated tests passing

## Notes
- Step 0.3 baseline: `python .along/scripts/test.py` passed (2 files, 5 tests); `eslint src/Toast.tsx` reported 0 errors, 2 warnings.
- Only stack mode (`items`) reads `--app-bottom-inset` / `--toast-bottom-offset`; single-toast mode renders `MuiSnackbar` with MUI positioning and was left unchanged.

## Verification
- `pnpm exec vitest --config=vitest.node.config.ts --no-cache tests/toastInset.test.ts`: 2 passed.
- `pnpm run typecheck`: passed (0 errors).
- `python .along/scripts/test.py`: passed (3 files, 7 tests; +2 new tests).
- `pnpm exec eslint src/Toast.tsx src/_stories/Toast.stories.tsx tests/toastInset.test.ts`: 0 errors, 2 warnings (0 in new files, 2 pre-existing in `Toast.tsx`).
- Storybook (`http://localhost:6006`):
  - `controls-toast--above-fixed-bottom-bar`: `{"alerts":2,"lowestToastBottom":720,"barTop":736,"ok":true}` (16px above the 64px fixed bottom bar). Screenshot: `C:/Users/Admin/.gemini/antigravity/brain/64d30456-ac25-4dd3-bf62-8d7dbd931afd/browser_evidence/c77972b9-90f6-4811-ad76-4d588347627d/final_step_6.png` (and `C:/Users/Admin/.gemini/antigravity/brain/c77972b9-90f6-4811-ad76-4d588347627d/browser_sandbox/screenshots/step_2_shot_1.png`).
  - `controls-toast--default`: `{"alerts":2,"lowestToastBottom":784,"innerHeight":800,"bottomGap":16}`.
