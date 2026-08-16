/**
 * Bottom terminal dock. One TerminalPanel instance owns the xterm.js
 * terminals, so they stay mounted (and retain scrollback) while the dock is
 * hidden. Host PTY output is polled through the unary /terminal RPC channel.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import clsx from 'clsx'
import { FitAddon } from '@xterm/addon-fit'
import { IconCloseOutline16, IconPlusOutline16 } from '@deepseek-ai/dsh-client-ui-primitives'
import { Terminal } from '@xterm/xterm'
import type { TerminalSessionInfo } from '../../contract.ts'
import type { WorkspaceTerminalPanelProps } from '../files/slots.ts'
import './xterm.global.css'
import css from './TerminalPanel.module.css'

const POLL_MS = 80
const TERMINAL_ROWS = 24
const TERMINAL_COLS = 80
const TERMINAL_DEFAULT_HEIGHT = 280
const TERMINAL_MIN_HEIGHT = 140
const TERMINAL_MAX_FRAME_GAP = 120

interface TerminalHandle {
  term: Terminal
  fit: FitAddon
  offset: number
}

/** Fit the viewport vertically but keep the PTY's columns so watch-like
 *  full-screen text does not wrap against a mismatched width. */
function fitTerminal(handle: TerminalHandle): void {
  handle.fit.fit()
  const dims = handle.fit.proposeDimensions()
  if (dims !== undefined) handle.term.resize(TERMINAL_COLS, dims.rows)
}

export function TerminalPanel({
  useStore,
  useSessions,
  useWorkspaces,
  actions,
  terminal,
  t,
}: WorkspaceTerminalPanelProps) {
  const open = useStore(s => s.terminalPanelOpen)
  const [sessions, setSessions] = useState<TerminalSessionInfo[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [spawning, setSpawning] = useState(false)
  const [height, setHeight] = useState(TERMINAL_DEFAULT_HEIGHT)
  const [resizing, setResizing] = useState(false)
  const terminals = useRef(new Map<string, TerminalHandle>())
  const resize = useRef({ startY: 0, startHeight: TERMINAL_DEFAULT_HEIGHT })
  const autoSpawned = useRef(false)

  const sessionCwd = useSessions(s => s.current === undefined ? undefined : s.byId[s.current]?.cwd)
  const workspaces = useWorkspaces(s => s.items)
  const recentWorkspaceId = useWorkspaces(s => s.recentWorkspaceId)
  const rootPath = useMemo(() => {
    if (sessionCwd !== undefined && sessionCwd !== '') return sessionCwd
    if (workspaces.length > 0) {
      const recent = workspaces.find(workspace => workspace.workspaceId === recentWorkspaceId)
      return (recent ?? workspaces[0])?.path
    }
    return undefined
  }, [recentWorkspaceId, sessionCwd, workspaces])

  const attach = useCallback((id: string, element: HTMLDivElement | null) => {
    if (element === null) return
    if (terminals.current.has(id)) return
    const term = new Terminal({
      rows: TERMINAL_ROWS,
      cols: TERMINAL_COLS,
      cursorBlink: true,
      convertEol: false,
      fontSize: 12,
      lineHeight: 1.2,
      fontFamily: 'var(--ds-font-family-code, monospace)',
      theme: {
        background: '#101418',
        foreground: '#d4d4d4',
        cursor: '#d4d4d4',
        cursorAccent: '#101418',
        black: '#000000',
        red: '#cd3131',
        green: '#0dbc79',
        yellow: '#e5e510',
        blue: '#2472c8',
        magenta: '#bc3fbc',
        cyan: '#11a8cd',
        white: '#e5e5e5',
        brightBlack: '#666666',
        brightRed: '#f14c4c',
        brightGreen: '#23d18b',
        brightYellow: '#f5f543',
        brightBlue: '#3b8eea',
        brightMagenta: '#d670d6',
        brightCyan: '#29b8db',
        brightWhite: '#ffffff',
      },
    })
    const fit = new FitAddon()
    term.loadAddon(fit)
    term.onData(data => { void terminal.write(id, data) })
    term.open(element)
    fitTerminal({ term, fit, offset: 0 })
    terminals.current.set(id, { term, fit, offset: 0 })
  }, [terminal])

  const clampHeight = useCallback((next: number) => {
    const max = Math.max(TERMINAL_MIN_HEIGHT, window.innerHeight - TERMINAL_MAX_FRAME_GAP)
    return Math.min(max, Math.max(TERMINAL_MIN_HEIGHT, Math.round(next)))
  }, [])

  const onResizePointerDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    resize.current = { startY: event.clientY, startHeight: height }
    setResizing(true)
  }, [height])

  const onResizePointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    setHeight(clampHeight(resize.current.startHeight + resize.current.startY - event.clientY))
  }, [clampHeight])

  const onResizePointerUp = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    event.currentTarget.releasePointerCapture(event.pointerId)
    setResizing(false)
  }, [])

  const spawn = useCallback(async () => {
    if (rootPath === undefined || spawning) return
    setSpawning(true)
    setError(null)
    try {
      const info = await terminal.spawn(rootPath, TERMINAL_ROWS, TERMINAL_COLS)
      setSessions(previous => [...previous, info])
      setActiveId(info.id)
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setSpawning(false)
    }
  }, [rootPath, spawning, terminal])

  useEffect(() => {
    if (open && rootPath !== undefined && !autoSpawned.current && sessions.length === 0 && !spawning) {
      autoSpawned.current = true
      void spawn()
    }
  }, [open, rootPath, sessions.length, spawn, spawning])

  // Re-fit the active xterm whenever the dock opens, switches tabs, or its
  // height changes (the drag handle updates `height`, which must feed xterm's
  // viewport so no white gap remains under the terminal).
  useEffect(() => {
    // Keep the terminal stable while dragging; only re-fit once the pointer
    // releases so xterm does not jump row-by-row under the cursor.
    if (!open || resizing) return
    const raf = requestAnimationFrame(() => {
      const id = activeId ?? sessions[0]?.id
      const handle = id === undefined ? undefined : terminals.current.get(id)
      if (handle !== undefined) fitTerminal(handle)
    })
    return () => { cancelAnimationFrame(raf) }
  }, [activeId, height, open, resizing, sessions])

  // Poll only the active terminal while the dock is visible.
  useEffect(() => {
    if (!open || activeId === null) return
    let disposed = false
    let busy = false
    const tick = async () => {
      if (busy || disposed) return
      busy = true
      try {
        const handle = terminals.current.get(activeId)
        if (handle === undefined) return
        const result = await terminal.read(activeId, handle.offset)
        if (disposed) return
        if (result.text.length > 0) handle.term.write(result.text)
        if (result.truncated) handle.term.clear()
        handle.offset = result.nextOffset
        if (result.exited) {
          setSessions(previous => previous.map(info => info.id === activeId
            ? { ...info, exited: true }
            : info))
        }
      } catch (reason: unknown) {
        if (disposed) return
        setError(reason instanceof Error ? reason.message : String(reason))
      } finally {
        busy = false
      }
    }
    const interval = setInterval(() => { void tick() }, POLL_MS)
    void tick()
    return () => {
      disposed = true
      clearInterval(interval)
    }
  }, [activeId, open, terminal])

  const closeSession = useCallback(async (id: string) => {
    const handle = terminals.current.get(id)
    handle?.term.dispose()
    terminals.current.delete(id)
    const remaining = sessions.filter(info => info.id !== id)
    setSessions(remaining)
    if (activeId === id) setActiveId(remaining[0]?.id ?? null)
    if (remaining.length === 0) actions.setTerminalOpen(false)
    try {
      await terminal.close(id)
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : String(reason))
    }
  }, [actions, activeId, sessions, terminal])

  // Host-side teardown on unload; xterm instances are disposed here as well.
  useEffect(() => () => {
    for (const [id, handle] of terminals.current) {
      handle.term.dispose()
      void terminal.close(id)
    }
    terminals.current.clear()
  }, [terminal])

  return (
    <section className={css.panel} style={{ display: open ? 'flex' : 'none', height: `${height}px` }} data-terminal-open={open || undefined}>
      <div
        className={css.resizeHandle}
        onPointerDown={onResizePointerDown}
        onPointerMove={onResizePointerMove}
        onPointerUp={onResizePointerUp}
        onDoubleClick={() => { setHeight(TERMINAL_DEFAULT_HEIGHT) }}
      />
      <header className={css.header}>
        <div className={css.tabs}>
          {sessions.map((info, index) => (
            <div
              key={info.id}
              className={clsx(css.tab, info.id === (activeId ?? sessions[0]?.id) && css.tabActive)}
            >
              <button
                type="button"
                className={css.tabMain}
                onClick={() => { setActiveId(info.id) }}
              >
                <span className={css.tabTitle}>{t('terminal.title')} {index + 1}</span>
                <span className={clsx(css.tabStatus, info.exited && css.tabStatusExited)} />
              </button>
              <button
                type="button"
                className={css.tabClose}
                aria-label={t('terminal.close')}
                onClick={() => { void closeSession(info.id) }}
              >
                <IconCloseOutline16 />
              </button>
            </div>
          ))}
        </div>
        <div className={css.headerActions}>
          <button
            type="button"
            className={css.iconButton}
            aria-label={t('terminal.new')}
            disabled={spawning || rootPath === undefined}
            onClick={() => { void spawn() }}
          >
            <IconPlusOutline16 />
          </button>
          <button
            type="button"
            className={css.iconButton}
            aria-label={t('terminal.hide')}
            onClick={() => { actions.setTerminalOpen(false) }}
          >
            <IconCloseOutline16 />
          </button>
        </div>
      </header>

      {error !== null && <div className={css.error}>{error}</div>}
      {sessions.length === 0 && rootPath === undefined && <div className={css.empty}>{t('terminal.placeholder')}</div>}
      {sessions.length === 0 && rootPath !== undefined && spawning && <div className={css.empty}>{t('terminal.spawning')}</div>}

      <div className={css.bodies}>
        {sessions.map(info => (
          <div
            key={info.id}
            className={css.body}
            style={{ display: info.id === (activeId ?? sessions[0]?.id) ? 'block' : 'none' }}
            ref={element => { attach(info.id, element) }}
          />
        ))}
      </div>
    </section>
  )
}
