/**
 * Workspace-file tree column. ui-layout owns the column geometry and passes
 * `collapsed`/`width` exactly like the left sidebar; this component renders
 * either the 56px rail (one file-tree button) or the full tree with header,
 * Git-status filter, and the interactive rows.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import clsx from 'clsx'
import {
  IconBranchOutline16,
  IconChevronRightOutline14,
  IconCodeOutline16,
  IconCloseOutline16,
  IconFolderClose16,
  IconFolderOpen16,
  IconPanelLeftOutline16,
  IconRefreshOutline16,
  Tooltip,
} from '@deepseek-ai/dsh-client-ui-primitives'
import type { WorkspaceFileTree } from '../../contract.ts'
import { gitStatusLabel, gitStatusTone } from './git-status.ts'
import { SourceControlPanel } from './SourceControlPanel.tsx'
import type { WorkspaceFilePanelProps } from './slots.ts'
import css from './WorkspaceFileExplorer.module.css'

/** Local display tree; directories are synthesized from repository-relative paths. */
interface FileNode {
  name: string
  path: string
  kind: 'dir' | 'file'
  status: string | null
  originalPath?: string
  dirty: boolean
  children: FileNode[]
}

/** Build the local tree once per Host snapshot; directories inherit a dirty mark. */
function buildTree(tree: WorkspaceFileTree): FileNode {
  const root: FileNode = { name: '', path: '', kind: 'dir', status: null, dirty: false, children: [] }
  const dirs = new Map<string, FileNode>()
  for (const entry of tree.files) {
    const parts = entry.path.split('/').filter(Boolean)
    if (parts.length === 0) continue
    let current = root
    let prefix = ''
    for (let index = 0; index < parts.length - 1; index++) {
      const name = parts[index] ?? ''
      prefix = prefix === '' ? name : `${prefix}/${name}`
      let dir = dirs.get(prefix)
      if (dir === undefined) {
        dir = { name, path: prefix, kind: 'dir', status: null, dirty: false, children: [] }
        dirs.set(prefix, dir)
        current.children.push(dir)
      }
      current = dir
    }
    current.children.push({
      name: parts.at(-1) ?? '',
      path: entry.path,
      kind: 'file',
      status: entry.status,
      ...(entry.originalPath === undefined ? {} : { originalPath: entry.originalPath }),
      dirty: entry.status !== null,
      children: [],
    })
  }
  const markDirty = (node: FileNode): boolean => {
    if (node.kind === 'file') return node.dirty
    const childDirty = node.children.some(markDirty)
    node.dirty = childDirty
    return childDirty
  }
  markDirty(root)
  const sortNode = (node: FileNode): void => {
    node.children.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'dir' ? -1 : 1
      return a.name.localeCompare(b.name)
    })
    for (const child of node.children) sortNode(child)
  }
  sortNode(root)
  return root
}

const STATUS_TONE_CLASS = {
  unmerged: css.status_unmerged,
  untracked: css.status_untracked,
  deleted: css.status_deleted,
  added: css.status_added,
  renamed: css.status_renamed,
  modified: css.status_modified,
  other: css.status_other,
} as const

export function WorkspaceFilePanel({
  collapsed,
  width,
  useSessions,
  useWorkspaces,
  useStore,
  actions,
  listWorkspaceFiles,
  openFiles,
  openSourceControl,
  sourceControl,
  closePanel,
  openPreview,
  closePreview,
  t,
}: WorkspaceFilePanelProps) {
  const [tree, setTree] = useState<WorkspaceFileTree | null>(null)
  const [treeLoading, setTreeLoading] = useState(false)
  const [treeError, setTreeError] = useState<string | null>(null)
  const [changesOnly, setChangesOnly] = useState(false)
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
  const treeRequest = useRef<AbortController | null>(null)
  const selectedPath = useStore(s => s.selectedPath)
  const activeView = useStore(s => s.activeView)
  const terminalPanelOpen = useStore(s => s.terminalPanelOpen)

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

  const rootName = useMemo(() => {
    if (rootPath === undefined) return ''
    return rootPath.split(/[\\/]/).filter(Boolean).at(-1) ?? rootPath
  }, [rootPath])

  const loadTree = useCallback(async (path: string) => {
    treeRequest.current?.abort()
    const request = new AbortController()
    treeRequest.current = request
    setTreeLoading(true)
    setTreeError(null)
    try {
      setTree(await listWorkspaceFiles(path, request.signal))
    } catch (error: unknown) {
      if (request.signal.aborted) return
      setTree(null)
      setTreeError(error instanceof Error ? error.message : String(error))
    } finally {
      if (!request.signal.aborted) setTreeLoading(false)
    }
  }, [listWorkspaceFiles])

  // A workspace/session switch invalidates the previous selection and preview.
  const previousRoot = useRef(rootPath)
  useEffect(() => {
    if (previousRoot.current !== undefined && previousRoot.current !== rootPath) {
      closePreview()
      setExpanded(new Set())
    }
    previousRoot.current = rootPath
  }, [closePreview, rootPath])

  useEffect(() => {
    if (collapsed || rootPath === undefined || activeView !== 'files') return
    void loadTree(rootPath)
    return () => { treeRequest.current?.abort() }
  }, [activeView, collapsed, loadTree, rootPath])

  useEffect(() => () => { treeRequest.current?.abort() }, [])

  const root = useMemo(() => tree === null ? null : buildTree(tree), [tree])
  const changedCount = useMemo(
    () => tree?.files.reduce((sum, entry) => sum + (entry.status === null ? 0 : 1), 0) ?? 0,
    [tree],
  )

  const visibleRoot = useMemo(() => {
    if (root === null || !changesOnly) return root
    const filter = (node: FileNode): FileNode | null => {
      if (node.kind === 'file') return node.dirty ? node : null
      const children = node.children.map(filter).filter((child): child is FileNode => child !== null)
      if (children.length === 0 && node.path !== '') return null
      return { ...node, children }
    }
    return filter(root)
  }, [changesOnly, root])

  const toggleDir = useCallback((path: string) => {
    setExpanded((previous) => {
      const next = new Set(previous)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }, [])


  const renderNode = useCallback((node: FileNode, depth: number): ReactNode => {
    const indent = { paddingLeft: `${10 + depth * 14}px` }
    if (node.kind === 'dir') {
      const isOpen = expanded.has(node.path)
      return (
        <div key={`dir:${node.path}`} className={css.nodeWrap}>
          <button
            type="button"
            className={clsx(css.treeRow, css.dirRow)}
            style={indent}
            aria-expanded={isOpen}
            onClick={() => { toggleDir(node.path) }}
          >
            <IconChevronRightOutline14 className={clsx(css.chevron, isOpen && css.chevronOpen)} />
            {isOpen ? <IconFolderOpen16 className={css.folderIcon} /> : <IconFolderClose16 className={css.folderIcon} />}
            <span className={css.nodeName}>{node.name}</span>
            {node.dirty && <span className={css.dirtyDot} title={t('files.changesOnly')} />}
          </button>
          {isOpen && node.children.map(child => renderNode(child, depth + 1))}
        </div>
      )
    }
    const entry = tree?.files.find(file => file.path === node.path) ?? {
      path: node.path,
      status: node.status,
      ...(node.originalPath === undefined ? {} : { originalPath: node.originalPath }),
    }
    return (
      <button
        key={`file:${node.path}`}
        type="button"
        className={clsx(css.treeRow, css.fileRow, selectedPath === node.path && css.selected)}
        style={indent}
        onClick={() => {
          actions.select(entry.path, rootPath ?? '', entry.status === null ? 'content' : 'diff')
          openPreview()
        }}
      >
        <span className={css.fileSpacer} />
        <span className={css.fileName} title={node.path}>{node.name}</span>
        {node.status !== null && (
          <span className={clsx(css.status, STATUS_TONE_CLASS[gitStatusTone(node.status)])}>
            {gitStatusLabel(node.status)}
          </span>
        )}
      </button>
    )
  }, [actions, expanded, openPreview, rootPath, selectedPath, t, tree])

  const scmActive = activeView === 'source-control'
  const refreshTree = useCallback(() => {
    if (rootPath !== undefined) void loadTree(rootPath)
  }, [loadTree, rootPath])

  if (collapsed) {
    return (
      <aside className={css.rail} data-collapsed aria-label={t('files.toggle')}>
        <Tooltip label={t('files.toggle')} side="top" delayMs={500}>
          <button
            type="button"
            className={clsx(css.railButton, activeView === 'files' && css.railButtonActive)}
            aria-label={t('files.toggle')}
            aria-expanded={false}
            onClick={() => { openFiles() }}
          >
            <IconPanelLeftOutline16 className={css.railIcon} />
          </button>
        </Tooltip>
        <Tooltip label={t('activity.sourceControl')} side="top" delayMs={500}>
          <button
            type="button"
            className={clsx(css.railButton, activeView === 'source-control' && css.railButtonActive)}
            aria-label={t('activity.sourceControl')}
            aria-expanded={false}
            onClick={() => { openSourceControl() }}
          >
            <IconBranchOutline16 className={css.railIcon} />
          </button>
        </Tooltip>
        <div className={css.railSpacer} />
        <Tooltip label={t('activity.terminal')} side="top" delayMs={500}>
          <button
            type="button"
            className={clsx(css.railButton, terminalPanelOpen && css.railButtonActive)}
            aria-label={t('activity.terminal')}
            aria-expanded={terminalPanelOpen}
            onClick={() => { actions.setTerminalOpen(!terminalPanelOpen) }}
          >
            <IconCodeOutline16 className={css.railIcon} />
          </button>
        </Tooltip>
      </aside>
    )
  }

  return (
    <aside
      className={css.panel}
      style={{ width }}
      aria-label={scmActive ? t('scm.title') : t('files.title')}
    >
      <header className={css.header}>
        <div className={css.titleGroup}>
          <IconBranchOutline16 className={css.titleIcon} />
          <div className={css.titleText}>
            <div className={css.title}>{scmActive ? t('scm.title') : rootName}</div>
            <div className={css.subtitle} title={rootPath}>{rootPath}</div>
          </div>
        </div>
        <div className={css.headerActions}>
          {!scmActive && (
            <Tooltip label={t('files.refresh')} side="bottom" delayMs={500}>
              <button
                type="button"
                className={css.iconButton}
                aria-label={t('files.refresh')}
                disabled={treeLoading || rootPath === undefined}
                onClick={() => { if (rootPath !== undefined) void loadTree(rootPath) }}
              >
                <IconRefreshOutline16 className={treeLoading ? css.spinning : undefined} />
              </button>
            </Tooltip>
          )}
          <Tooltip label={t('files.close')} side="bottom" delayMs={500}>
            <button
              type="button"
              className={css.iconButton}
              aria-label={t('files.close')}
              onClick={() => { closePanel() }}
            >
              <IconCloseOutline16 />
            </button>
          </Tooltip>
        </div>
      </header>

      {scmActive
        ? rootPath === undefined
          ? <div className={css.treePane}><div className={css.empty}>{t('files.noWorkspace')}</div></div>
          : (
            <SourceControlPanel
              rootPath={rootPath}
              actions={actions}
              sourceControl={sourceControl}
              openPreview={openPreview}
              refreshTree={refreshTree}
              t={t}
            />
          )
        : (
          <>
            <div className={css.toolbar}>
              <label className={css.changesOnly}>
                <input
                  type="checkbox"
                  checked={changesOnly}
                  onChange={(event) => { setChangesOnly(event.currentTarget.checked) }}
                />
                <span>{t('files.changesOnly')}</span>
              </label>
              <span className={css.changedCount}>{t('files.changed', { n: changedCount })}</span>
            </div>

            <div className={css.treePane}>
              {rootPath === undefined && <div className={css.empty}>{t('files.noWorkspace')}</div>}
              {rootPath !== undefined && treeLoading && <div className={css.empty}>{t('files.loading')}</div>}
              {rootPath !== undefined && !treeLoading && treeError !== null && (
                <div className={css.error}>
                  <div>{treeError}</div>
                  <button type="button" onClick={() => { void loadTree(rootPath) }}>{t('files.retry')}</button>
                </div>
              )}
              {rootPath !== undefined && !treeLoading && treeError === null && visibleRoot !== null && (
                <div className={css.tree} role="tree">
                  {visibleRoot.children.map(node => renderNode(node, 0))}
                  {visibleRoot.children.length === 0 && <div className={css.empty}>{t('files.empty')}</div>}
                </div>
              )}
              {tree !== null && tree.truncated && (
                <div className={css.truncated}>{t('files.truncated', { n: tree.files.length })}</div>
              )}
            </div>
          </>
        )}

      <div className={css.activityBar} role="tablist" aria-label="Workspace activities">
        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'files'}
          className={clsx(css.activityButton, activeView === 'files' && css.activityButtonActive)}
          aria-label={t('files.toggle')}
          onClick={() => { actions.setActiveView('files') }}
        >
          <IconPanelLeftOutline16 />
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={scmActive}
          className={clsx(css.activityButton, scmActive && css.activityButtonActive)}
          aria-label={t('activity.sourceControl')}
          onClick={() => { actions.setActiveView('source-control') }}
        >
          <IconBranchOutline16 />
        </button>
      </div>
    </aside>
  )
}
