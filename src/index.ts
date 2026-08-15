/**
 * Host half of the workspace-file explorer plugin. It adds NO method to the
 * closed API gateway; instead it uses the Connection RPC registry
 * (`ctx.connection.rpc.handle`) to mount a dedicated logical channel and lets
 * the existing transport, body bridge, and trust fence own the HTTP layer.
 *
 * The browser half lives in `./client` and calls back through
 * `ctx.connection.rpc.call('/workspace-files', ...)`.
 */
import { execFile } from 'node:child_process'
import { open as openFile, stat as statFile } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
// Type-only: brings the host `ctx.connection` merge into this program.
import type { ConnectionRpcHandler } from '@deepseek-ai/dsh-client-connection'
import type {} from '@deepseek-ai/dsh-client-connection'
import type {
  SubprocessOutcome, SubprocessTerminalHandle, SubprocessTerminalSignal,
} from '@deepseek-ai/dsh-subprocess'
import type {} from '@deepseek-ai/dsh-subprocess'
import type { RpcResult } from '@deepseek-ai/dsh-host-apiproxy/api'
import {
  SCM_CHANNEL,
  TERMINAL_CHANNEL,
  WORKSPACE_FILES_CHANNEL,
  type ScmEndpoint,
  type ScmMutationResult,
  type TerminalEndpoint,
  type TerminalReadResult,
  type TerminalSessionInfo,
  type TerminalSignal,
  type WorkspaceFileContent,
  type WorkspaceFileDiff,
  type WorkspaceFileEntry,
  type WorkspaceFilesEndpoint,
  type WorkspaceFileTree,
} from './contract.ts'

/** Stable Cordis plugin name. */
export const name = 'workspace-files'

/** The Connection host half owns the route and transport bridge. */
export const inject = ['connection', 'subprocess']

/** Maximum files reported by one snapshot. */
const WORKSPACE_FILES_MAX = 4000
/** Maximum UTF-8 bytes decoded for one preview. */
const WORKSPACE_FILE_READ_MAX_BYTES = 512 * 1024
/** Git child-process output cap. */
const GIT_OUTPUT_MAX_BYTES = 16 * 1024 * 1024

/** Split one `-z` NUL-delimited Git output into its raw records. */
function splitZRecords(output: string): string[] {
  return output.split('\0').filter(record => record !== '')
}

/** Parse `git status --porcelain=v1 -z` records (rename source rides the following record). */
function parseStatusZ(output: string): WorkspaceFileEntry[] {
  const records = output.split('\0')
  const entries: WorkspaceFileEntry[] = []
  for (let i = 0; i < records.length;) {
    const header = records[i++] ?? ''
    if (header.length < 3) continue
    const status = header.slice(0, 2)
    const path = header.slice(3)
    if (path === '') continue
    let originalPath: string | undefined
    if (status.includes('R') || status.includes('C')) {
      const source = records[i] ?? ''
      if (source !== '') {
        originalPath = source
        i++
      }
    }
    entries.push({ path, status, ...(originalPath === undefined ? {} : { originalPath }) })
  }
  return entries
}

/** Resolve a repository-relative path without allowing `..`/absolute escape. */
function workspaceFilePath(root: string, relativePath: string): string {
  if (relativePath.includes('\0') || isAbsolute(relativePath)) {
    throw new Error(`workspace file path must be repository-relative: ${relativePath}`)
  }
  const rootResolved = resolve(root)
  const target = resolve(rootResolved, ...relativePath.split(/[\\/]+/).filter(Boolean))
  const fromRoot = relative(rootResolved, target)
  if (fromRoot === '' || fromRoot === '..' || fromRoot.startsWith(`..${sep}`) || isAbsolute(fromRoot)) {
    throw new Error(`workspace file path escapes its root: ${relativePath}`)
  }
  return target
}

/** Run Git in one repository; stderr becomes the rejection message when it fails. */
function runGit(root: string, args: readonly string[], signal?: AbortSignal): Promise<string> {
  return new Promise((resolvePromise, reject) => {
    execFile('git', ['-C', root, ...args], {
      encoding: 'utf8',
      maxBuffer: GIT_OUTPUT_MAX_BYTES,
      windowsHide: true,
      signal,
    }, (error, stdout, stderr) => {
      if (error !== null) {
        const message = typeof stderr === 'string' && stderr.trim() !== '' ? stderr.trim() : error.message
        reject(new Error(message))
        return
      }
      resolvePromise(typeof stdout === 'string' ? stdout : '')
    })
  })
}

/** Snapshot a workspace through Git: all non-ignored files plus porcelain statuses. */
async function readWorkspaceFileTree(root: string, signal?: AbortSignal): Promise<WorkspaceFileTree> {
  const [statusOutput, filesOutput] = await Promise.all([
    runGit(root, ['status', '--porcelain=v1', '-z', '--untracked-files=all'], signal),
    runGit(root, ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], signal),
  ])
  const byPath = new Map<string, WorkspaceFileEntry>()
  for (const entry of parseStatusZ(statusOutput)) byPath.set(entry.path, entry)
  for (const path of splitZRecords(filesOutput)) {
    if (!byPath.has(path)) byPath.set(path, { path, status: null })
  }
  // Changed files sort first so a truncated snapshot never hides the Git
  // statuses this surface exists to show; equal groups keep path order.
  const files = [...byPath.values()].sort((a, b) => {
    const aChanged = a.status === null ? 1 : 0
    const bChanged = b.status === null ? 1 : 0
    return aChanged !== bChanged ? aChanged - bChanged : a.path.localeCompare(b.path)
  })
  const truncated = files.length > WORKSPACE_FILES_MAX
  return { root: resolve(root), files: truncated ? files.slice(0, WORKSPACE_FILES_MAX) : files, truncated }
}

/** Read a bounded UTF-8 preview, rejecting binary content with `binary: true`. */
async function readWorkspaceFileContent(absolutePath: string, relativePath: string): Promise<WorkspaceFileContent> {
  const handle = await openFile(absolutePath, 'r')
  try {
    const chunk = Buffer.alloc(WORKSPACE_FILE_READ_MAX_BYTES + 1)
    const { bytesRead } = await handle.read(chunk, 0, chunk.length, 0)
    const truncated = bytesRead > WORKSPACE_FILE_READ_MAX_BYTES
    const decodedBytes = truncated ? WORKSPACE_FILE_READ_MAX_BYTES : bytesRead
    const view = chunk.subarray(0, decodedBytes)
    const binary = view.subarray(0, Math.min(view.length, 8000)).includes(0)
    return {
      path: relativePath,
      content: binary ? '' : view.toString('utf8'),
      truncated,
      binary,
    }
  } finally {
    await handle.close()
  }
}

/** Whole-file addition diff for an untracked file. */
function untrackedFileDiff(relativePath: string, content: string): string {
  const lines = content === '' ? [] : content.split('\n')
  const lineCount = content.endsWith('\n') ? Math.max(0, lines.length - 1) : lines.length
  const body = lines.slice(0, Math.max(0, lineCount)).map(line => `+${line}`).join('\n')
  return [
    `diff --git a/${relativePath} b/${relativePath}`,
    'new file mode 100644',
    '--- /dev/null',
    `+++ b/${relativePath}`,
    `@@ -0,0 +1,${lineCount} @@`,
    body,
  ].join('\n') + '\n'
}

/** Unified diff of one repository-relative file (tracked or untracked). */
async function readWorkspaceFileDiff(
  root: string,
  absolutePath: string,
  relativePath: string,
  signal?: AbortSignal,
): Promise<WorkspaceFileDiff> {
  const diff = await runGit(root, ['diff', 'HEAD', '--no-ext-diff', '--unified=3', '--', relativePath], signal)
  if (diff !== '') return { path: relativePath, diff }
  const statusOutput = await runGit(
    root,
    ['status', '--porcelain=v1', '-z', '--untracked-files=all', '--', relativePath],
    signal,
  )
  if (statusOutput.startsWith('??')) {
    const content = await readWorkspaceFileContent(absolutePath, relativePath)
    if (content.binary) return { path: relativePath, diff: `Binary file ${relativePath} is untracked\n` }
    return { path: relativePath, diff: untrackedFileDiff(relativePath, content.content) }
  }
  return { path: relativePath, diff: '' }
}

/** Minimal structural validation for one RPC payload. */
function asPayload(payload: unknown): Record<string, unknown> {
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('payload must be a JSON object')
  }
  return payload as Record<string, unknown>
}

function requireString(record: Record<string, unknown>, key: string): string {
  const value = record[key]
  if (typeof value !== 'string' || value.length === 0) throw new Error(`"${key}" must be a non-empty string`)
  return value
}

function requireStringArray(record: Record<string, unknown>, key: string): string[] {
  const value = record[key]
  if (!Array.isArray(value) || value.length === 0 || value.some(item => typeof item !== 'string' || item.length === 0)) {
    throw new Error(`"${key}" must be a non-empty array of non-empty strings`)
  }
  return value as string[]
}

/** Dispatch one validated endpoint and fold every failure into the RPC error branch. */
async function dispatch(
  endpoint: WorkspaceFilesEndpoint,
  payload: unknown,
  signal: AbortSignal,
): Promise<RpcResult<unknown>> {
  try {
    if (signal.aborted) {
      return { ok: false, error: { code: 'cancelled', message: 'workspace file request was aborted', details: {} } }
    }
    const body = asPayload(payload)
    // Widen to string before dispatch: the endpoint arrives from JSON and may
    // be anything; literal-union narrowing would otherwise make the final
    // unknown-endpoint branch look unreachable.
    const action = endpoint as string
    if (action === 'tree') {
      const path = requireString(body, 'path')
      return { ok: true, value: await readWorkspaceFileTree(path, signal) }
    }
    if (action === 'read' || action === 'diff') {
      const path = requireString(body, 'path')
      const relativePath = requireString(body, 'relativePath')
      const absolutePath = workspaceFilePath(path, relativePath)
      const value = action === 'read'
        ? await readWorkspaceFileContent(absolutePath, relativePath)
        : await readWorkspaceFileDiff(path, absolutePath, relativePath, signal)
      return { ok: true, value }
    }
    throw new Error(`unknown workspace-files endpoint ${JSON.stringify(action)}`)
  } catch (error: unknown) {
    if (signal.aborted) {
      return { ok: false, error: { code: 'cancelled', message: 'workspace file request was aborted', details: {} } }
    }
    return {
      ok: false,
      error: {
        code: 'internal',
        message: error instanceof Error ? error.message : String(error),
        details: {},
      },
    }
  }
}


/** Maximum retained terminal output in UTF-16 code units (~512KB). */
const TERMINAL_BUFFER_MAX = 512 * 1024
/** One terminal write payload cap, to keep a stray paste from dominating memory. */
const TERMINAL_WRITE_MAX = 64 * 1024

interface TerminalRecord {
  readonly id: string
  readonly cwd: string
  readonly handle: SubprocessTerminalHandle
  buffer: string
  baseOffset: number
  nextOffset: number
  exited: boolean
  exitCode?: number | null
}

/** User-owned PTY sessions served over the /terminal RPC channel. */
class TerminalManager {
  private nextId = 0
  private readonly sessions = new Map<string, TerminalRecord>()

  constructor(private readonly ctx: Context) {}

  list(): TerminalSessionInfo[] {
    return [...this.sessions.values()].map(record => this.info(record))
  }

  async spawn(cwd: string, rows: number, cols: number): Promise<TerminalSessionInfo> {
    const resolvedCwd = resolve(cwd)
    const directory = await statFile(resolvedCwd)
    if (!directory.isDirectory()) throw new Error(`terminal cwd is not a directory: ${cwd}`)
    const shell = process.platform === 'win32'
      ? process.env.ComSpec ?? 'cmd.exe'
      : process.env.SHELL ?? '/bin/bash'
    const handle = await this.ctx.subprocess.spawnTerminal({
      argv: [shell],
      cwd: resolvedCwd,
      env: {
        TERM: 'xterm-256color',
        COLORTERM: 'truecolor',
        PAGER: 'cat',
        GIT_PAGER: 'cat',
      },
      rows,
      cols,
      graceMs: 5000,
    })
    const id = `term-${++this.nextId}`
    const record: TerminalRecord = {
      id,
      cwd: resolvedCwd,
      handle,
      buffer: '',
      baseOffset: 0,
      nextOffset: 0,
      exited: false,
    }
    this.sessions.set(id, record)
    handle.output.on('data', (chunk: string | Buffer) => {
      const text = typeof chunk === 'string' ? chunk : chunk.toString('utf8')
      record.buffer += text
      record.nextOffset += text.length
      if (record.buffer.length > TERMINAL_BUFFER_MAX) {
        const drop = record.buffer.length - TERMINAL_BUFFER_MAX
        record.buffer = record.buffer.slice(drop)
        record.baseOffset += drop
      }
    })
    void handle.done.then(
      (outcome: SubprocessOutcome) => {
        record.exited = true
        record.exitCode = outcome.exitCode
      },
      () => {
        record.exited = true
        record.exitCode = null
      },
    )
    return this.info(record)
  }

  async read(id: string, offset: number): Promise<TerminalReadResult> {
    const record = this.require(id)
    if (!Number.isFinite(offset) || offset < 0) throw new Error('terminal read offset must be a non-negative number')
    const truncated = offset < record.baseOffset
    const text = truncated ? record.buffer : record.buffer.slice(offset - record.baseOffset)
    return {
      text,
      nextOffset: record.baseOffset + record.buffer.length,
      baseOffset: record.baseOffset,
      truncated,
      exited: record.exited,
      ...(record.exitCode === undefined ? {} : { exitCode: record.exitCode }),
    }
  }

  async write(id: string, data: string): Promise<void> {
    const record = this.require(id)
    if (data.length > TERMINAL_WRITE_MAX) throw new Error(`terminal write exceeds ${TERMINAL_WRITE_MAX} characters`)
    await record.handle.write(data)
  }

  async signal(id: string, signal: TerminalSignal): Promise<void> {
    const record = this.require(id)
    await record.handle.signalForeground(signal as SubprocessTerminalSignal)
  }

  async close(id: string): Promise<void> {
    const record = this.sessions.get(id)
    if (record === undefined) return
    this.sessions.delete(id)
    await record.handle.terminate()
  }

  async disposeAll(): Promise<void> {
    await Promise.all([...this.sessions.keys()].map(id => this.close(id)))
  }

  private info(record: TerminalRecord): TerminalSessionInfo {
    return {
      id: record.id,
      cwd: record.cwd,
      pid: record.handle.pid,
      exited: record.exited,
    }
  }

  private require(id: string): TerminalRecord {
    const record = this.sessions.get(id)
    if (record === undefined) throw new Error(`unknown terminal session: ${id}`)
    return record
  }
}

function requireNumber(record: Record<string, unknown>, key: string, min: number, max: number): number {
  const value = record[key]
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`"${key}" must be a finite number`)
  return Math.min(max, Math.max(min, Math.round(value)))
}

const TERMINAL_SIGNALS = new Set<TerminalSignal>(['SIGINT', 'SIGTERM', 'SIGKILL', 'SIGTSTP', 'SIGHUP'])

/** Dispatch one validated terminal endpoint. */
async function dispatchTerminal(
  terminals: TerminalManager,
  endpoint: TerminalEndpoint,
  payload: unknown,
  signal: AbortSignal,
): Promise<RpcResult<unknown>> {
  try {
    if (signal.aborted) {
      return { ok: false, error: { code: 'cancelled', message: 'terminal request was aborted', details: {} } }
    }
    const body = asPayload(payload)
    const action = endpoint as string
    if (action === 'list') {
      return { ok: true, value: terminals.list() }
    }
    if (action === 'spawn') {
      const cwd = requireString(body, 'cwd')
      const rows = requireNumber(body, 'rows', 5, 200)
      const cols = requireNumber(body, 'cols', 20, 500)
      return { ok: true, value: await terminals.spawn(cwd, rows, cols) }
    }
    if (action === 'read') {
      const id = requireString(body, 'id')
      const offset = body.offset
      if (typeof offset !== 'number') throw new Error('"offset" must be a number')
      return { ok: true, value: await terminals.read(id, offset) }
    }
    if (action === 'write') {
      const id = requireString(body, 'id')
      const data = typeof body.data === 'string' ? body.data : ''
      return { ok: true, value: await terminals.write(id, data) }
    }
    if (action === 'signal') {
      const id = requireString(body, 'id')
      const terminalSignal = body.signal
      if (typeof terminalSignal !== 'string' || !TERMINAL_SIGNALS.has(terminalSignal as TerminalSignal)) {
        throw new Error('"signal" must be one of SIGINT, SIGTERM, SIGKILL, SIGTSTP, SIGHUP')
      }
      return { ok: true, value: await terminals.signal(id, terminalSignal as TerminalSignal) }
    }
    if (action === 'close') {
      const id = requireString(body, 'id')
      return { ok: true, value: await terminals.close(id) }
    }
    throw new Error(`unknown terminal endpoint ${JSON.stringify(action)}`)
  } catch (error: unknown) {
    if (signal.aborted) {
      return { ok: false, error: { code: 'cancelled', message: 'terminal request was aborted', details: {} } }
    }
    return {
      ok: false,
      error: {
        code: 'internal',
        message: error instanceof Error ? error.message : String(error),
        details: {},
      },
    }
  }
}
/** Validate one repository-relative path per file before a mutating Git command. */
function assertWorkspaceFiles(root: string, relativePaths: readonly string[]): void {
  for (const relativePath of relativePaths) workspaceFilePath(root, relativePath)
}

/** Stage exactly the requested repository-relative paths. */
async function stageFiles(root: string, relativePaths: readonly string[], signal?: AbortSignal): Promise<ScmMutationResult> {
  assertWorkspaceFiles(root, relativePaths)
  await runGit(root, ['add', '--', ...relativePaths], signal)
  return { summary: '' }
}

/** Mixed-reset exactly the requested repository-relative paths. */
async function unstageFiles(root: string, relativePaths: readonly string[], signal?: AbortSignal): Promise<ScmMutationResult> {
  assertWorkspaceFiles(root, relativePaths)
  await runGit(root, ['reset', '--', ...relativePaths], signal)
  return { summary: '' }
}

/** Commit the staged index with a bounded user-authored message. */
async function commitStaged(root: string, message: string, signal?: AbortSignal): Promise<ScmMutationResult> {
  const trimmed = message.trim()
  if (trimmed.length === 0) throw new Error('commit message must not be empty')
  if (trimmed.length > 4096) throw new Error('commit message is too long (4096 bytes max)')
  const summary = await runGit(root, ['commit', '-m', trimmed], signal)
  return { summary: summary.trim() }
}

/** Dispatch one validated source-control endpoint. */
async function dispatchScm(
  endpoint: ScmEndpoint,
  payload: unknown,
  signal: AbortSignal,
): Promise<RpcResult<unknown>> {
  try {
    if (signal.aborted) {
      return { ok: false, error: { code: 'cancelled', message: 'source control request was aborted', details: {} } }
    }
    const body = asPayload(payload)
    const action = endpoint as string
    if (action === 'status') {
      const path = requireString(body, 'path')
      return { ok: true, value: await readWorkspaceFileTree(path, signal) }
    }
    if (action === 'stage' || action === 'unstage') {
      const path = requireString(body, 'path')
      const files = requireStringArray(body, 'files')
      const value = action === 'stage'
        ? await stageFiles(path, files, signal)
        : await unstageFiles(path, files, signal)
      return { ok: true, value }
    }
    if (action === 'stageAll' || action === 'unstageAll') {
      const path = requireString(body, 'path')
      const value = action === 'stageAll'
        ? await runGit(path, ['add', '--all'], signal).then(summary => ({ summary: summary.trim() }))
        : await runGit(path, ['reset'], signal).then(summary => ({ summary: summary.trim() }))
      return { ok: true, value }
    }
    if (action === 'commit') {
      const path = requireString(body, 'path')
      const message = requireString(body, 'message')
      return { ok: true, value: await commitStaged(path, message, signal) }
    }
    throw new Error(`unknown source-control endpoint ${JSON.stringify(action)}`)
  } catch (error: unknown) {
    if (signal.aborted) {
      return { ok: false, error: { code: 'cancelled', message: 'source control request was aborted', details: {} } }
    }
    return {
      ok: false,
      error: {
        code: 'internal',
        message: error instanceof Error ? error.message : String(error),
        details: {},
      },
    }
  }
}

/**
 * Mount the host half. Both channels use the `loopback` authority: reading
 * workspace files and Git metadata stays on the local machine, matching the
 * existing privileged `/api` methods. Source-control mutations remain
 * loopback-only for the same reason.
 * @param ctx - plugin context carrying the Connection host service.
 */
export function apply(ctx: Context): void {
  const terminals = new TerminalManager(ctx)
  const filesHandler: ConnectionRpcHandler = (endpoint, payload, signal) =>
    dispatch(endpoint as WorkspaceFilesEndpoint, payload, signal)
  const scmHandler: ConnectionRpcHandler = (endpoint, payload, signal) =>
    dispatchScm(endpoint as ScmEndpoint, payload, signal)
  const terminalHandler: ConnectionRpcHandler = (endpoint, payload, signal) =>
    dispatchTerminal(terminals, endpoint as TerminalEndpoint, payload, signal)
  ctx.effect(() => {
    const removeFiles = ctx.connection.rpc.handle(WORKSPACE_FILES_CHANNEL, filesHandler, { authority: 'loopback' })
    const removeScm = ctx.connection.rpc.handle(SCM_CHANNEL, scmHandler, { authority: 'loopback' })
    const removeTerminal = ctx.connection.rpc.handle(TERMINAL_CHANNEL, terminalHandler, { authority: 'loopback' })
    return () => {
      void removeFiles()
      void removeScm()
      void removeTerminal()
      void terminals.disposeAll()
    }
  }, 'workspace-files: RPC channels')
}
