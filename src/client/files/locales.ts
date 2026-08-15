/**
 * `workspace-files` namespace dictionaries for the right-docked explorer.
 */

/** Simplified Chinese dictionary (the key-set source of truth). */
export const zh = {
  'files.toggle': '文件',
  'files.title': '工作区文件',
  'files.refresh': '刷新',
  'files.close': '关闭',
  'files.changesOnly': '仅显示变更',
  'files.empty': '暂无文件',
  'files.noWorkspace': '未选择工作区',
  'files.loading': '正在加载文件树…',
  'files.retry': '重试',
  'files.content': '内容',
  'files.diff': 'Diff',
  'files.noDiff': '无变更',
  'files.binary': '二进制文件不支持预览',
  'files.deleted': '文件已被删除（仅显示 Diff）',
  'files.truncated': '文件过多，仅显示前 {n} 个',
  'files.changed': '{n} 个变更',
} as const

/** The workspace-files namespace key union. */
export type WorkspaceFilesKey = keyof typeof zh

/** English dictionary, checked complete against the zh key set. */
export const en = {
  'files.toggle': 'Files',
  'files.title': 'Workspace files',
  'files.refresh': 'Refresh',
  'files.close': 'Close',
  'files.changesOnly': 'Changes only',
  'files.empty': 'No files',
  'files.noWorkspace': 'No workspace selected',
  'files.loading': 'Loading file tree…',
  'files.retry': 'Retry',
  'files.content': 'Content',
  'files.diff': 'Diff',
  'files.noDiff': 'No changes',
  'files.binary': 'Binary files cannot be previewed',
  'files.deleted': 'File deleted (Diff only)',
  'files.truncated': 'Too many files; showing the first {n}',
  'files.changed': '{n} changed',
} satisfies Record<WorkspaceFilesKey, string>
