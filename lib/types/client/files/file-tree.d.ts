/**
 * Shared local file-tree model for the workspace explorer and Source Control.
 * Directories are synthesized from repository-relative paths; status dirt
 * inherits upward so a folder row can show that something below changed.
 */
import type { WorkspaceFileEntry } from '../../contract.ts';
export interface WorkspaceFileNode {
    name: string;
    path: string;
    kind: 'dir' | 'file';
    status: string | null;
    originalPath?: string;
    dirty: boolean;
    children: WorkspaceFileNode[];
}
/** Build one local display tree from a flat Host snapshot. */
export declare function buildWorkspaceFileTree(files: readonly WorkspaceFileEntry[]): WorkspaceFileNode;
//# sourceMappingURL=file-tree.d.ts.map