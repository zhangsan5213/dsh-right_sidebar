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
  ScmMutationResult, TerminalReadResult, TerminalSessionInfo, TerminalSignal,
  WorkspaceFileContent, WorkspaceFileDiff, WorkspaceFileTree,
} from '../../contract.ts'
import type { createWorkspaceFilesViewStore } from './stores.ts'

/** Browser-injected source-control verbs backed by the Host `/scm` channel. */
export interface WorkspaceSourceControl {
  /** Fetch the raw Git status snapshot for one repository. */
  status: (path: string, signal?: AbortSignal) => Promise<WorkspaceFileTree>
  /** Stage exactly the selected repository-relative files. */
  stage: (path: string, files: string[], signal?: AbortSignal) => Promise<ScmMutationResult>
  /** Mixed-reset exactly the selected repository-relative files. */
  unstage: (path: string, files: string[], signal?: AbortSignal) => Promise<ScmMutationResult>
  /** Stage every changed file in the repository. */
  stageAll: (path: string, signal?: AbortSignal) => Promise<ScmMutationResult>
  /** Unstage the entire index. */
  unstageAll: (path: string, signal?: AbortSignal) => Promise<ScmMutationResult>
  /** Commit the current index with the supplied message. */
  commit: (path: string, message: string, signal?: AbortSignal) => Promise<ScmMutationResult>
}

/** Browser-injected share for the file-tree column. */
export interface WorkspaceFilePanelInjected {
  listWorkspaceFiles: (path: string, signal?: AbortSignal) => Promise<WorkspaceFileTree>
  /** Expand the collapsed rail and switch to the file-tree view. */
  openFiles: () => void
  /** Expand the collapsed rail and switch to the source-control view. */
  openSourceControl: () => void
  /** Source-control verbs used by the Source Control view. */
  sourceControl: WorkspaceSourceControl
  /** Collapse the panel to its rail, closing the preview alongside it. */
  closePanel: () => void
  /** Open the preview column for the just-selected file. */
  openPreview: () => void
  /** Clear the selection and close the preview (workspace switch). */
  closePreview: () => void
}

/** Browser-injected terminal verbs backed by the Host `/terminal` channel. */
export interface WorkspaceTerminal {
  list: (signal?: AbortSignal) => Promise<TerminalSessionInfo[]>
  spawn: (cwd: string, rows: number, cols: number, signal?: AbortSignal) => Promise<TerminalSessionInfo>
  read: (id: string, offset: number, signal?: AbortSignal) => Promise<TerminalReadResult>
  write: (id: string, data: string, signal?: AbortSignal) => Promise<void>
  signal: (id: string, terminalSignal: TerminalSignal, signal?: AbortSignal) => Promise<void>
  close: (id: string, signal?: AbortSignal) => Promise<void>
}

/** Browser-injected share for the bottom terminal dock. */
export interface WorkspaceTerminalPanelInjected {
  terminal: WorkspaceTerminal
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

/** Full bottom-terminal props. */
export type WorkspaceTerminalPanelProps =
  PropsRuntime<'workspace.panel'>
  & PropsStore<ReturnType<typeof createWorkspaceFilesViewStore>>
  & WorkspaceTerminalPanelInjected
  & PropsLocale<'workspace-files'>
