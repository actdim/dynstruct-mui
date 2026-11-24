# Plan: bottom toasts clear the host's whole bottom chrome

Issue: `bug--toast-bottom-chrome-offset` (dynstruct-mui). Written 2026-11-20 against dynstruct-mui
HEAD `6da7110` (Mempart root HEAD `c0c9118a` records the same gitlink).
Execution Mode: Direct (1 source file, 1 new test, 1 new story, 1 doc; one package).
Companion: Mempart root issue `bug--toast-above-player-and-footer` (webapp defines the variable; it
is `blocked_by` this issue).

Paths: `P` = `D:\Src\my\actdim\mempart\src\packages\dynstruct-mui`, `M` = `D:\Src\my\actdim\mempart`.
Run package commands from `P`. Never `cd` into `M\src\app-core`.

## Decision

Variable: `--app-bottom-inset`, read as
`calc(16px + var(--app-bottom-inset, var(--toast-bottom-offset, 0px)))` (REQ-1, REQ-2).

- Checked for an existing variable first (REQ-3): `@actdim/ui-core` `src/theme/theme.css` has only
  `--toast-bottom-offset` (`0px` in `:root`, bottom navigation + home bar on the compact tier; docs
  `topic--adaptive-layout.md` describe it as the bottom navigation offset). `@actdim/app-shell` has no
  bottom inset variable (`AppShell.tsx` pads `<main>` with `--spacing-bottom-nav` directly).
  `--app-bottom-inset` is used nowhere yet.
- Reusing `--toast-bottom-offset` for the full inset was rejected: the Mempart webapp already defines
  `--app-bottom-chrome: var(--toast-bottom-offset)` on the compact tier, so redefining
  `--toast-bottom-offset` from the chrome would be a cycle, and it would change the meaning of a
  ui-core variable for every other consumer.
- With no host value the fallback is exactly today's expression, so behaviour without the host
  variable does not change.
- Ownership by app-shell (REQ-3, "the shell should own the bottom inset") is a follow-up: today the
  Mempart webapp defines `--app-bottom-inset` (root issue `bug--toast-above-player-and-footer`), and
  that issue's Notes record the app-core follow-up.
- Only the stack mode (`items`, used by Mempart `ToastService`) is changed. The single-toast mode
  renders `MuiSnackbar` with MUI's own positioning and never read `--toast-bottom-offset`; it stays
  as it is (note this in the issue `## Notes`).

## Rules for the executor

- Every edit is an exact replacement: find BEFORE, replace with AFTER. Before each edit run the
  `grep -c` given with it; it must print `1`. If not, or BEFORE is not found exactly, STOP and report
  the file and step; the plan is fixed with `along plan revise` after the user agrees. Do not improvise.
- Touch only the files named here. Anything else you notice goes to the issue under `## Notes`.
- Do not bump any version; versions move only monorepo-wide.
- No heredocs or `python -c` for file content; use the editor tools.

## Step 0. Start and baselines

0.1 `git -C D:/Src/my/actdim/mempart/src/packages/dynstruct-mui status --short`: no modified tracked
    files under `src/` or `tests/`. Otherwise STOP. `git -C D:/Src/my/actdim/mempart/src/packages/dynstruct-mui log -1 --format=%h`
    prints `6da7110`; if not, re-check every BEFORE with its `grep -c`.

0.2 From `P`: `along start toast-bottom-chrome-offset`.

0.3 Baselines from `P` (write pass counts and lint result into the issue `## Notes`):

```powershell
python .along/scripts/test.py
pnpm exec eslint src/Toast.tsx -f unix
```

## Step 1. Toast reads the inset variable (REQ-1, REQ-2)

File `P\src\Toast.tsx`, line about 139. Check:
`grep -c "calc(16px + var(--toast-bottom-offset, 0px))" src/Toast.tsx` prints `1`.

BEFORE:

```tsx
                    bottom: vertical === 'bottom' ? 'calc(16px + var(--toast-bottom-offset, 0px))' : undefined,
```

AFTER:

```tsx
                    // --app-bottom-inset: height of all fixed bottom chrome of the host app (bottom navigation,
                    // footer, player bars), set by the host. Without it: ui-core --toast-bottom-offset, then 0.
                    bottom: vertical === 'bottom' ? 'calc(16px + var(--app-bottom-inset, var(--toast-bottom-offset, 0px)))' : undefined,
```

## Step 2. Test (node project, style of `tests/hrefLinks.test.ts`)

Create `P\tests\toastInset.test.ts` (`vitest.node.config.ts` includes `tests/**/*.test.ts`):

```ts
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect } from 'vitest';
import { ComponentContextProvider } from '@actdim/dynstruct/componentModel/react/componentContext';
import { createMsgBus } from '@actdim/msgmesh/core';
import { type BaseAppMsgStruct } from '@actdim/dynstruct/appDomain/appContracts';
import { Toast } from '../src/Toast';

// bug--toast-bottom-chrome-offset: bottom toasts clear the host's bottom chrome via --app-bottom-inset.

const renderWithBus = (node: ReturnType<typeof createElement>): string => {
    const msgBus = createMsgBus<BaseAppMsgStruct>();

    // emotion injects <style> tags in front of server markup
    return renderToStaticMarkup(createElement(ComponentContextProvider, { value: { msgBus } }, node)).replace(/<style[^>]*>[^<]*<\/style>/g, '');
};

const items = [{ id: 't1', message: 'Saved' }];

describe('Toast bottom inset', () => {
    it('bottom stack reads --app-bottom-inset with the --toast-bottom-offset fallback', () => {
        const html = renderWithBus(createElement(Toast, { items, onDismiss: () => {} }));
        expect(html).toContain('bottom:calc(16px + var(--app-bottom-inset, var(--toast-bottom-offset, 0px)))');
    });

    it('top stack does not use the bottom inset', () => {
        const html = renderWithBus(createElement(Toast, { items, onDismiss: () => {}, anchorOrigin: { vertical: 'top', horizontal: 'right' } }));
        expect(html).not.toContain('--app-bottom-inset');
        expect(html).toContain('top:16px');
    });
});
```

If the first expectation fails only on spacing (React prints the inline style as written; check the
actual `html` with a temporary `console.log`, then remove it), STOP and report the printed `bottom:`
value; do not loosen the test on your own.

## Step 3. Storybook story (acceptance: toast above a fixed bottom bar)

There is no Toast story yet. Create `P\src\_stories\Toast.stories.tsx` (same decorator as
`Snackbar.stories.tsx`):

```tsx
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Toast } from '../Toast';
import { AppContextProvider, appMsgBus } from './bootstrap';
import { StorageService } from '@actdim/dynstruct/services/react/StorageService';

const BAR_HEIGHT = 64;

const meta: Meta<typeof Toast> = {
    title: 'Controls/Toast',
    component: Toast,
    decorators: [
        (Story) => (
            <AppContextProvider value={{ msgBus: appMsgBus }}>
                <StorageService storeName={'test'} />
                <Story />
            </AppContextProvider>
        ),
    ],
    parameters: { layout: 'fullscreen' },
    tags: ['autodocs'],
    argTypes: {
        items: { control: false },
        anchorOrigin: { control: false },
        action: { control: false },
        sx: { control: false },
        alertSx: { control: false },
    },
    args: {
        items: [
            { id: 'saved', message: 'Settings saved.', severity: 'success', autoHideDuration: null },
            { id: 'failed', message: 'Upload failed.', severity: 'error', autoHideDuration: null },
        ],
        onDismiss: () => {},
    },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** The host publishes the height of its fixed bottom chrome as --app-bottom-inset; the stack sits above it. */
export const AboveFixedBottomBar: Story = {
    render: (args) => (
        <div style={{ ['--app-bottom-inset' as string]: `${BAR_HEIGHT}px`, minHeight: '100vh' } as React.CSSProperties}>
            <Toast {...args} />
            <div
                data-testid="fixed-bottom-bar"
                style={{ position: 'fixed', left: 0, right: 0, bottom: 0, height: BAR_HEIGHT, background: '#333', color: '#fff', display: 'flex', alignItems: 'center', padding: '0 16px' }}
            >
                Fixed bottom bar (player / footer)
            </div>
        </div>
    ),
};
```

If typecheck rejects `autoHideDuration: null` or the `items` arg type, STOP and report the error.

## Step 4. Docs

File `P\docs\topic--architecture.md`. Check: `grep -c "## 2. Cross-Links" docs/topic--architecture.md` prints `1`.

BEFORE:

```md
## 2. Cross-Links
```

AFTER:

```md
## Toast bottom inset

Bottom toasts (stack mode, `items`) sit at `calc(16px + var(--app-bottom-inset, var(--toast-bottom-offset, 0px)))`.
The host app sets `--app-bottom-inset` to the height of all its fixed bottom chrome (bottom navigation,
footer, player bars). Without it the stack falls back to `--toast-bottom-offset` of `@actdim/ui-core`
(bottom navigation on the compact tier), then to `0px`. Story: `Controls/Toast` / `AboveFixedBottomBar`.

## 2. Cross-Links
```

Then from `P`: `/along-kb-sync` (rebuilds `llms-full.txt` / `docs/INDEX.md` if present; never
hand-edit them).

## Step 5. Checks (from `P`)

```powershell
pnpm exec vitest --config=vitest.node.config.ts --no-cache tests/toastInset.test.ts
pnpm run typecheck
python .along/scripts/test.py
pnpm exec eslint src/Toast.tsx src/_stories/Toast.stories.tsx tests/toastInset.test.ts -f unix
```

Expected: 2 new tests pass; `test.py` passes with 2 more tests than the Step 0.3 baseline; lint
problems not higher than the baseline for `src/Toast.tsx` and none in the two new files.

## Step 6. Storybook check (required; record in the issue under `## Verification`)

From `P`: `pnpm run storybook` (port 6006). Open
`http://localhost:6006/iframe.html?id=controls-toast--above-fixed-bottom-bar&viewMode=story` and run
a page script:

```js
(() => {
    const alerts = [...document.querySelectorAll('.MuiAlert-root')];
    const bar = document.querySelector('[data-testid="fixed-bottom-bar"]').getBoundingClientRect();
    const lowest = Math.max(...alerts.map((a) => a.getBoundingClientRect().bottom));
    return { alerts: alerts.length, lowestToastBottom: lowest, barTop: bar.top, ok: alerts.length > 0 && lowest <= bar.top };
})()
```

Expected `ok: true` (the stack ends 16px above the bar). Also open `controls-toast--default`: the
stack sits 16px above the viewport bottom (unchanged fallback). Take one screenshot of the first
story, kept outside the repo; name it in the issue. Stop Storybook afterwards.

## Step 7. Finish

7.1 `git -C D:/Src/my/actdim/mempart/src/packages/dynstruct-mui diff --stat` plus `status --short`:
only `src/Toast.tsx`, `tests/toastInset.test.ts` (new), `src/_stories/Toast.stories.tsx` (new),
`docs/topic--architecture.md`, kb-sync outputs and this issue.

7.2 From `P`: `/along-commit -i toast-bottom-chrome-offset`, then
`along wrap toast-bottom-chrome-offset --summary "..." --no-decisions`. Do not wrap with Step 6 NOT
RUN: leave the issue `in-progress` and tell the user. Do not push unless the user asks.

7.3 Mempart gitlink: the webapp reads dynstruct-mui from source (`src/apps/webapp/vite.config.ts`
alias), so no build is needed. The root records the new submodule commit as part of the root issue
`bug--toast-above-player-and-footer` (its plan, Finish step), together with the webapp change. No
version bump, no tag (`M\docs\topic--setup-and-workflow.md`, section 4).
