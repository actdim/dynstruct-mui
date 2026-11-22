---
protocol: along
protocol_version: "4.8.1"
slug: toast-bottom-chrome-offset
type: bug
status: open
priority: medium
created: 2026-11-14
updated: 2026-11-14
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
- [ ] Toast reads the shared inset variable with a fallback
- [ ] Storybook story shows a toast above a fixed bottom bar
- [ ] Automated tests passing
