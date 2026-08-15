/**
 * Browser half of the workspace-file explorer. Two registrations share one
 * viewing store: the file tree fills ui-layout's `workspace.files` column and
 * the content/diff surface fills `workspace.files.preview`. All
 * Git/filesystem work stays in the host half; this bundle renders and calls
 * the package's dedicated Connection RPC channel.
 */
import type { BoundActions } from '@deepseek-ai/dsh-client-ui-slots'
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
// Type-only: pulls the locale Context merge (ctx.locale).
import type {} from '@deepseek-ai/dsh-client-locale/client'
// Type-only: pulls ui-layout's slot and ctx.layout merges.
import type {} from '../layout/index.ts'
import type { ConnectionHandle } from '@deepseek-ai/dsh-api-remotes/client'
import type {
  ScmEndpoint, ScmMutationResult, ScmPayloads,
  TerminalEndpoint, TerminalPayloads, TerminalReadResult, TerminalSessionInfo, TerminalSignal,
  WorkspaceFileContent, WorkspaceFileDiff, WorkspaceFilesEndpoint,
  WorkspaceFilesPayloads, WorkspaceFileTree,
} from '../../contract.ts'
import { SCM_CHANNEL, TERMINAL_CHANNEL, WORKSPACE_FILES_CHANNEL } from '../../contract.ts'
import { createWorkspaceFilesViewStore } from './stores.ts'
import type {
  WorkspaceFilePanelInjected, WorkspaceFilePreviewInjected, WorkspaceTerminalPanelInjected,
} from './slots.ts'
import { WorkspaceFilePanel } from './WorkspaceFilePanel.tsx'
import { WorkspaceFilePreview } from './WorkspaceFilePreview.tsx'
import { TerminalPanel } from '../terminal/TerminalPanel.tsx'
import { en, zh, type WorkspaceFilesKey } from './locales.ts'

export type {
  WorkspaceFilePanelInjected, WorkspaceFilePanelProps,
  WorkspaceFilePreviewInjected, WorkspaceFilePreviewProps,
  WorkspaceTerminal, WorkspaceTerminalPanelInjected, WorkspaceTerminalPanelProps,
} from './slots.ts'
export type {
  WorkspaceActivityView, WorkspaceFileDetailMode, createWorkspaceFilesViewStore,
} from './stores.ts'
export type { WorkspaceFilesKey } from './locales.ts'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** The workspace-file explorer copy. */
    'workspace-files': WorkspaceFilesKey
  }
}

/** Dictionary namespace owned by this plugin. */
const NS = 'workspace-files'

/** Services required before the two column registrations can mount. */
export const inject = ['connection', 'slots', 'locale', 'layout']

/** Shared result unwrapping for the host RPC channel. */
async function callWorkspaceFiles<E extends WorkspaceFilesEndpoint>(
  connection: ConnectionHandle,
  endpoint: E,
  payload: WorkspaceFilesPayloads[E],
  signal?: AbortSignal,
): Promise<unknown> {
  const result = await connection.rpc.call(WORKSPACE_FILES_CHANNEL, endpoint, payload, signal)
  if (!result.ok) throw new Error(result.error.message)
  return result.value
}

/** Shared result unwrapping for the terminal RPC channel. */
async function callTerminal<E extends TerminalEndpoint>(
  connection: ConnectionHandle,
  endpoint: E,
  payload: TerminalPayloads[E],
  signal?: AbortSignal,
): Promise<unknown> {
  const result = await connection.rpc.call(TERMINAL_CHANNEL, endpoint, payload, signal)
  if (!result.ok) throw new Error(result.error.message)
  return result.value
}

/** Shared result unwrapping for the source-control RPC channel. */
async function callScm<E extends ScmEndpoint>(
  connection: ConnectionHandle,
  endpoint: E,
  payload: ScmPayloads[E],
  signal?: AbortSignal,
): Promise<unknown> {
  const result = await connection.rpc.call(SCM_CHANNEL, endpoint, payload, signal)
  if (!result.ok) throw new Error(result.error.message)
  return result.value
}

/**
 * Register the file-tree column and the preview column once ui-layout declares
 * their slots.
 * @param ctx - client root context.
 */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'workspace-files: dictionaries')
  const connection = ctx.get('connection') as unknown as ConnectionHandle
  const viewStore = createWorkspaceFilesViewStore()
  const listWorkspaceFiles = async (path: string, signal?: AbortSignal): Promise<WorkspaceFileTree> =>
    await callWorkspaceFiles(connection, 'tree', { path }, signal) as WorkspaceFileTree
  const readWorkspaceFile = async (path: string, relativePath: string, signal?: AbortSignal): Promise<WorkspaceFileContent> =>
    await callWorkspaceFiles(connection, 'read', { path, relativePath }, signal) as WorkspaceFileContent
  const workspaceFileDiff = async (path: string, relativePath: string, signal?: AbortSignal): Promise<WorkspaceFileDiff> =>
    await callWorkspaceFiles(connection, 'diff', { path, relativePath }, signal) as WorkspaceFileDiff
  const terminal = {
    list: async (signal?: AbortSignal) =>
      await callTerminal(connection, 'list', {}, signal) as TerminalSessionInfo[],
    spawn: async (cwd: string, rows: number, cols: number, signal?: AbortSignal) =>
      await callTerminal(connection, 'spawn', { cwd, rows, cols }, signal) as TerminalSessionInfo,
    read: async (id: string, offset: number, signal?: AbortSignal) =>
      await callTerminal(connection, 'read', { id, offset }, signal) as TerminalReadResult,
    write: async (id: string, data: string, signal?: AbortSignal) => {
      await callTerminal(connection, 'write', { id, data }, signal)
    },
    signal: async (id: string, terminalSignal: TerminalSignal, signal?: AbortSignal) => {
      await callTerminal(connection, 'signal', { id, signal: terminalSignal }, signal)
    },
    close: async (id: string, signal?: AbortSignal) => {
      await callTerminal(connection, 'close', { id }, signal)
    },
  }

  ctx.slots.inject('workspace.files', () => ctx.slots.register(
    {
      name: 'workspace.files',
      store: viewStore,
      locale: NS,
      inject: (actions: BoundActions<typeof viewStore>): WorkspaceFilePanelInjected => ({
        listWorkspaceFiles,
        openFiles: () => {
          actions.setActiveView('files')
          ctx.layout.openFiles()
        },
        openSourceControl: () => {
          actions.setActiveView('source-control')
          ctx.layout.openFiles()
        },
        sourceControl: {
          status: async (path, signal) =>
            await callScm(connection, 'status', { path }, signal) as WorkspaceFileTree,
          stage: async (path, files, signal) =>
            await callScm(connection, 'stage', { path, files }, signal) as ScmMutationResult,
          unstage: async (path, files, signal) =>
            await callScm(connection, 'unstage', { path, files }, signal) as ScmMutationResult,
          stageAll: async (path, signal) =>
            await callScm(connection, 'stageAll', { path }, signal) as ScmMutationResult,
          unstageAll: async (path, signal) =>
            await callScm(connection, 'unstageAll', { path }, signal) as ScmMutationResult,
          commit: async (path, message, signal) =>
            await callScm(connection, 'commit', { path, message }, signal) as ScmMutationResult,
        },
        closePanel: () => {
          actions.clear()
          ctx.layout.closeFilePreview()
          ctx.layout.closeFiles()
        },
        openPreview: () => { ctx.layout.openFilePreview() },
        closePreview: () => {
          actions.clear()
          ctx.layout.closeFilePreview()
        },
      }),
    },
    WorkspaceFilePanel,
  ))

  ctx.slots.inject('workspace.panel', () => ctx.slots.register(
    {
      name: 'workspace.panel',
      store: viewStore,
      locale: NS,
      inject: (): WorkspaceTerminalPanelInjected => ({ terminal }),
    },
    TerminalPanel,
  ))

  ctx.slots.inject('workspace.files.preview', () => ctx.slots.register(
    {
      name: 'workspace.files.preview',
      store: viewStore,
      locale: NS,
      inject: (actions: BoundActions<typeof viewStore>): WorkspaceFilePreviewInjected => ({
        readWorkspaceFile,
        workspaceFileDiff,
        closePreview: () => {
          actions.clear()
          ctx.layout.closeFilePreview()
        },
      }),
    },
    WorkspaceFilePreview,
  ))
}
