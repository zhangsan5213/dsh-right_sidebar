/**
 * Pure concession-chain column solver for the three-column AppFrame.
 * Chain order is fixed by contract: keep center >= CENTER_MIN by shrinking
 * details, then auto-closing it (derived zero width — preferred width
 * preferences are never rewritten, so widening the window restores them).
 * The sidebar never concedes: its rendered width is always the drag
 * preference (or the collapsed rail), and center absorbs any remaining
 * deficit as the last resort. Inputs are the layout store's plain width
 * preferences (0 = closed); a closed sidebar resolves to the fixed
 * SIDEBAR_COLLAPSED control rail while closed details resolve to zero width.
 * The SIDEBAR_AUTO_COLLAPSE breakpoint is consumed by AppFrame, which decides
 * the effective sidebar preference before solving; the solver itself stays
 * breakpoint-free.
 */

/** Resolved widths for the original three-column solver; center may drop below CENTER_MIN only at the final fallback. */
export interface Columns { sidebar: number; center: number; details: number }

/** Resolved widths for the five-column shell (sidebar | center | filePreview | files | details). */
export interface FrameColumns {
  sidebar: number
  center: number
  filePreview: number
  files: number
  details: number
}

// Contract-frozen geometry: the three-column concession chain's fixed points.
/** Center column floor; only the final fallback may go below it. */
export const CENTER_MIN = 640
/** Sidebar drag clamp floor. */
export const SIDEBAR_MIN = 264
/** Sidebar drag clamp ceiling. */
export const SIDEBAR_MAX = 420
/** Sidebar width before any user drag. */
export const SIDEBAR_DEFAULT = 280
/** Closed-sidebar rail: a 24px icon column between 16px horizontal paddings. */
export const SIDEBAR_COLLAPSED = 56
/** Viewport width below which the sidebar auto-collapses to the rail (deepsuite
 * LG breakpoint); a manual toggle below it re-expands over the squeezed center
 * (stores.ts narrowExpanded). */
export const SIDEBAR_AUTO_COLLAPSE = 1024
/** Workspace-file panel drag clamp floor — same contract as the left sidebar. */
export const FILES_PANEL_MIN = SIDEBAR_MIN
/** Workspace-file panel drag clamp ceiling — same contract as the left sidebar. */
export const FILES_PANEL_MAX = SIDEBAR_MAX
/** Workspace-file panel width before any user drag. */
export const FILES_PANEL_DEFAULT = SIDEBAR_DEFAULT
/** Collapsed file-panel rail — same 56px compact rail as the left sidebar. */
export const FILES_PANEL_COLLAPSED = SIDEBAR_COLLAPSED
/** File-preview column drag clamp floor. */
export const FILE_PREVIEW_MIN = 300
/** File-preview column drag clamp ceiling. */
export const FILE_PREVIEW_MAX = 520
/** File-preview column width before any user drag. */
export const FILE_PREVIEW_DEFAULT = 360
/** Details drag clamp floor. */
export const DETAILS_MIN = 300
/** Details drag clamp ceiling. */
export const DETAILS_MAX = 520
/** Details width before any user drag. */
export const DETAILS_DEFAULT = 360

/**
 * Clamp a panel width into its contract range.
 * @param px - requested width.
 * @param min - range lower bound.
 * @param max - range upper bound.
 * @returns the clamped width.
 */
export function clampWidth(px: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(px)))
}

/**
 * Solve the three column widths for one viewport frame. Pure: no hysteresis —
 * the output is a function of (viewport, preferences) only, so recovery on
 * re-widening is automatic. Preferences re-clamp here because they cross the
 * store boundary and callers may still supply stale ranges.
 * @param viewport - available frame width in px.
 * @param sidebar - sidebar width preference in px (0 = closed).
 * @param details - details width preference in px (0 = closed).
 * @returns resolved widths; details 0 means visually closed (never unmounted), while a closed sidebar keeps its compact rail.
 */
export function computeColumns(viewport: number, sidebar: number, details: number): Columns {
  // The sidebar is fixed at its preference (or the rail) — it never concedes.
  const s = sidebar === 0 ? SIDEBAR_COLLAPSED : clampWidth(sidebar, SIDEBAR_MIN, SIDEBAR_MAX)
  const d0 = details === 0 ? 0 : clampWidth(details, DETAILS_MIN, DETAILS_MAX)

  // Step 1: everything fits at preferred widths.
  if (s + d0 + CENTER_MIN <= viewport) return { sidebar: s, center: viewport - s - d0, details: d0 }

  // Step 2: shrink details toward its minimum.
  const d1 = d0 === 0 ? 0 : Math.max(DETAILS_MIN, viewport - s - CENTER_MIN)
  if (s + d1 + CENTER_MIN <= viewport) return { sidebar: s, center: CENTER_MIN, details: d1 }

  // Step 3: auto-close details (derived — preferences untouched); center
  // absorbs any remaining deficit (may drop below CENTER_MIN).
  return { sidebar: s, center: Math.max(0, viewport - s), details: 0 }
}

/**
 * Solve the five-column shell frame. Sidebar and workspace-file panel keep
 * the same fixed-preference contract as the three-column solver: they never
 * concede, and center absorbs any remaining deficit. The two optional
 * columns (file preview and tool details) concede first, in that order;
 * preferences are never rewritten, so re-widening the window restores them.
 * @param viewport - available frame width in px.
 * @param sidebar - sidebar width preference in px (0 = closed rail).
 * @param files - workspace-file panel width preference in px (0 = collapsed rail).
 * @param filePreview - file preview width preference in px (0 = closed).
 * @param details - tool details width preference in px (0 = closed).
 * @returns resolved five-column widths.
 */
export function computeFrameColumns(
  viewport: number,
  sidebar: number,
  files: number,
  filePreview: number,
  details: number,
): FrameColumns {
  const s = sidebar === 0 ? SIDEBAR_COLLAPSED : clampWidth(sidebar, SIDEBAR_MIN, SIDEBAR_MAX)
  const f0 = files === 0 ? FILES_PANEL_COLLAPSED : clampWidth(files, FILES_PANEL_MIN, FILES_PANEL_MAX)
  const p0 = filePreview === 0 ? 0 : clampWidth(filePreview, FILE_PREVIEW_MIN, FILE_PREVIEW_MAX)
  const d0 = details === 0 ? 0 : clampWidth(details, DETAILS_MIN, DETAILS_MAX)
  const fixed = s + f0
  const centerWith = (details: number, preview: number): number => viewport - fixed - preview - details

  let d = d0
  let p = p0

  // Step 1: everything fits at preferred widths.
  if (centerWith(d, p) >= CENTER_MIN) {
    return { sidebar: s, center: centerWith(d, p), filePreview: p, files: f0, details: d }
  }

  // Step 2: shrink details toward the width that keeps center at its floor,
  // then auto-close details when even the minimum does not fit.
  if (d > 0) {
    const shrunk = viewport - fixed - p - CENTER_MIN
    if (shrunk >= DETAILS_MIN) {
      d = Math.min(d, shrunk)
      return { sidebar: s, center: CENTER_MIN, filePreview: p, files: f0, details: d }
    }
    d = 0
  }

  // Step 3: shrink the file preview the same way, then auto-close it.
  if (p > 0) {
    const shrunk = viewport - fixed - d - CENTER_MIN
    if (shrunk >= FILE_PREVIEW_MIN) {
      p = Math.min(p, shrunk)
      return { sidebar: s, center: CENTER_MIN, filePreview: p, files: f0, details: d }
    }
    p = 0
  }

  // Step 4: fixed panels keep their widths; center absorbs the remaining
  // deficit (the same last-resort behavior as the three-column solver).
  return { sidebar: s, center: Math.max(0, centerWith(d, p)), filePreview: p, files: f0, details: d }
}
