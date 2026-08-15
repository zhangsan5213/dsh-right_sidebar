/**
 * Shared local file-tree model for the workspace explorer and Source Control.
 * Directories are synthesized from repository-relative paths; status dirt
 * inherits upward so a folder row can show that something below changed.
 */
import type { WorkspaceFileEntry } from '../../contract.ts'

export interface WorkspaceFileNode {
  name: string
  path: string
  kind: 'dir' | 'file'
  status: string | null
  originalPath?: string
  dirty: boolean
  children: WorkspaceFileNode[]
}

/** Build one local display tree from a flat Host snapshot. */
export function buildWorkspaceFileTree(files: readonly WorkspaceFileEntry[]): WorkspaceFileNode {
  const root: WorkspaceFileNode = { name: '', path: '', kind: 'dir', status: null, dirty: false, children: [] }
  const dirs = new Map<string, WorkspaceFileNode>()
  for (const entry of files) {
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
  const markDirty = (node: WorkspaceFileNode): boolean => {
    if (node.kind === 'file') return node.dirty
    const childDirty = node.children.some(markDirty)
    node.dirty = childDirty
    return childDirty
  }
  markDirty(root)
  const sortNode = (node: WorkspaceFileNode): void => {
    node.children.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'dir' ? -1 : 1
      return a.name.localeCompare(b.name)
    })
    for (const child of node.children) sortNode(child)
  }
  sortNode(root)
  return root
}
