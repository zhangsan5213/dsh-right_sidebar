/**
 * Browser half of the standalone right-sidebar bundle. It replaces the
 * built-in three-column ui-layout row (the bundle patch disables it) with the
 * five-column AppFrame and registers the workspace-file tree/preview slots in
 * one plugin so no forked layout package needs to be installed separately.
 *
 * Composition is deliberately the two package halves glued at the apply
 * boundary: the layout half provides ctx.layout, declares the six child slots,
 * and seats the theme presenter; the files half then registers the tree and
 * preview occupants into those slots.
 */
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
import { inject as layoutInject, apply as applyLayout } from './layout/index.ts'
import { inject as filesInject, apply as applyFiles } from './files/index.ts'

export type {
  WorkspaceFilePanelInjected, WorkspaceFilePanelProps,
  WorkspaceFilePreviewInjected, WorkspaceFilePreviewProps,
} from './files/slots.ts'
export type {
  WorkspaceFileDetailMode, createWorkspaceFilesViewStore,
} from './files/stores.ts'
export type { WorkspaceFilesKey } from './files/locales.ts'

/**
 * Services required before the combined plugin can mount. `layout` is
 * intentionally absent: this plugin provides ctx.layout itself, and waiting
 * for its own service would deadlock the fiber.
 */
export const inject = [...new Set([
  ...layoutInject,
  ...filesInject.filter(service => service !== 'layout'),
])]

/**
 * Run the layout half first (its ctx.effect bodies execute immediately), then
 * the files half. The files half's `slots.inject()` call therefore observes
 * the already-declared workspace.files / workspace.files.preview slots.
 * @param ctx - client root context.
 */
export function apply(ctx: ClientContext): void {
  applyLayout(ctx)
  applyFiles(ctx)
}
