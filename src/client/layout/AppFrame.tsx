/**
 * Five-column shell frame, registered into the built-in 'root' slot (the web
 * shell renders only 'root'). Owns the grid tracks (sidebar | center |
 * file preview | workspace files | details), the drag handles (pointer
 * capture + rAF throttle), the concession chain (columns.ts), and the
 * child-slot render decisions. Sidebar and workspace-file slots render HERE
 * with live parameters from the concession solve; the session-aware
 * occupants render in fixed column positions. Pure component: everything
 * arrives through the framework shares — zero cordis or framework imports,
 * zero self-made hooks.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { PropsRenderSlots, PropsRuntime, PropsStore } from '@deepseek-ai/dsh-client-ui-slots'
import {
  computeFrameColumns, SIDEBAR_AUTO_COLLAPSE, SIDEBAR_DEFAULT,
} from './columns.ts'
import type { createLayoutStore } from './stores.ts'
import css from './AppFrame.module.css'

/** Full composed props: runtime share + child-slot render share + store share. */
export type AppFrameProps =
  & PropsRuntime<'root'>
  & PropsRenderSlots<
    'sidebar' | 'conversation' | 'workspace.files' | 'workspace.files.preview' | 'workspace.panel' | 'details' | 'shell.overlay'
  >
  & PropsStore<ReturnType<typeof createLayoutStore>>

/** Center column grid item (session-body building block). */
function CenterColumn(props: { children?: ReactNode }) {
  return <div className={css.centerCol}>{props.children}</div>
}

/** Workspace-file preview column; width 0 keeps the subtree mounted. */
function FilePreviewColumn(props: { children?: ReactNode }) {
  return <div className={css.filePreviewCol}>{props.children}</div>
}

/** Workspace-file tree column; its rail keeps the subtree mounted when collapsed. */
function FilesColumn(props: { children?: ReactNode }) {
  return <div className={css.filesCol}>{props.children}</div>
}

/** Details column grid item; width 0 keeps the subtree mounted (never unmount on close). */
function DetailsColumn(props: { children?: ReactNode }) {
  return <div className={css.detailsCol}>{props.children}</div>
}

/** One frame drag-handle side. */
type HandleSide = 'sidebar' | 'filePreview' | 'files' | 'details'

/**
 * One drag handle: pointer capture, rAF-throttled dx reports against the drag-start origin.
 * `side` keys the hover-reveal CSS to the owning column.
 */
function DragHandle(props: { side: HandleSide; left: number; onStart: () => void; onDrag: (dx: number) => void; onEnd: () => void }) {
  const [dragging, setDragging] = useState(false)
  const origin = useRef(0)
  const latest = useRef(0)
  const frame = useRef<number | null>(null)
  const callbacks = useRef({ onStart: props.onStart, onDrag: props.onDrag, onEnd: props.onEnd })
  callbacks.current = { onStart: props.onStart, onDrag: props.onDrag, onEnd: props.onEnd }

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    origin.current = e.clientX
    latest.current = e.clientX
    callbacks.current.onStart()
    setDragging(true)
  }, [])
  const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    latest.current = e.clientX
    frame.current ??= requestAnimationFrame(() => {
      frame.current = null
      callbacks.current.onDrag(latest.current - origin.current)
    })
  }, [])
  const onPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    e.currentTarget.releasePointerCapture(e.pointerId)
    if (frame.current !== null) { cancelAnimationFrame(frame.current); frame.current = null }
    callbacks.current.onDrag(latest.current - origin.current)
    setDragging(false)
    callbacks.current.onEnd()
  }, [])

  return (
    <div
      className={css.handle}
      style={{ left: props.left }}
      data-side={props.side}
      data-dragging={dragging || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    />
  )
}

/** The five-column frame (see module doc). */
export function AppFrame({
  useStore,
  useSessions,
  actions,
  renderSlot,
}: AppFrameProps) {
  const panels = useStore(s => s)
  const detailsSession = useSessions((s) => {
    const current = s.current
    return current !== undefined && s.byId[current]?.blank === false ? current : undefined
  })
  const frameRef = useRef<HTMLDivElement | null>(null)
  const dockRef = useRef<HTMLDivElement | null>(null)
  const [viewport, setViewport] = useState(() => window.innerWidth)
  const [terminalHeight, setTerminalHeight] = useState(0)

  const lastSession = useRef(detailsSession)
  useLayoutEffect(() => {
    if (detailsSession === undefined) return
    if (lastSession.current !== undefined && lastSession.current !== detailsSession) {
      actions.closeDetails()
    }
    lastSession.current = detailsSession
  }, [actions, detailsSession])

  // Track the frame's own box (not the window): rAF-throttled ResizeObserver.
  useEffect(() => {
    const el = frameRef.current
    /* v8 ignore next -- the ref is always attached by effect time: the frame div renders unconditionally. */
    if (el === null) return
    let raf: number | null = null
    const observer = new ResizeObserver(() => {
      raf ??= requestAnimationFrame(() => {
        raf = null
        const width = el.getBoundingClientRect().width
        if (width > 0) setViewport(width)
      })
    })
    observer.observe(el)
    return () => {
      observer.disconnect()
      if (raf !== null) cancelAnimationFrame(raf)
    }
  }, [])

  // The bottom dock owns its open/close and height. The slot wrapper is
  // `display: contents`, so walk through those wrappers and measure the real
  // occupant box; after the row is sized the dock's own box is no longer a
  // trustworthy signal. Watch occupant style mutations for open/close changes.
  useEffect(() => {
    const dock = dockRef.current
    /* v8 ignore next -- the ref is always attached by effect time. */
    if (dock === null) return
    let occupant: Element | null = null
    const resolveOccupant = (): Element | null => {
      let node: Element | null = dock.firstElementChild
      while (node instanceof HTMLElement && node.firstElementChild !== null && getComputedStyle(node).display === 'contents') {
        node = node.firstElementChild
      }
      return node
    }
    const measure = () => {
      occupant = resolveOccupant()
      const height = occupant instanceof HTMLElement ? occupant.getBoundingClientRect().height : 0
      setTerminalHeight(height)
    }
    const resize = new ResizeObserver(() => {
      const next = resolveOccupant()
      if (next !== null && next !== occupant) resize.observe(next)
      measure()
    })
    occupant = resolveOccupant()
    if (occupant !== null) resize.observe(occupant)
    const mutations = new MutationObserver(measure)
    mutations.observe(dock, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['style', 'data-terminal-open'],
    })
    measure()
    return () => {
      resize.disconnect()
      mutations.disconnect()
    }
  }, [])

  // Narrow viewports auto-collapse the sidebar; the store mirror keeps
  // toggleSidebar's semantics right (narrow toggles flip the manual
  // re-expand override, stores.ts). The workspace-file panel keeps its own
  // user-controlled rail and is not part of that breakpoint policy.
  const narrow = viewport < SIDEBAR_AUTO_COLLAPSE
  useEffect(() => { actions.setNarrow(narrow) }, [actions, narrow])

  // A requested-but-too-narrow preview temporarily forces BOTH side panels
  // into their rails. The store keeps the preferences they had before the
  // squeeze; closing the preview or re-widening the window restores them.
  const previewRequested = panels.filePreview > 0
  const squeezeActive = panels.previewSqueeze
  const sidebarCollapsed = squeezeActive || (narrow ? !panels.narrowExpanded : panels.sidebar === 0)
  const sidebarPreference = sidebarCollapsed
    ? 0
    : panels.sidebar === 0 ? SIDEBAR_DEFAULT : panels.sidebar
  const filesCollapsed = squeezeActive || panels.files === 0
  const detailsPreference = detailsSession === undefined ? 0 : panels.details
  const cols = computeFrameColumns(
    viewport,
    sidebarPreference,
    filesCollapsed ? 0 : panels.files,
    panels.filePreview,
    detailsPreference,
  )

  // The same solve over the captured pre-squeeze preferences. Once THIS solve
  // can show the preview, the squeeze is no longer needed and the frame
  // restores both side panels.
  const normalSidebarPreference = narrow
    ? (panels.narrowExpanded
      ? panels.sidebarBeforeSqueeze === 0 ? SIDEBAR_DEFAULT : panels.sidebarBeforeSqueeze
      : 0)
    : panels.sidebarBeforeSqueeze
  const normalCols = computeFrameColumns(
    viewport,
    normalSidebarPreference,
    panels.filesBeforeSqueeze,
    panels.filePreview,
    detailsPreference,
  )

  useLayoutEffect(() => {
    if (!previewRequested) {
      if (squeezeActive) actions.endPreviewSqueeze()
      return
    }
    if (!squeezeActive) {
      // The ordinary solve auto-closed the preview: collapse the rails instead.
      if (cols.filePreview === 0) actions.beginPreviewSqueeze()
    } else if (normalCols.filePreview > 0) {
      // The window grew enough for the previous side-panel state again.
      actions.endPreviewSqueeze()
    }
  }, [actions, cols.filePreview, normalCols.filePreview, previewRequested, squeezeActive])

  const colsRef = useRef(cols)
  colsRef.current = cols

  // The drag base is the rendered width captured at drag start (grabbing a
  // concession-clamped panel must not jump back to the stored preference);
  // it stays frozen for the whole gesture so dx deltas do not compound.
  const sidebarBase = useRef(0)
  const filesBase = useRef(0)
  const filePreviewBase = useRef(0)
  const detailsBase = useRef(0)
  // Track-level transitions pause for the whole gesture: eased tracks would
  // detach the column edge from the pointer (AppFrame.module.css).
  const [dragging, setDragging] = useState(false)
  const onDragEnd = useCallback(() => { setDragging(false) }, [])
  const onSidebarStart = useCallback(() => { sidebarBase.current = colsRef.current.sidebar; setDragging(true) }, [])
  const onFilesStart = useCallback(() => { filesBase.current = colsRef.current.files; setDragging(true) }, [])
  const onFilePreviewStart = useCallback(() => { filePreviewBase.current = colsRef.current.filePreview; setDragging(true) }, [])
  const onDetailsStart = useCallback(() => { detailsBase.current = colsRef.current.details; setDragging(true) }, [])
  const onSidebarDrag = useCallback((dx: number) => {
    actions.setSidebar(sidebarBase.current + dx)
  }, [actions])
  // The files handle sits on the panel's LEFT edge: dragging right shrinks.
  const onFilesDrag = useCallback((dx: number) => {
    actions.setFiles(filesBase.current - dx)
  }, [actions])
  // The preview handle sits on the preview's LEFT edge, exactly like the
  // details handle: dragging left widens the panel, dragging right narrows.
  const onFilePreviewDrag = useCallback((dx: number) => {
    actions.setFilePreview(filePreviewBase.current - dx)
  }, [actions])
  const onDetailsDrag = useCallback((dx: number) => {
    actions.setDetails(detailsBase.current - dx)
  }, [actions])

  return (
    <div
      ref={frameRef}
      className={css.frame}
      style={{
        gridTemplateRows: `minmax(0, 1fr) ${terminalHeight}px`,
      }}
      data-sidebar-collapsed={sidebarCollapsed || undefined}
      data-files-collapsed={filesCollapsed || undefined}
      data-file-preview-collapsed={cols.filePreview === 0 || undefined}
      data-details-collapsed={cols.details === 0 || undefined}
      data-terminal-open={terminalHeight > 0 || undefined}
      data-dragging={dragging || undefined}
    >
      <div
        className={css.mainRow}
        style={{
          gridTemplateColumns: [
            `${cols.sidebar}px`,
            'minmax(0, 1fr)',
            `${cols.filePreview}px`,
            `${cols.files}px`,
            `${cols.details}px`,
          ].join(' '),
        }}
      >
        <div className={css.sidebarCol}>
          {/* Render-site slot call with live concession output: a closed
              sidebar keeps the mounted slot at the compact-rail width, and the
              component sees its rendered state as owner params decided here. */}
          {renderSlot('sidebar', {
            collapsed: sidebarCollapsed,
            width: cols.sidebar,
          })}
        </div>
        <>
          {/* All four right-of-center occupants stay at fixed tree positions
              from first paint — no loading gate. The conversation is
              session-maybe; strict session entries render empty while no
              session is current, and the root-scoped file slots stay mounted
              even at zero width. */}
          <CenterColumn>{renderSlot('conversation', {})}</CenterColumn>
          <FilePreviewColumn>{renderSlot('workspace.files.preview', {})}</FilePreviewColumn>
          <FilesColumn>{renderSlot('workspace.files', {
            collapsed: filesCollapsed,
            width: cols.files,
          })}</FilesColumn>
          <DetailsColumn>{renderSlot('details', {})}</DetailsColumn>
        </>
        {/* Collapsed rails are fixed-width: no resize handle while closed. */}
        {!sidebarCollapsed && <DragHandle side="sidebar" left={cols.sidebar} onStart={onSidebarStart} onDrag={onSidebarDrag} onEnd={onDragEnd} />}
        {cols.filePreview > 0 && (
          <DragHandle
            side="filePreview"
            left={viewport - cols.filePreview - cols.files - cols.details}
            onStart={onFilePreviewStart}
            onDrag={onFilePreviewDrag}
            onEnd={onDragEnd}
          />
        )}
        {!filesCollapsed && (
          <DragHandle
            side="files"
            left={viewport - cols.files - cols.details}
            onStart={onFilesStart}
            onDrag={onFilesDrag}
            onEnd={onDragEnd}
          />
        )}
        {cols.details > 0 && (
          <DragHandle side="details" left={viewport - cols.details} onStart={onDetailsStart} onDrag={onDetailsDrag} onEnd={onDragEnd} />
        )}
      </div>
      <div ref={dockRef} className={css.panelDock} data-shell-panel>
        {renderSlot('workspace.panel', {})}
      </div>
      <div className={css.overlayLayer} data-shell-overlay>
        {renderSlot('shell.overlay', {})}
      </div>
    </div>
  )
}
