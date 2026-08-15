/**
 * File-preview column: reads the shared viewing store's selection and renders
 * the Content/Diff tabs. The tree column writes the selection and opens this
 * column through ctx.layout; this component only renders the selected file.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import clsx from 'clsx'
import { IconCloseOutline16 } from '@deepseek-ai/dsh-client-ui-primitives'
import type { WorkspaceFilePreviewProps } from './slots.ts'
import css from './WorkspaceFileExplorer.module.css'

interface DetailState {
  loading: boolean
  content: string | null
  binary: boolean
  truncated: boolean
  diff: string | null
  contentError: string | null
  diffError: string | null
}

const EMPTY_DETAIL: DetailState = {
  loading: false,
  content: null,
  binary: false,
  truncated: false,
  diff: null,
  contentError: null,
  diffError: null,
}

/** Case-fold one file name to its syntax-highlight language, if known. */
function langOf(name: string): string | undefined {
  const ext = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1).toLowerCase() : ''
  if (ext === 'ts' || ext === 'tsx' || ext === 'mts' || ext === 'cts') return 'typescript'
  if (ext === 'js' || ext === 'jsx' || ext === 'mjs' || ext === 'cjs') return 'javascript'
  if (ext === 'json') return 'json'
  if (ext === 'css') return 'css'
  if (ext === 'html' || ext === 'htm') return 'html'
  if (ext === 'md' || ext === 'markdown') return 'markdown'
  if (ext === 'py') return 'python'
  if (ext === 'sh' || ext === 'bash') return 'shellscript'
  if (ext === 'yaml' || ext === 'yml') return 'yaml'
  if (ext === 'toml') return 'toml'
  return undefined
}

export function WorkspaceFilePreview({
  useStore,
  actions,
  readWorkspaceFile,
  workspaceFileDiff,
  closePreview,
  t,
}: WorkspaceFilePreviewProps) {
  const selectedPath = useStore(s => s.selectedPath)
  const selectedRootPath = useStore(s => s.selectedRootPath)
  const detailMode = useStore(s => s.detailMode)
  const [detail, setDetail] = useState<DetailState>(EMPTY_DETAIL)
  const request = useRef<AbortController | null>(null)

  const loadDetail = useCallback(async (rootPath: string, filePath: string) => {
    request.current?.abort()
    const next = new AbortController()
    request.current = next
    setDetail({ ...EMPTY_DETAIL, loading: true })
    const content = readWorkspaceFile(rootPath, filePath, next.signal)
      .then(value => ({ value }), (error: unknown) => ({ error }))
    const diff = workspaceFileDiff(rootPath, filePath, next.signal)
      .then(value => ({ value }), (error: unknown) => ({ error }))
    const [contentResult, diffResult] = await Promise.all([content, diff])
    if (next.signal.aborted) return
    setDetail({
      loading: false,
      content: 'value' in contentResult ? contentResult.value.content : null,
      binary: 'value' in contentResult && contentResult.value.binary,
      truncated: 'value' in contentResult && contentResult.value.truncated,
      diff: 'value' in diffResult ? diffResult.value.diff : null,
      contentError: 'error' in contentResult
        ? contentResult.error instanceof Error ? contentResult.error.message : String(contentResult.error)
        : null,
      diffError: 'error' in diffResult
        ? diffResult.error instanceof Error ? diffResult.error.message : String(diffResult.error)
        : null,
    })
  }, [readWorkspaceFile, workspaceFileDiff])

  useEffect(() => {
    if (selectedPath === null || selectedRootPath === null) return
    void loadDetail(selectedRootPath, selectedPath)
    return () => { request.current?.abort() }
  }, [loadDetail, selectedPath, selectedRootPath])

  useEffect(() => () => { request.current?.abort() }, [])

  if (selectedPath === null || selectedRootPath === null) return null

  return (
    <section className={css.preview} aria-label={t('files.title')}>
      <header className={css.previewHeader}>
        <div className={css.detailPath} title={selectedPath}>{selectedPath}</div>
        <button
          type="button"
          className={css.iconButton}
          aria-label={t('files.close')}
          onClick={() => { closePreview() }}
        >
          <IconCloseOutline16 />
        </button>
      </header>
      <div className={css.detailTabs}>
        <button
          type="button"
          className={clsx(css.tab, detailMode === 'content' && css.active)}
          onClick={() => { actions.setDetailMode('content') }}
        >
          {t('files.content')}
        </button>
        <button
          type="button"
          className={clsx(css.tab, detailMode === 'diff' && css.active)}
          onClick={() => { actions.setDetailMode('diff') }}
        >
          {t('files.diff')}
        </button>
      </div>
      <div className={css.detailBody}>
        {detail.loading && <div className={css.empty}>{t('files.loading')}</div>}
        {!detail.loading && detailMode === 'content' && detail.contentError !== null && (
          <div className={css.error}>{t('files.deleted')}<div className={css.errorDetail}>{detail.contentError}</div></div>
        )}
        {!detail.loading && detailMode === 'content' && detail.contentError === null && detail.binary && (
          <div className={css.empty}>{t('files.binary')}</div>
        )}
        {!detail.loading && detailMode === 'content' && detail.contentError === null && !detail.binary && (
          <pre className={css.code} data-lang={langOf(selectedPath)}>
            {detail.content}
            {detail.truncated ? '\n…' : ''}
          </pre>
        )}
        {!detail.loading && detailMode === 'diff' && detail.diffError !== null && (
          <div className={css.error}>{detail.diffError}</div>
        )}
        {!detail.loading && detailMode === 'diff' && detail.diffError === null && detail.diff !== null && (
          detail.diff === ''
            ? <div className={css.empty}>{t('files.noDiff')}</div>
            : <DiffText diff={detail.diff} />
        )}
      </div>
    </section>
  )
}

/** Minimal unified-diff renderer: line prefixes drive the three colors. */
function DiffText({ diff }: { diff: string }) {
  const lines = useMemo(() => diff.split('\n'), [diff])
  return (
    <pre className={css.diff}>
      {lines.map((line, index) => (
        <div
          key={index}
          className={clsx(
            css.diffLine,
            line.startsWith('+') && !line.startsWith('+++') && css.add,
            line.startsWith('-') && !line.startsWith('---') && css.remove,
            line.startsWith('@@') && css.hunk,
            line.startsWith('diff ') && css.diffHeader,
          )}
        >
          {line === '' ? ' ' : line}
        </div>
      ))}
    </pre>
  )
}
