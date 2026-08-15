/**
 * VS Code-like Source Control view. It reads the same porcelain status
 * snapshot as the file tree, groups it into staged/unstaged lists, and drives
 * the Host `/scm` mutation verbs (stage / unstage / commit). Discard, push,
 * and pull are intentionally absent from this first version.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import clsx from 'clsx'
import { IconCheckOutline16, IconRefreshOutline16 } from '@deepseek-ai/dsh-client-ui-primitives'
import type { WorkspaceFileEntry, WorkspaceFileTree } from '../../contract.ts'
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

/** One source-control file row plus its stage/unstage affordance. */
function ScmRow({
  entry, action, onAction, onOpen,
}: {
  entry: WorkspaceFileEntry
  action: 'stage' | 'unstage'
  onAction: (entry: WorkspaceFileEntry) => void
  onOpen: (entry: WorkspaceFileEntry) => void
}) {
  return (
    <div className={clsx(css.scmRow, css.fileRow)}>
      <button type="button" className={css.scmRowMain} onClick={() => { onOpen(entry) }}>
        <span className={css.fileName} title={entry.path}>{entry.path}</span>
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

export function SourceControlPanel({
  rootPath, actions, sourceControl, openPreview, refreshTree, t,
}: SourceControlPanelProps) {
  const [snapshot, setSnapshot] = useState<WorkspaceFileTree | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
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
          {staged.map(entry => (
            <ScmRow
              key={`staged:${entry.path}`}
              entry={entry}
              action="unstage"
              onAction={selected => {
                void run('unstage', async () => { await sourceControl.unstage(rootPath, [selected.path]) })
              }}
              onOpen={openFile}
            />
          ))}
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
          {unstaged.map(entry => (
            <ScmRow
              key={`unstaged:${entry.path}`}
              entry={entry}
              action="stage"
              onAction={selected => {
                void run('stage', async () => { await sourceControl.stage(rootPath, [selected.path]) })
              }}
              onOpen={openFile}
            />
          ))}
        </section>
      )}
    </div>
  )
}
