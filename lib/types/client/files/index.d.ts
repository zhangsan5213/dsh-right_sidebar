import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client';
import { type WorkspaceFilesKey } from './locales.ts';
export type { WorkspaceFilePanelInjected, WorkspaceFilePanelProps, WorkspaceFilePreviewInjected, WorkspaceFilePreviewProps, WorkspaceTerminal, WorkspaceTerminalPanelInjected, WorkspaceTerminalPanelProps, } from './slots.ts';
export type { WorkspaceActivityView, WorkspaceFileDetailMode, createWorkspaceFilesViewStore, } from './stores.ts';
export type { WorkspaceFilesKey } from './locales.ts';
declare module '@deepseek-ai/dsh-client-ui-slots' {
    interface LocaleNamespaceMap {
        /** The workspace-file explorer copy. */
        'workspace-files': WorkspaceFilesKey;
    }
}
/** Services required before the two column registrations can mount. */
export declare const inject: string[];
/**
 * Register the file-tree column and the preview column once ui-layout declares
 * their slots.
 * @param ctx - client root context.
 */
export declare function apply(ctx: ClientContext): void;
//# sourceMappingURL=index.d.ts.map