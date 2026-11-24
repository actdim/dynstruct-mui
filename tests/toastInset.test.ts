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
