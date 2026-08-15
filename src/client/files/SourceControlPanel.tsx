/**
 * VS Code-like Source Control view. It reads the same porcelain status
 * snapshot as the file tree, groups it into staged/unstaged lists, and drives
 * the Host `/scm` mutation verbs (stage / unstage / commit). Discard, push,
 * and pull are intentionally absent from this first version.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import clsx from 'clsx'
import {
  IconCheckOutline16,
  IconChevronRightOutline14,
  IconFolderClose16,
  IconFolderOpen16,
  IconRefreshOutline16,
} from '@deepseek-ai/dsh-client-ui-primitives'
import type { WorkspaceFileEntry, WorkspaceFileTree } from '../../contract.ts'
import { buildWorkspaceFileTree, type WorkspaceFileNode } from './file-tree.ts'
import {
  gitStatusLabel, gitStatusTone, isGitStaged, isGitUntracked, isGitUnstaged,
} from './git-status.ts'
import type { WorkspaceFilePanelProps } from './slots.ts'
import css from './WorkspaceFileExplorer.module.css'

interface SourceControlPanelProps {
  rootPath: string
  actions: WorkspaceFilePanelProps['actions']
  sourceControl: WorkspaceFilePanelProps['sourceControl']
  openPreview: WorkspaceFilePanelProps['openPreview']
  refreshTree: () => void
  t: WorkspaceFilePanelProps['t']
}

const TONE_CLASS = {
  unmerged: css.status_unmerged,
  untracked: css.status_untracked,
  deleted: css.status_deleted,
  added: css.status_added,
  renamed: css.status_renamed,
  modified: css.status_modified,
  other: css.status_other,
} as const

/** Compact status badge shared by both groups. */
function StatusBadge({ status }: { status: string | null }) {
  if (status === null) return null
  return <span className={clsx(css.status, TONE_CLASS[gitStatusTone(status)])}>{gitStatusLabel(status)}</span>
}

type ScmAction = 'stage' | 'unstage'

/** One source-control file row plus its stage/unstage affordance. */
function ScmRow({
  entry, name, depth, action, onAction, onOpen,
}: {
  entry: WorkspaceFileEntry
  name: string
  depth: number
  action: ScmAction
  onAction: (entry: WorkspaceFileEntry) => void
  onOpen: (entry: WorkspaceFileEntry) => void
}) {
  return (
    <div className={clsx(css.scmRow, css.fileRow)} style={{ paddingLeft: `${6 + depth * 14}px` }}>
      <button type="button" className={css.scmRowMain} onClick={() => { onOpen(entry) }}>
        <span className={css.fileSpacer} />
        <span className={css.fileName} title={entry.path}>{name}</span>
        {entry.originalPath !== undefined && (
          <span className={css.scmOriginal} title={entry.originalPath}>← {entry.originalPath}</span>
        )}
        <StatusBadge status={entry.status} />
      </button>
      <button
        type="button"
        className={css.iconButton}
        aria-label={action === 'stage' ? 'Stage' : 'Unstage'}
        title={action === 'stage' ? 'Stage' : 'Unstage'}
        onClick={() => { onAction(entry) }}
      >
        {action === 'stage' ? '+' : '−'}
      </button>
    </div>
  )
}

/** One node of a source-control tree group. */
function ScmTreeNode({
  node, depth, action, expanded, onToggle, onAction, onOpen,
}: {
  node: WorkspaceFileNode
  depth: number
  action: ScmAction
  expanded: ReadonlySet<string>
  onToggle: (path: string) => void
  onAction: (entry: WorkspaceFileEntry) => void
  onOpen: (entry: WorkspaceFileEntry) => void
}): ReactNode {
  if (node.kind === 'dir') {
    const isOpen = expanded.has(node.path)
    return (
      <div key={`dir:${node.path}`}>
        <button
          type="button"
          className={clsx(css.treeRow, css.dirRow)}
          style={{ paddingLeft: `${6 + depth * 14}px` }}
          aria-expanded={isOpen}
          onClick={() => { onToggle(node.path) }}
        >
          <IconChevronRightOutline14 className={clsx(css.chevron, isOpen && css.chevronOpen)} />
          {isOpen ? <IconFolderOpen16 className={css.folderIcon} /> : <IconFolderClose16 className={css.folderIcon} />}
          <span className={css.nodeName}>{node.name}</span>
          {node.dirty && <span className={css.dirtyDot} />}
        </button>
        {isOpen && node.children.map(child => (
          <ScmTreeNode
            key={`node:${child.path}`}
            node={child}
            depth={depth + 1}
            action={action}
            expanded={expanded}
            onToggle={onToggle}
            onAction={onAction}
            onOpen={onOpen}
          />
        ))}
      </div>
    )
  }
  const entry: WorkspaceFileEntry = {
    path: node.path,
    status: node.status,
    ...(node.originalPath === undefined ? {} : { originalPath: node.originalPath }),
  }
  return (
    <ScmRow
      key={`file:${node.path}`}
      entry={entry}
      name={node.name}
      depth={depth + 1}
      action={action}
      onAction={onAction}
      onOpen={onOpen}
    />
  )
}

/** One grouped file list rendered as a collapsible directory tree. */
function ScmTree({
  entries, action, expanded, onToggle, onAction, onOpen,
}: {
  entries: readonly WorkspaceFileEntry[]
  action: ScmAction
  expanded: ReadonlySet<string>
  onToggle: (path: string) => void
  onAction: (entry: WorkspaceFileEntry) => void
  onOpen: (entry: WorkspaceFileEntry) => void
}) {
  const root = useMemo(() => buildWorkspaceFileTree(entries), [entries])
  return (
    <div>
      {root.children.map(node => (
        <ScmTreeNode
          key={`tree:${node.path}`}
          node={node}
          depth={0}
          action={action}
          expanded={expanded}
          onToggle={onToggle}
          onAction={onAction}
          onOpen={onOpen}
        />
      ))}
    </div>
  )
}

export function SourceControlPanel({
  rootPath, actions, sourceControl, openPreview, refreshTree, t,
}: SourceControlPanelProps) {
  const [snapshot, setSnapshot] = useState<WorkspaceFileTree | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
  const request = useRef<AbortController | null>(null)

  const load = useCallback(async () => {
    request.current?.abort()
    const next = new AbortController()
    request.current = next
    setLoading(true)
    setError(null)
    try {
      setSnapshot(await sourceControl.status(rootPath, next.signal))
    } catch (reason: unknown) {
      if (next.signal.aborted) return
      setSnapshot(null)
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      if (!next.signal.aborted) setLoading(false)
    }
  }, [rootPath, sourceControl])

  useEffect(() => {
    void load()
    return () => { request.current?.abort() }
  }, [load])

  const changed = useMemo(
    () => snapshot?.files.filter(entry => entry.status !== null) ?? [],
    [snapshot],
  )
  const staged = useMemo(() => changed.filter(entry => isGitStaged(entry.status)), [changed])
  const unstaged = useMemo(
    () => changed.filter(entry => isGitUnstaged(entry.status) || isGitUntracked(entry.status)),
    [changed],
  )

  const run = useCallback(async (label: string, task: () => Promise<void>) => {
    setBusy(label)
    setError(null)
    try {
      await task()
      await load()
      refreshTree()
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(null)
    }
  }, [load, refreshTree])

  const openFile = useCallback((entry: WorkspaceFileEntry) => {
    actions.select(entry.path, rootPath, 'diff')
    openPreview()
  }, [actions, openPreview, rootPath])

  const toggleDir = useCallback((path: string) => {
    setExpanded((previous) => {
      const next = new Set(previous)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }, [])

  if (loading && snapshot === null) {
    return <div className={css.scmPane}><div className={css.empty}>{t('scm.loading')}</div></div>
  }

  return (
    <div className={css.scmPane}>
      <div className={css.scmCommitBox}>
        <textarea
          className={css.scmMessage}
          value={message}
          placeholder={t('scm.commitPlaceholder')}
          rows={3}
          onChange={(event) => { setMessage(event.currentTarget.value) }}
        />
        <div className={css.scmActions}>
          <button
            type="button"
            className={css.scmAction}
            disabled={busy !== null || message.trim() === '' || staged.length === 0}
            onClick={() => {
              void run('commit', async () => {
                await sourceControl.commit(rootPath, message)
                setMessage('')
              })
            }}
          >
            {t('scm.commit')}
          </button>
          <button
            type="button"
            className={css.iconButton}
            aria-label={t('files.refresh')}
            disabled={busy !== null}
            onClick={() => { void run('refresh', async () => {}) }}
          >
            <IconRefreshOutline16 className={busy === 'refresh' ? css.spinning : undefined} />
          </button>
        </div>
        <div className={css.scmBulkActions}>
          <button
            type="button"
            className={css.scmBulkAction}
            disabled={busy !== null || unstaged.length === 0}
            onClick={() => { void run('stageAll', async () => { await sourceControl.stageAll(rootPath) }) }}
          >
            <IconCheckOutline16 /> {t('scm.stageAll')}
          </button>
          <button
            type="button"
            className={css.scmBulkAction}
            disabled={busy !== null || staged.length === 0}
            onClick={() => { void run('unstageAll', async () => { await sourceControl.unstageAll(rootPath) }) }}
          >
            {t('scm.unstageAll')}
          </button>
        </div>
      </div>

      {error !== null && <div className={css.error}><div>{error}</div></div>}
      {snapshot !== null && changed.length === 0 && <div className={css.empty}>{t('scm.noChanges')}</div>}

      {staged.length > 0 && (
        <section className={css.scmGroup}>
          <div className={css.scmGroupTitle}>
            {t('scm.stagedChanges')} ({staged.length})
            <button
              type="button"
              className={css.scmBulkAction}
              disabled={busy !== null}
              onClick={() => {
                void run('unstageAll', async () => {
                  await sourceControl.unstage(rootPath, staged.map(entry => entry.path))
                })
              }}
            >
              {t('scm.unstageAll')}
            </button>
          </div>
          <ScmTree
            entries={staged}
            action="unstage"
            expanded={expanded}
            onToggle={toggleDir}
            onAction={selected => {
              void run('unstage', async () => { await sourceControl.unstage(rootPath, [selected.path]) })
            }}
            onOpen={openFile}
          />
        </section>
      )}

      {unstaged.length > 0 && (
        <section className={css.scmGroup}>
          <div className={css.scmGroupTitle}>
            {t('scm.changes')} ({unstaged.length})
            <button
              type="button"
              className={css.scmBulkAction}
              disabled={busy !== null}
              onClick={() => {
                void run('stageAll', async () => {
                  await sourceControl.stage(rootPath, unstaged.map(entry => entry.path))
                })
              }}
            >
              {t('scm.stageAll')}
            </button>
          </div>
          <ScmTree
            entries={unstaged}
            action="stage"
            expanded={expanded}
            onToggle={toggleDir}
            onAction={selected => {
              void run('stage', async () => { await sourceControl.stage(rootPath, [selected.path]) })
            }}
            onOpen={openFile}
          />
        </section>
      )}
    </div>
  )
}
