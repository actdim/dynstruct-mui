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
