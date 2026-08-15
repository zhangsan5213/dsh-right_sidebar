/**
 * The root entry's transient layout store: panel geometry as plain widths in
 * px (0 = closed). Module level exports the factory only — a module-level
 * handle would pin the store's identity in the module
 * cache (a de-facto singleton surviving plugin reloads). register() receives
 * the factory (exclusive use: the framework instantiates per entry), AppFrame
 * derives its PropsStore share from the return type, and the service face
 * receives the bound actions through the registration's inject hook.
 */
import { defineStore, type EngineStoreHandle } from '@deepseek-ai/dsh-client-runtime/client'
import {
  clampWidth, DETAILS_DEFAULT, DETAILS_MAX, DETAILS_MIN,
  FILES_PANEL_DEFAULT, FILES_PANEL_MAX, FILES_PANEL_MIN,
  FILE_PREVIEW_DEFAULT, FILE_PREVIEW_MAX, FILE_PREVIEW_MIN,
  SIDEBAR_DEFAULT, SIDEBAR_MAX, SIDEBAR_MIN,
} from './columns.ts'

/**
 * Layout store state: panel width preferences in px (0 = closed rail for the side panels), plus the
 * narrow-viewport pair — `narrow` mirrors AppFrame's breakpoint reading
 * (viewport < SIDEBAR_AUTO_COLLAPSE) so toggleSidebar can pick semantics, and
 * `narrowExpanded` is the manual override that re-expands the auto-collapsed
 * sidebar over the squeezed center without rewriting the width preference.
 */
type LayoutState = {
  sidebar: number
  details: number
  files: number
  filePreview: number
  /** True while the frame forced both side panels into their rails for a too-narrow file preview. */
  previewSqueeze: boolean
  /** Sidebar preference captured before {@link previewSqueeze}; restored when the squeeze ends. */
  sidebarBeforeSqueeze: number
  /** File-panel preference captured before {@link previewSqueeze}; restored when the squeeze ends. */
  filesBeforeSqueeze: number
  narrow: boolean
  narrowExpanded: boolean
}

/**
 * Annotation twin of the actions literal below (the export needs a declared
 * return type); drift fails assignability at the defineStore call.
 */
type LayoutActions = {
  setSidebar: (draft: LayoutState, px: number) => void
  setDetails: (draft: LayoutState, px: number) => void
  setFiles: (draft: LayoutState, px: number) => void
  setFilePreview: (draft: LayoutState, px: number) => void
  toggleSidebar: (draft: LayoutState) => void
  toggleFiles: (draft: LayoutState) => void
  setNarrow: (draft: LayoutState, narrow: boolean) => void
  openDetails: (draft: LayoutState) => void
  closeDetails: (draft: LayoutState) => void
  openFiles: (draft: LayoutState) => void
  closeFiles: (draft: LayoutState) => void
  openFilePreview: (draft: LayoutState) => void
  closeFilePreview: (draft: LayoutState) => void
  beginPreviewSqueeze: (draft: LayoutState) => void
  endPreviewSqueeze: (draft: LayoutState) => void
}

/** Restore the two side-panel preferences a preview squeeze captured. */
function restoreSqueezedPanels(d: LayoutState): void {
  if (!d.previewSqueeze) return
  d.sidebar = d.sidebarBeforeSqueeze
  d.files = d.filesBeforeSqueeze
  d.previewSqueeze = false
  d.sidebarBeforeSqueeze = 0
  d.filesBeforeSqueeze = 0
}

/**
 * Create the layout panel store handle. The preference IS the width, so
 * closing a panel forgets its drag width — reopening restores the contract
 * default. Actions are the complete write set: drag writes clamp
 * into the panel's contract range and never cross the open/closed line;
 * open/close transitions write 0 / the default explicitly. Below the
 * auto-collapse breakpoint (AppFrame feeds setNarrow) the sidebar toggle
 * flips the narrowExpanded override instead of the preference.
 * @returns the store handle (spec + type + identity + factory in one).
 */
export function createLayoutStore(): EngineStoreHandle<LayoutState, LayoutActions>  {
  const handle = defineStore({
    init: (): LayoutState => ({
      sidebar: SIDEBAR_DEFAULT,
      details: 0,
      files: 0,
      filePreview: 0,
      previewSqueeze: false,
      sidebarBeforeSqueeze: 0,
      filesBeforeSqueeze: 0,
      narrow: false,
      narrowExpanded: false,
    }),
    actions: {
      setSidebar: (d, px: number) => { d.sidebar = clampWidth(px, SIDEBAR_MIN, SIDEBAR_MAX) },
      setDetails: (d, px: number) => { d.details = clampWidth(px, DETAILS_MIN, DETAILS_MAX) },
      setFiles: (d, px: number) => { d.files = clampWidth(px, FILES_PANEL_MIN, FILES_PANEL_MAX) },
      setFilePreview: (d, px: number) => { d.filePreview = clampWidth(px, FILE_PREVIEW_MIN, FILE_PREVIEW_MAX) },
      // Narrow toggles flip only the override: the width preference survives
      // untouched, so re-widening restores the pre-squeeze layout.
      toggleSidebar: (d) => {
        if (d.narrow) d.narrowExpanded = !d.narrowExpanded
        else d.sidebar = d.sidebar === 0 ? SIDEBAR_DEFAULT : 0
      },
      // The workspace-file rail mirrors the sidebar's open/closed semantics
      // without the narrow-viewport override (no breakpoint auto-collapses it).
      toggleFiles: (d) => { d.files = d.files === 0 ? FILES_PANEL_DEFAULT : 0 },
      // Crossing the breakpoint in either direction drops the override: the
      // narrow default is auto-collapsed, the wide state is the preference.
      setNarrow: (d, narrow: boolean) => {
        if (d.narrow === narrow) return
        d.narrow = narrow
        d.narrowExpanded = false
      },
      openDetails: (d) => { if (d.details === 0) d.details = DETAILS_DEFAULT },
      closeDetails: (d) => { d.details = 0 },
      openFiles: (d) => { if (d.files === 0) d.files = FILES_PANEL_DEFAULT },
      closeFiles: (d) => { d.files = 0 },
      openFilePreview: (d) => { if (d.filePreview === 0) d.filePreview = FILE_PREVIEW_DEFAULT },
      // Closing the preview restores whatever side-panel state the squeeze
      // captured; a preview closed without a squeeze is an idempotent no-op.
      closeFilePreview: (d) => {
        restoreSqueezedPanels(d)
        d.filePreview = 0
      },
      beginPreviewSqueeze: (d) => {
        if (d.previewSqueeze) return
        d.sidebarBeforeSqueeze = d.sidebar
        d.filesBeforeSqueeze = d.files
        d.sidebar = 0
        d.files = 0
        d.previewSqueeze = true
      },
      endPreviewSqueeze: (d) => { restoreSqueezedPanels(d) },
    },
  })
  return handle
}
