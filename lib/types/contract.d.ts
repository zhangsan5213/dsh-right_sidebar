/**
 * Shared wire contract between the host half (Git/filesystem RPC) and the
 * browser half (tree + preview UI). This file is browser-safe and value-free,
 * so both tsdown faces can inline it into their own bundles.
 */
/** Logical RPC channel the host half registers with `ctx.connection.rpc`. */
export declare const WORKSPACE_FILES_CHANNEL = "/workspace-files";
/** Logical RPC channel hosting the read/write Git source-control verbs. */
export declare const SCM_CHANNEL = "/scm";
/** Logical RPC channel hosting user-owned interactive terminals. */
export declare const TERMINAL_CHANNEL = "/terminal";
/** Endpoints served on {@link WORKSPACE_FILES_CHANNEL}. */
export type WorkspaceFilesEndpoint = 'tree' | 'read' | 'diff';
/** Endpoints served on {@link SCM_CHANNEL}. */
export type ScmEndpoint = 'status' | 'stage' | 'unstage' | 'stageAll' | 'unstageAll' | 'commit';
/** Endpoints served on {@link TERMINAL_CHANNEL}. */
export type TerminalEndpoint = 'list' | 'spawn' | 'read' | 'write' | 'signal' | 'close';
/** One file row of a Git-aware workspace snapshot. */
export interface WorkspaceFileEntry {
    /** Repository-relative path with `/` separators (Git's own path spelling). */
    path: string;
    /**
     * Raw `git status --porcelain=v1 -z` XY code when the file is changed:
     * `' M'`/`'M '` (modified), `'A '` (added), `'D '` (deleted), `'R '`
     * (renamed), `'UU'`/`'AA'`/`'UD'` etc. (unmerged), or `'??'` (untracked).
     * `null` means the file is clean.
     */
    status: string | null;
    /** Rename/copy source path, present only when the status is a rename or copy. */
    originalPath?: string;
}
/** Flat file tree plus truncation signal; the client synthesizes directories. */
export interface WorkspaceFileTree {
    /** Canonical absolute path that was listed. */
    root: string;
    /** Repository-relative files (tracked, untracked-but-not-ignored). */
    files: WorkspaceFileEntry[];
    /** True when the Host cut the file list at its complete-result bound. */
    truncated: boolean;
}
/** One UTF-8 text-file read. */
export interface WorkspaceFileContent {
    /** Repository-relative path that was read (echo of the request). */
    path: string;
    /** Decoded text; empty for binary files (see `binary`). */
    content: string;
    /** True when the file exceeded the read bound and `content` is a prefix. */
    truncated: boolean;
    /** True when the Host detected non-text content and did not decode it. */
    binary: boolean;
}
/** Unified Git diff for one repository-relative file. */
export interface WorkspaceFileDiff {
    /** Repository-relative path the diff is about. */
    path: string;
    /** Unified diff text; empty when the file has no changes. */
    diff: string;
}
/** Payload of each endpoint (RPC keeps payloads loose; host validates). */
export interface WorkspaceFilesPayloads {
    tree: {
        path: string;
    };
    read: {
        path: string;
        relativePath: string;
    };
    diff: {
        path: string;
        relativePath: string;
    };
}
/** One completed source-control mutation summary. */
export interface ScmMutationResult {
    /** Git command output when the command produced one; empty otherwise. */
    summary: string;
}
/** Payload of each source-control endpoint. */
export interface ScmPayloads {
    status: {
        path: string;
    };
    stage: {
        path: string;
        files: string[];
    };
    unstage: {
        path: string;
        files: string[];
    };
    stageAll: {
        path: string;
    };
    unstageAll: {
        path: string;
    };
    commit: {
        path: string;
        message: string;
    };
}
/** One live terminal session as listed by the host. */
export interface TerminalSessionInfo {
    /** Opaque host-minted id. */
    id: string;
    /** Working directory the shell was spawned in. */
    cwd: string;
    /** Host process id of the terminal's top-level shell. */
    pid: number;
    /** True when the top-level shell has exited. */
    exited: boolean;
}
/** One bounded read from a terminal output buffer. */
export interface TerminalReadResult {
    /** Text produced since the last read offset. */
    text: string;
    /** Host offset to pass back on the next read. */
    nextOffset: number;
    /** Oldest retained offset; an older requested offset starts again at this offset. */
    baseOffset: number;
    /** True when the requested offset predates the retained buffer. */
    truncated: boolean;
    /** True when the top-level shell has exited. */
    exited: boolean;
    /** Exit code when available after exit. */
    exitCode?: number | null;
}
/** Signals accepted by the terminal foreground process group. */
export type TerminalSignal = 'SIGINT' | 'SIGTERM' | 'SIGKILL' | 'SIGTSTP' | 'SIGHUP';
/** Payload of each terminal endpoint. */
export interface TerminalPayloads {
    list: Record<string, never>;
    spawn: {
        cwd: string;
        rows: number;
        cols: number;
    };
    read: {
        id: string;
        offset: number;
    };
    write: {
        id: string;
        data: string;
    };
    signal: {
        id: string;
        signal: TerminalSignal;
    };
    close: {
        id: string;
    };
}
//# sourceMappingURL=contract.d.ts.map