import type { WorkspaceFilePanelProps } from './slots.ts';
interface SourceControlPanelProps {
    rootPath: string;
    actions: WorkspaceFilePanelProps['actions'];
    sourceControl: WorkspaceFilePanelProps['sourceControl'];
    openPreview: WorkspaceFilePanelProps['openPreview'];
    refreshTree: () => void;
    t: WorkspaceFilePanelProps['t'];
}
export declare function SourceControlPanel({ rootPath, actions, sourceControl, openPreview, refreshTree, t, }: SourceControlPanelProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=SourceControlPanel.d.ts.map