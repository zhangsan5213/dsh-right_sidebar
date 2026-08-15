/**
 * Porcelain status interpretation shared by the file tree and Source Control.
 * The raw XY code stays host-owned; these helpers only derive presentation
 * and grouping facts.
 */
/** Display label for one raw porcelain XY status. */
export declare function gitStatusLabel(status: string | null): string;
/** Presentation bucket for one raw porcelain XY status. */
export type GitStatusTone = 'unmerged' | 'untracked' | 'deleted' | 'added' | 'renamed' | 'modified' | 'other';
/** Classify one status for the badge color. */
export declare function gitStatusTone(status: string): GitStatusTone;
/** True when the index side (X of XY) carries a staged change. */
export declare function isGitStaged(status: string | null): boolean;
/** True when the worktree side (Y of XY) carries an unstaged change. */
export declare function isGitUnstaged(status: string | null): boolean;
/** True for an untracked file. */
export declare function isGitUntracked(status: string | null): boolean;
//# sourceMappingURL=git-status.d.ts.map