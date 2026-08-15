/**
 * Registrant-side contracts for the two ui-layout columns this plugin fills:
 * `workspace.files` (tree/rail) and `workspace.files.preview` (content/diff).
 */
import type { PropsLocale, PropsRuntime, PropsStore } from '@deepseek-ai/dsh-client-ui-slots'
// Type-only: pulls ui-layout's SlotMap merge for both columns.
import type {} from '../layout/index.ts'
// Type-only: pulls the runtime standard-kit merge (useSessions/useWorkspaces).
import type {} from '@deepseek-ai/dsh-client-runtime/client'
import type {
  WorkspaceFileContent, WorkspaceFileDiff, WorkspaceFileTree,
} from '../../contract.ts'
import type { createWorkspaceFilesViewStore } from './stores.ts'

/** Browser-injected share for the file-tree column. */
export interface WorkspaceFilePanelInjected {
  listWorkspaceFiles: (path: string, signal?: AbortSignal) => Promise<WorkspaceFileTree>
  /** Expand the collapsed rail into the full panel. */
  openFiles: () => void
  /** Collapse the panel to its rail, closing the preview alongside it. */
  closePanel: () => void
  /** Open the preview column for the just-selected file. */
  openPreview: () => void
  /** Clear the selection and close the preview (workspace switch). */
  closePreview: () => void
}

/** Browser-injected share for the preview column. */
export interface WorkspaceFilePreviewInjected {
  readWorkspaceFile: (path: string, relativePath: string, signal?: AbortSignal) => Promise<WorkspaceFileContent>
  workspaceFileDiff: (path: string, relativePath: string, signal?: AbortSignal) => Promise<WorkspaceFileDiff>
  /** Clear the selection and close this column. */
  closePreview: () => void
}

/** Full file-tree column props. */
export type WorkspaceFilePanelProps =
  PropsRuntime<'workspace.files'>
  & PropsStore<ReturnType<typeof createWorkspaceFilesViewStore>>
  & WorkspaceFilePanelInjected
  & PropsLocale<'workspace-files'>

/** Full preview-column props. */
export type WorkspaceFilePreviewProps =
  PropsRuntime<'workspace.files.preview'>
  & PropsStore<ReturnType<typeof createWorkspaceFilesViewStore>>
  & WorkspaceFilePreviewInjected
  & PropsLocale<'workspace-files'>
