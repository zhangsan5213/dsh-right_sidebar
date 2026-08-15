/**
 * Porcelain status interpretation shared by the file tree and Source Control.
 * The raw XY code stays host-owned; these helpers only derive presentation
 * and grouping facts.
 */

/** Display label for one raw porcelain XY status. */
export function gitStatusLabel(status: string | null): string {
  if (status === null) return ''
  return status.trim() === '' ? status : status.trim()
}

/** Presentation bucket for one raw porcelain XY status. */
export type GitStatusTone = 'unmerged' | 'untracked' | 'deleted' | 'added' | 'renamed' | 'modified' | 'other'

/** Classify one status for the badge color. */
export function gitStatusTone(status: string): GitStatusTone {
  const code = status.trim()
  if (status.includes('U')) return 'unmerged'
  if (code.startsWith('??')) return 'untracked'
  if (status.includes('D')) return 'deleted'
  if (status.includes('A')) return 'added'
  if (status.includes('R') || status.includes('C')) return 'renamed'
  if (status.includes('M')) return 'modified'
  return 'other'
}

/** True when the index side (X of XY) carries a staged change. */
export function isGitStaged(status: string | null): boolean {
  if (status === null) return false
  const index = status.slice(0, 1)
  return index !== '' && index !== ' ' && index !== '?' && index !== '!'
}

/** True when the worktree side (Y of XY) carries an unstaged change. */
export function isGitUnstaged(status: string | null): boolean {
  if (status === null) return false
  const worktree = status.slice(1, 2)
  return worktree !== '' && worktree !== ' ' && worktree !== '?'
}

/** True for an untracked file. */
export function isGitUntracked(status: string | null): boolean {
  return status !== null && status.trim() === '??'
}
