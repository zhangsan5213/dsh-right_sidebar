/**
 * Shared viewing store for the two workspace-file registrations. Both the
 * file tree (`workspace.files`) and the preview column
 * (`workspace.files.preview`) register the SAME handle, so the renderer's
 * store-instance axis gives them one root-scoped instance — the tree writes
 * the selection and the preview reads it.
 */
import { defineStore, type EngineStoreHandle } from '@deepseek-ai/dsh-client-runtime/client'

/** Preview tab. */
export type WorkspaceFileDetailMode = 'content' | 'diff'

/** Right-panel activity view. */
export type WorkspaceActivityView = 'files' | 'source-control'

/** Selection shared by the tree and preview registrations. */
type WorkspaceFilesViewState = {
  /** Repository-relative selected path; null closes the preview surface. */
  selectedPath: string | null
  /** Absolute workspace root the selected path belongs to. */
  selectedRootPath: string | null
  /** Last tab chosen for the selected file. */
  detailMode: WorkspaceFileDetailMode
  /** Active right-panel activity (tree or source control). */
  activeView: WorkspaceActivityView
  /** Whether the bottom terminal dock is visible. */
  terminalPanelOpen: boolean
}

/** Annotation twin of the actions literal below. */
type WorkspaceFilesViewActions = {
  select: (draft: WorkspaceFilesViewState, path: string, rootPath: string, mode: WorkspaceFileDetailMode) => void
  setDetailMode: (draft: WorkspaceFilesViewState, mode: WorkspaceFileDetailMode) => void
  setActiveView: (draft: WorkspaceFilesViewState, view: WorkspaceActivityView) => void
  setTerminalOpen: (draft: WorkspaceFilesViewState, open: boolean) => void
  clear: (draft: WorkspaceFilesViewState) => void
}

/**
 * Create the workspace-file viewing store handle.
 * @returns the store handle (spec + type + identity + factory in one).
 */
export function createWorkspaceFilesViewStore(): EngineStoreHandle<WorkspaceFilesViewState, WorkspaceFilesViewActions> {
  return defineStore({
    init: (): WorkspaceFilesViewState => ({
      selectedPath: null,
      selectedRootPath: null,
      detailMode: 'content',
      activeView: 'files',
      terminalPanelOpen: false,
    }),
    actions: {
      select: (d, path, rootPath, mode) => {
        d.selectedPath = path
        d.selectedRootPath = rootPath
        d.detailMode = mode
      },
      setDetailMode: (d, mode) => { d.detailMode = mode },
      setActiveView: (d, view) => { d.activeView = view },
      setTerminalOpen: (d, open) => { d.terminalPanelOpen = open },
      clear: (d) => {
        d.selectedPath = null
        d.selectedRootPath = null
      },
    },
  })
}
