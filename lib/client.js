window.__ModuleLoader__.load({
	id: "@zhangsan5213/dsh-right_sidebar",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react = require("react");
		let react_jsx_runtime = require("react/jsx-runtime");
		let _deepseek_ai_dsh_client_runtime_client = require("@deepseek-ai/dsh-client-runtime/client");
		let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
		/** Viewport width below which the sidebar auto-collapses to the rail (deepsuite
		* LG breakpoint); a manual toggle below it re-expands over the squeezed center
		* (stores.ts narrowExpanded). */
		const SIDEBAR_AUTO_COLLAPSE = 1024;
		/**
		* Clamp a panel width into its contract range.
		* @param px - requested width.
		* @param min - range lower bound.
		* @param max - range upper bound.
		* @returns the clamped width.
		*/
		function clampWidth(px, min, max) {
			return Math.min(max, Math.max(min, Math.round(px)));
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
		function computeFrameColumns(viewport, sidebar, files, filePreview, details) {
			const s = sidebar === 0 ? 56 : clampWidth(sidebar, 264, 420);
			const f0 = files === 0 ? 56 : clampWidth(files, 264, 420);
			const p0 = filePreview === 0 ? 0 : clampWidth(filePreview, 300, 520);
			const d0 = details === 0 ? 0 : clampWidth(details, 300, 520);
			const fixed = s + f0;
			const centerWith = (details, preview) => viewport - fixed - preview - details;
			let d = d0;
			let p = p0;
			if (centerWith(d, p) >= 640) return {
				sidebar: s,
				center: centerWith(d, p),
				filePreview: p,
				files: f0,
				details: d
			};
			if (d > 0) {
				const shrunk = viewport - fixed - p - 640;
				if (shrunk >= 300) {
					d = Math.min(d, shrunk);
					return {
						sidebar: s,
						center: 640,
						filePreview: p,
						files: f0,
						details: d
					};
				}
				d = 0;
			}
			if (p > 0) {
				const shrunk = viewport - fixed - d - 640;
				if (shrunk >= 300) {
					p = Math.min(p, shrunk);
					return {
						sidebar: s,
						center: 640,
						filePreview: p,
						files: f0,
						details: d
					};
				}
				p = 0;
			}
			return {
				sidebar: s,
				center: Math.max(0, centerWith(d, p)),
				filePreview: p,
				files: f0,
				details: d
			};
		}
		//#endregion
		//#region \0dsh-css:/home/rulin/repo/dsh-right_sidebar/src/client/layout/AppFrame.module.css.mjs
		const css$1 = ".aKpZkW_frame{background:var(--dsw-alias-bg-base);height:100%;transition:grid-template-columns var(--ds-transition-duration-slow) var(--ds-ease-in-out);grid-template-rows:100%;display:grid;position:relative;overflow:hidden}.aKpZkW_frame[data-dragging]{transition:none}@media (prefers-reduced-motion:reduce){.aKpZkW_frame{transition:none}}.aKpZkW_sidebarCol{background:var(--dsw-specific-sidebar-fill);border-right:1px solid var(--dsw-alias-border-l1);min-width:0;overflow:hidden}.aKpZkW_centerCol{flex-direction:column;min-width:0;display:flex;overflow:hidden}.aKpZkW_detailsCol{border-left:1px solid var(--dsw-alias-border-l2);min-width:0;overflow:hidden}.aKpZkW_frame[data-details-collapsed] .aKpZkW_detailsCol{border-left:none}.aKpZkW_filesCol{background:var(--dsw-specific-sidebar-fill);border-left:1px solid var(--dsw-alias-border-l1);min-width:0;overflow:hidden}.aKpZkW_filePreviewCol{background:var(--dsw-alias-bg-base);border-left:1px solid var(--dsw-alias-border-l2);min-width:0;overflow:hidden}.aKpZkW_frame[data-file-preview-collapsed] .aKpZkW_filePreviewCol{border-left:none}.aKpZkW_handle{cursor:col-resize;z-index:2;touch-action:none;width:8px;transition:left var(--ds-transition-duration-slow) var(--ds-ease-in-out);margin-left:-4px;position:absolute;top:0;bottom:0}.aKpZkW_frame[data-dragging] .aKpZkW_handle{transition:none}@media (prefers-reduced-motion:reduce){.aKpZkW_handle{transition:none}}.aKpZkW_handle[data-side=filePreview]:after,.aKpZkW_handle[data-side=files]:after,.aKpZkW_handle[data-side=details]:after{content:\"\";box-sizing:border-box;background:var(--dsw-alias-button-floating-fill);border:1px solid var(--dsw-alias-border-l2-darkmode-thin);opacity:0;width:12px;height:32px;transition:opacity var(--ds-transition-duration-slow) var(--ds-ease-in-out), background var(--ds-transition-duration-slow) var(--ds-ease-in-out);border-radius:10px;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)}.aKpZkW_filePreviewCol:hover~.aKpZkW_handle[data-side=filePreview]:after,.aKpZkW_filesCol:hover~.aKpZkW_handle[data-side=files]:after,.aKpZkW_detailsCol:hover~.aKpZkW_handle[data-side=details]:after,.aKpZkW_handle[data-side=filePreview]:hover:after,.aKpZkW_handle[data-side=files]:hover:after,.aKpZkW_handle[data-side=details]:hover:after,.aKpZkW_handle[data-side=filePreview][data-dragging=true]:after,.aKpZkW_handle[data-side=files][data-dragging=true]:after,.aKpZkW_handle[data-side=details][data-dragging=true]:after{opacity:1}.aKpZkW_handle[data-side=filePreview]:hover:after,.aKpZkW_handle[data-side=files]:hover:after,.aKpZkW_handle[data-side=details]:hover:after,.aKpZkW_handle[data-side=filePreview][data-dragging=true]:after,.aKpZkW_handle[data-side=files][data-dragging=true]:after,.aKpZkW_handle[data-side=details][data-dragging=true]:after{background:var(--dsw-alias-button-floating-hover);border-color:var(--dsw-alias-border-l3)}.aKpZkW_overlayLayer{z-index:20;pointer-events:none;position:absolute;inset:0}.aKpZkW_overlayLayer>*{pointer-events:auto}";
		const tagId$1 = "@zhangsan5213/dsh-right_sidebar/AppFrame.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$1) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "@zhangsan5213/dsh-right_sidebar";
			tag.dataset.pluginCss = tagId$1;
			tag.textContent = css$1;
			document.head.appendChild(tag);
		}
		var AppFrame_module_css_default = {
			"centerCol": "aKpZkW_centerCol",
			"detailsCol": "aKpZkW_detailsCol",
			"filePreviewCol": "aKpZkW_filePreviewCol",
			"filesCol": "aKpZkW_filesCol",
			"frame": "aKpZkW_frame",
			"handle": "aKpZkW_handle",
			"overlayLayer": "aKpZkW_overlayLayer",
			"sidebarCol": "aKpZkW_sidebarCol"
		};
		//#endregion
		//#region src/client/layout/AppFrame.tsx
		/**
		* Five-column shell frame, registered into the built-in 'root' slot (the web
		* shell renders only 'root'). Owns the grid tracks (sidebar | center |
		* file preview | workspace files | details), the drag handles (pointer
		* capture + rAF throttle), the concession chain (columns.ts), and the
		* child-slot render decisions. Sidebar and workspace-file slots render HERE
		* with live parameters from the concession solve; the session-aware
		* occupants render in fixed column positions. Pure component: everything
		* arrives through the framework shares — zero cordis or framework imports,
		* zero self-made hooks.
		*/
		/** Center column grid item (session-body building block). */
		function CenterColumn(props) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: AppFrame_module_css_default.centerCol,
				children: props.children
			});
		}
		/** Workspace-file preview column; width 0 keeps the subtree mounted. */
		function FilePreviewColumn(props) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: AppFrame_module_css_default.filePreviewCol,
				children: props.children
			});
		}
		/** Workspace-file tree column; its rail keeps the subtree mounted when collapsed. */
		function FilesColumn(props) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: AppFrame_module_css_default.filesCol,
				children: props.children
			});
		}
		/** Details column grid item; width 0 keeps the subtree mounted (never unmount on close). */
		function DetailsColumn(props) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: AppFrame_module_css_default.detailsCol,
				children: props.children
			});
		}
		/**
		* One drag handle: pointer capture, rAF-throttled dx reports against the drag-start origin.
		* `side` keys the hover-reveal CSS to the owning column.
		*/
		function DragHandle(props) {
			const [dragging, setDragging] = (0, react.useState)(false);
			const origin = (0, react.useRef)(0);
			const latest = (0, react.useRef)(0);
			const frame = (0, react.useRef)(null);
			const callbacks = (0, react.useRef)({
				onStart: props.onStart,
				onDrag: props.onDrag,
				onEnd: props.onEnd
			});
			callbacks.current = {
				onStart: props.onStart,
				onDrag: props.onDrag,
				onEnd: props.onEnd
			};
			const onPointerDown = (0, react.useCallback)((e) => {
				e.preventDefault();
				e.currentTarget.setPointerCapture(e.pointerId);
				origin.current = e.clientX;
				latest.current = e.clientX;
				callbacks.current.onStart();
				setDragging(true);
			}, []);
			const onPointerMove = (0, react.useCallback)((e) => {
				if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
				latest.current = e.clientX;
				frame.current ??= requestAnimationFrame(() => {
					frame.current = null;
					callbacks.current.onDrag(latest.current - origin.current);
				});
			}, []);
			const onPointerUp = (0, react.useCallback)((e) => {
				if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
				e.currentTarget.releasePointerCapture(e.pointerId);
				if (frame.current !== null) {
					cancelAnimationFrame(frame.current);
					frame.current = null;
				}
				callbacks.current.onDrag(latest.current - origin.current);
				setDragging(false);
				callbacks.current.onEnd();
			}, []);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: AppFrame_module_css_default.handle,
				style: { left: props.left },
				"data-side": props.side,
				"data-dragging": dragging || void 0,
				onPointerDown,
				onPointerMove,
				onPointerUp
			});
		}
		/** The five-column frame (see module doc). */
		function AppFrame({ useStore, useSessions, actions, renderSlot }) {
			const panels = useStore((s) => s);
			const detailsSession = useSessions((s) => {
				const current = s.current;
				return current !== void 0 && s.byId[current]?.blank === false ? current : void 0;
			});
			const frameRef = (0, react.useRef)(null);
			const [viewport, setViewport] = (0, react.useState)(() => window.innerWidth);
			const lastSession = (0, react.useRef)(detailsSession);
			(0, react.useLayoutEffect)(() => {
				if (detailsSession === void 0) return;
				if (lastSession.current !== void 0 && lastSession.current !== detailsSession) actions.closeDetails();
				lastSession.current = detailsSession;
			}, [actions, detailsSession]);
			(0, react.useEffect)(() => {
				const el = frameRef.current;
				/* v8 ignore next -- the ref is always attached by effect time: the frame div renders unconditionally. */
				if (el === null) return;
				let raf = null;
				const observer = new ResizeObserver(() => {
					raf ??= requestAnimationFrame(() => {
						raf = null;
						const width = el.getBoundingClientRect().width;
						if (width > 0) setViewport(width);
					});
				});
				observer.observe(el);
				return () => {
					observer.disconnect();
					if (raf !== null) cancelAnimationFrame(raf);
				};
			}, []);
			const narrow = viewport < SIDEBAR_AUTO_COLLAPSE;
			(0, react.useEffect)(() => {
				actions.setNarrow(narrow);
			}, [actions, narrow]);
			const previewRequested = panels.filePreview > 0;
			const squeezeActive = panels.previewSqueeze;
			const sidebarCollapsed = squeezeActive || (narrow ? !panels.narrowExpanded : panels.sidebar === 0);
			const sidebarPreference = sidebarCollapsed ? 0 : panels.sidebar === 0 ? 280 : panels.sidebar;
			const filesCollapsed = squeezeActive || panels.files === 0;
			const detailsPreference = detailsSession === void 0 ? 0 : panels.details;
			const cols = computeFrameColumns(viewport, sidebarPreference, filesCollapsed ? 0 : panels.files, panels.filePreview, detailsPreference);
			const normalCols = computeFrameColumns(viewport, narrow ? panels.narrowExpanded ? panels.sidebarBeforeSqueeze === 0 ? 280 : panels.sidebarBeforeSqueeze : 0 : panels.sidebarBeforeSqueeze, panels.filesBeforeSqueeze, panels.filePreview, detailsPreference);
			(0, react.useLayoutEffect)(() => {
				if (!previewRequested) {
					if (squeezeActive) actions.endPreviewSqueeze();
					return;
				}
				if (!squeezeActive) {
					if (cols.filePreview === 0) actions.beginPreviewSqueeze();
				} else if (normalCols.filePreview > 0) actions.endPreviewSqueeze();
			}, [
				actions,
				cols.filePreview,
				normalCols.filePreview,
				previewRequested,
				squeezeActive
			]);
			const colsRef = (0, react.useRef)(cols);
			colsRef.current = cols;
			const sidebarBase = (0, react.useRef)(0);
			const filesBase = (0, react.useRef)(0);
			const filePreviewBase = (0, react.useRef)(0);
			const detailsBase = (0, react.useRef)(0);
			const [dragging, setDragging] = (0, react.useState)(false);
			const onDragEnd = (0, react.useCallback)(() => {
				setDragging(false);
			}, []);
			const onSidebarStart = (0, react.useCallback)(() => {
				sidebarBase.current = colsRef.current.sidebar;
				setDragging(true);
			}, []);
			const onFilesStart = (0, react.useCallback)(() => {
				filesBase.current = colsRef.current.files;
				setDragging(true);
			}, []);
			const onFilePreviewStart = (0, react.useCallback)(() => {
				filePreviewBase.current = colsRef.current.filePreview;
				setDragging(true);
			}, []);
			const onDetailsStart = (0, react.useCallback)(() => {
				detailsBase.current = colsRef.current.details;
				setDragging(true);
			}, []);
			const onSidebarDrag = (0, react.useCallback)((dx) => {
				actions.setSidebar(sidebarBase.current + dx);
			}, [actions]);
			const onFilesDrag = (0, react.useCallback)((dx) => {
				actions.setFiles(filesBase.current - dx);
			}, [actions]);
			const onFilePreviewDrag = (0, react.useCallback)((dx) => {
				actions.setFilePreview(filePreviewBase.current - dx);
			}, [actions]);
			const onDetailsDrag = (0, react.useCallback)((dx) => {
				actions.setDetails(detailsBase.current - dx);
			}, [actions]);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				ref: frameRef,
				className: AppFrame_module_css_default.frame,
				style: { gridTemplateColumns: [
					`${cols.sidebar}px`,
					"minmax(0, 1fr)",
					`${cols.filePreview}px`,
					`${cols.files}px`,
					`${cols.details}px`
				].join(" ") },
				"data-sidebar-collapsed": sidebarCollapsed || void 0,
				"data-files-collapsed": filesCollapsed || void 0,
				"data-file-preview-collapsed": cols.filePreview === 0 || void 0,
				"data-details-collapsed": cols.details === 0 || void 0,
				"data-dragging": dragging || void 0,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: AppFrame_module_css_default.sidebarCol,
						children: renderSlot("sidebar", {
							collapsed: sidebarCollapsed,
							width: cols.sidebar
						})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(CenterColumn, { children: renderSlot("conversation", {}) }),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(FilePreviewColumn, { children: renderSlot("workspace.files.preview", {}) }),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(FilesColumn, { children: renderSlot("workspace.files", {
							collapsed: filesCollapsed,
							width: cols.files
						}) }),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(DetailsColumn, { children: renderSlot("details", {}) })
					] }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: AppFrame_module_css_default.overlayLayer,
						"data-shell-overlay": true,
						children: renderSlot("shell.overlay", {})
					}),
					!sidebarCollapsed && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DragHandle, {
						side: "sidebar",
						left: cols.sidebar,
						onStart: onSidebarStart,
						onDrag: onSidebarDrag,
						onEnd: onDragEnd
					}),
					cols.filePreview > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DragHandle, {
						side: "filePreview",
						left: viewport - cols.filePreview - cols.files - cols.details,
						onStart: onFilePreviewStart,
						onDrag: onFilePreviewDrag,
						onEnd: onDragEnd
					}),
					!filesCollapsed && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DragHandle, {
						side: "files",
						left: viewport - cols.files - cols.details,
						onStart: onFilesStart,
						onDrag: onFilesDrag,
						onEnd: onDragEnd
					}),
					cols.details > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DragHandle, {
						side: "details",
						left: viewport - cols.details,
						onStart: onDetailsStart,
						onDrag: onDetailsDrag,
						onEnd: onDragEnd
					})
				]
			});
		}
		//#endregion
		//#region src/client/layout/stores.ts
		/**
		* The root entry's transient layout store: panel geometry as plain widths in
		* px (0 = closed). Module level exports the factory only — a module-level
		* handle would pin the store's identity in the module
		* cache (a de-facto singleton surviving plugin reloads). register() receives
		* the factory (exclusive use: the framework instantiates per entry), AppFrame
		* derives its PropsStore share from the return type, and the service face
		* receives the bound actions through the registration's inject hook.
		*/
		/** Restore the two side-panel preferences a preview squeeze captured. */
		function restoreSqueezedPanels(d) {
			if (!d.previewSqueeze) return;
			d.sidebar = d.sidebarBeforeSqueeze;
			d.files = d.filesBeforeSqueeze;
			d.previewSqueeze = false;
			d.sidebarBeforeSqueeze = 0;
			d.filesBeforeSqueeze = 0;
		}
		/**
		* Create the layout panel store handle. The preference IS the width, so
		* closing a panel forgets its drag width — reopening restores the contract
		* default. Actions are the complete write set: drag writes clamp
		* into the panel's contract range and never cross the open/closed line;
		* open/close transitions write 0 / the default explicitly. Below the
		* auto-collapse breakpoint (AppFrame feeds setNarrow) the sidebar toggle
		* flips the narrowExpanded override instead of the preference.
		* @returns the store handle (spec + type + identity + factory in one).
		*/
		function createLayoutStore() {
			return (0, _deepseek_ai_dsh_client_runtime_client.defineStore)({
				init: () => ({
					sidebar: 280,
					details: 0,
					files: 0,
					filePreview: 0,
					previewSqueeze: false,
					sidebarBeforeSqueeze: 0,
					filesBeforeSqueeze: 0,
					narrow: false,
					narrowExpanded: false
				}),
				actions: {
					setSidebar: (d, px) => {
						d.sidebar = clampWidth(px, 264, 420);
					},
					setDetails: (d, px) => {
						d.details = clampWidth(px, 300, 520);
					},
					setFiles: (d, px) => {
						d.files = clampWidth(px, 264, 420);
					},
					setFilePreview: (d, px) => {
						d.filePreview = clampWidth(px, 300, 520);
					},
					toggleSidebar: (d) => {
						if (d.narrow) d.narrowExpanded = !d.narrowExpanded;
						else d.sidebar = d.sidebar === 0 ? 280 : 0;
					},
					toggleFiles: (d) => {
						d.files = d.files === 0 ? 280 : 0;
					},
					setNarrow: (d, narrow) => {
						if (d.narrow === narrow) return;
						d.narrow = narrow;
						d.narrowExpanded = false;
					},
					openDetails: (d) => {
						if (d.details === 0) d.details = 360;
					},
					closeDetails: (d) => {
						d.details = 0;
					},
					openFiles: (d) => {
						if (d.files === 0) d.files = 280;
					},
					closeFiles: (d) => {
						d.files = 0;
					},
					openFilePreview: (d) => {
						if (d.filePreview === 0) d.filePreview = 360;
					},
					closeFilePreview: (d) => {
						restoreSqueezedPanels(d);
						d.filePreview = 0;
					},
					beginPreviewSqueeze: (d) => {
						if (d.previewSqueeze) return;
						d.sidebarBeforeSqueeze = d.sidebar;
						d.filesBeforeSqueeze = d.files;
						d.sidebar = 0;
						d.files = 0;
						d.previewSqueeze = true;
					},
					endPreviewSqueeze: (d) => {
						restoreSqueezedPanels(d);
					}
				}
			});
		}
		//#endregion
		//#region src/client/layout/service.ts
		/** Cross-plugin panel-action face (ctx.layout). */
		var LayoutController = class {
			#panels;
			/**
			* Adopt the root entry's bound store actions. Called from the root
			* registration's inject hook (a sanctioned assembly side effect), so the
			* face is live from the entry's first render; on entry re-register the
			* fresh actions overwrite the stale set.
			* @param actions - bound actions of the entry's layout store instance.
			*/
			attachPanels(actions) {
				this.#panels = actions;
			}
			/** Toggle the sidebar panel (closed ⟷ contract default width). */
			toggleSidebar() {
				this.#require().toggleSidebar();
			}
			/** Toggle the workspace-file rail (collapsed ⟷ contract default width). */
			toggleFiles() {
				this.#require().toggleFiles();
			}
			/** Open the workspace-file panel (no-op when already open). */
			openFiles() {
				this.#require().openFiles();
			}
			/** Collapse the workspace-file panel to its rail. */
			closeFiles() {
				this.#require().closeFiles();
			}
			/** Open the file-preview column (no-op when already open). */
			openFilePreview() {
				this.#require().openFilePreview();
			}
			/** Close the file-preview column. */
			closeFilePreview() {
				this.#require().closeFilePreview();
			}
			/** Open the details panel (no-op when already open). */
			openDetails() {
				this.#require().openDetails();
			}
			/** Close the details panel. */
			closeDetails() {
				this.#require().closeDetails();
			}
			#require() {
				if (this.#panels === void 0) throw new Error("layout: panel actions not wired (root entry not mounted)");
				return this.#panels;
			}
		};
		//#endregion
		//#region src/client/layout/theme-presenter.ts
		/** Body attribute selecting the dark base palette in the token stylesheets. */
		const DARK_ATTRIBUTE = "data-ds-dark-theme";
		/** Applies theme snapshots to the document; one instance per plugin fiber. */
		var ThemePresenter = class {
			/** Token names this presenter wrote in the last apply (its retraction set). */
			appliedTokens = [];
			/** The single metadata node this presenter inserts and removes. */
			themeColorMeta;
			/** Create the presenter-owned metadata node before the first snapshot arrives. */
			constructor() {
				this.themeColorMeta = document.createElement("meta");
				this.themeColorMeta.name = "theme-color";
			}
			/**
			* Project a snapshot onto the document: set root `color-scheme` and the body
			* palette attribute from `active.colorScheme` (never the id — `system` is
			* resolved upstream), then replace the previously applied token variables
			* with `active.tokens`. Browser theme-color metadata follows the computed
			* body background after those writes, so the rendered palette remains the
			* color authority.
			* @param snapshot - resolved theme snapshot from ctx.theme.
			*/
			apply(snapshot) {
				const scheme = snapshot.active.colorScheme;
				document.documentElement.style.colorScheme = scheme;
				const body = document.body;
				if (scheme === "dark") body.setAttribute(DARK_ATTRIBUTE, "");
				else body.removeAttribute(DARK_ATTRIBUTE);
				for (const name of this.appliedTokens) body.style.removeProperty(name);
				this.appliedTokens = [];
				for (const [name, value] of Object.entries(snapshot.active.tokens)) {
					body.style.setProperty(name, value);
					this.appliedTokens.push(name);
				}
				this.themeColorMeta.content = getComputedStyle(body).backgroundColor;
				if (!this.themeColorMeta.isConnected) document.head.append(this.themeColorMeta);
			}
			/** Retract root color-scheme, the palette attribute, token variables, and the owned metadata node. */
			dispose() {
				document.documentElement.style.removeProperty("color-scheme");
				const body = document.body;
				body.removeAttribute(DARK_ATTRIBUTE);
				for (const name of this.appliedTokens) body.style.removeProperty(name);
				this.appliedTokens = [];
				this.themeColorMeta.remove();
			}
		};
		//#endregion
		//#region src/client/layout/index.ts
		/** Required services (cordis fiber inject — the loader passes all module exports as an object plugin). */
		const inject$2 = ["slots", "theme"];
		/**
		* Client plugin body: provide ctx.layout, then one register() call — AppFrame
		* into 'root' with the six child-slot declarations, the layout store seat,
		* and the inject hook that hands the store's bound actions to the service.
		* @param ctx - client root context.
		*/
		function apply$2(ctx) {
			const layout = new LayoutController();
			ctx.effect(() => {
				const disposeService = ctx.reflect.provide("layout", layout);
				const disposeRegistration = ctx.slots.register({
					name: "root",
					children: {
						"sidebar": {
							kind: "single",
							scope: "root"
						},
						"conversation": {
							kind: "single",
							scope: "session-maybe"
						},
						"details": {
							kind: "single",
							scope: "session"
						},
						"workspace.files": {
							kind: "single",
							scope: "root"
						},
						"workspace.files.preview": {
							kind: "single",
							scope: "root"
						},
						"shell.overlay": {
							kind: "list",
							scope: "root"
						}
					},
					store: createLayoutStore,
					inject: (actions) => {
						layout.attachPanels(actions);
						return {};
					}
				}, AppFrame);
				return () => {
					disposeRegistration();
					disposeService();
				};
			}, "ui-layout: service + root registration");
			ctx.effect(() => {
				const presenter = new ThemePresenter();
				presenter.apply(ctx.theme.getTheme());
				const off = ctx.on("theme/change", (snapshot) => {
					presenter.apply(snapshot);
				});
				return () => {
					off();
					presenter.dispose();
				};
			}, "ui-layout: theme presenter");
		}
		//#endregion
		//#region src/contract.ts
		/**
		* Shared wire contract between the host half (Git/filesystem RPC) and the
		* browser half (tree + preview UI). This file is browser-safe and value-free,
		* so both tsdown faces can inline it into their own bundles.
		*/
		/** Logical RPC channel the host half registers with `ctx.connection.rpc`. */
		const WORKSPACE_FILES_CHANNEL = "/workspace-files";
		/** Logical RPC channel hosting the read/write Git source-control verbs. */
		const SCM_CHANNEL = "/scm";
		//#endregion
		//#region src/client/files/stores.ts
		/**
		* Shared viewing store for the two workspace-file registrations. Both the
		* file tree (`workspace.files`) and the preview column
		* (`workspace.files.preview`) register the SAME handle, so the renderer's
		* store-instance axis gives them one root-scoped instance — the tree writes
		* the selection and the preview reads it.
		*/
		/**
		* Create the workspace-file viewing store handle.
		* @returns the store handle (spec + type + identity + factory in one).
		*/
		function createWorkspaceFilesViewStore() {
			return (0, _deepseek_ai_dsh_client_runtime_client.defineStore)({
				init: () => ({
					selectedPath: null,
					selectedRootPath: null,
					detailMode: "content",
					activeView: "files"
				}),
				actions: {
					select: (d, path, rootPath, mode) => {
						d.selectedPath = path;
						d.selectedRootPath = rootPath;
						d.detailMode = mode;
					},
					setDetailMode: (d, mode) => {
						d.detailMode = mode;
					},
					setActiveView: (d, view) => {
						d.activeView = view;
					},
					clear: (d) => {
						d.selectedPath = null;
						d.selectedRootPath = null;
					}
				}
			});
		}
		//#endregion
		//#region node_modules/.pnpm/clsx@2.1.1/node_modules/clsx/dist/clsx.mjs
		function r(e) {
			var t, f, n = "";
			if ("string" == typeof e || "number" == typeof e) n += e;
			else if ("object" == typeof e) if (Array.isArray(e)) {
				var o = e.length;
				for (t = 0; t < o; t++) e[t] && (f = r(e[t])) && (n && (n += " "), n += f);
			} else for (f in e) e[f] && (n && (n += " "), n += f);
			return n;
		}
		function clsx() {
			for (var e, t, f = 0, n = "", o = arguments.length; f < o; f++) (e = arguments[f]) && (t = r(e)) && (n && (n += " "), n += t);
			return n;
		}
		//#endregion
		//#region src/client/files/git-status.ts
		/**
		* Porcelain status interpretation shared by the file tree and Source Control.
		* The raw XY code stays host-owned; these helpers only derive presentation
		* and grouping facts.
		*/
		/** Display label for one raw porcelain XY status. */
		function gitStatusLabel(status) {
			if (status === null) return "";
			return status.trim() === "" ? status : status.trim();
		}
		/** Classify one status for the badge color. */
		function gitStatusTone(status) {
			const code = status.trim();
			if (status.includes("U")) return "unmerged";
			if (code.startsWith("??")) return "untracked";
			if (status.includes("D")) return "deleted";
			if (status.includes("A")) return "added";
			if (status.includes("R") || status.includes("C")) return "renamed";
			if (status.includes("M")) return "modified";
			return "other";
		}
		/** True when the index side (X of XY) carries a staged change. */
		function isGitStaged(status) {
			if (status === null) return false;
			const index = status.slice(0, 1);
			return index !== "" && index !== " " && index !== "?" && index !== "!";
		}
		/** True when the worktree side (Y of XY) carries an unstaged change. */
		function isGitUnstaged(status) {
			if (status === null) return false;
			const worktree = status.slice(1, 2);
			return worktree !== "" && worktree !== " " && worktree !== "?";
		}
		/** True for an untracked file. */
		function isGitUntracked(status) {
			return status !== null && status.trim() === "??";
		}
		//#endregion
		//#region \0dsh-css:/home/rulin/repo/dsh-right_sidebar/src/client/files/WorkspaceFileExplorer.module.css.mjs
		const css = ".MAiD8G_rail{box-sizing:border-box;flex-direction:column;align-items:center;gap:12px;height:100%;padding:18px 10px 6px;display:flex}.MAiD8G_railButton{width:36px;height:36px;color:var(--dsw-alias-label-primary);cursor:pointer;background:0 0;border:none;border-radius:999px;place-items:center;padding:0;display:grid}.MAiD8G_railButton:hover{background:var(--dsw-alias-interactive-bg-hover)}.MAiD8G_railIcon{width:18px;height:18px;transform:scaleX(-1)}.MAiD8G_panel{box-sizing:border-box;min-width:0;height:100%;color:var(--dsw-alias-label-primary);background:0 0;flex-direction:column;font-size:13px;display:flex}.MAiD8G_header,.MAiD8G_previewHeader{border-bottom:1px solid var(--dsw-alias-border-l2);flex:none;justify-content:space-between;align-items:center;gap:8px;padding:12px 10px 10px 12px;display:flex}.MAiD8G_previewHeader{border-bottom:none;padding:14px 12px 8px}.MAiD8G_titleGroup{align-items:center;gap:8px;min-width:0;display:flex}.MAiD8G_titleIcon{width:16px;height:16px;color:var(--dsw-alias-label-secondary);flex:none}.MAiD8G_titleText{min-width:0}.MAiD8G_title{text-overflow:ellipsis;white-space:nowrap;font-size:14px;font-weight:600;line-height:20px;overflow:hidden}.MAiD8G_subtitle{max-width:260px;color:var(--dsw-alias-label-tertiary);text-overflow:ellipsis;white-space:nowrap;font-size:11px;line-height:16px;overflow:hidden}.MAiD8G_headerActions{flex:none;gap:2px;display:flex}.MAiD8G_iconButton{width:28px;height:28px;color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:none;border-radius:999px;flex:none;place-items:center;padding:0;display:grid}.MAiD8G_iconButton:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.MAiD8G_iconButton:disabled{opacity:.45;cursor:default}.MAiD8G_spinning{animation:1s linear infinite MAiD8G_spin}@keyframes MAiD8G_spin{to{transform:rotate(360deg)}}.MAiD8G_toolbar{border-bottom:1px solid var(--dsw-alias-border-l2);flex:none;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;display:flex}.MAiD8G_changesOnly{color:var(--dsw-alias-label-secondary);cursor:pointer;align-items:center;gap:6px;font-size:12px;line-height:18px;display:inline-flex}.MAiD8G_changesOnly input{accent-color:var(--dsw-alias-brand-primary,#4d6bfe);margin:0}.MAiD8G_changedCount{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}.MAiD8G_treePane{flex:1;min-height:0;padding:6px 6px 10px;overflow-y:auto}.MAiD8G_tree,.MAiD8G_nodeWrap{min-width:0}.MAiD8G_treeRow{box-sizing:border-box;width:100%;height:28px;color:var(--dsw-alias-label-primary);text-align:left;cursor:pointer;background:0 0;border:none;border-radius:8px;align-items:center;gap:6px;padding:0 6px;font-size:13px;line-height:20px;display:flex}.MAiD8G_treeRow:hover{background:var(--dsw-alias-interactive-bg-hover)}.MAiD8G_fileRow.MAiD8G_selected,.MAiD8G_fileRow.MAiD8G_selected:hover{background:var(--dsw-alias-interactive-bg-selected,var(--dsw-alias-interactive-bg-hover))}.MAiD8G_chevron{width:14px;height:14px;color:var(--dsw-alias-label-tertiary);transition:transform .12s var(--ds-ease-in-out);flex:none}.MAiD8G_chevronOpen{transform:rotate(90deg)}.MAiD8G_folderIcon{width:16px;height:16px;color:var(--dsw-alias-label-secondary);flex:none}.MAiD8G_fileSpacer{flex:none;width:14px}.MAiD8G_nodeName,.MAiD8G_fileName{text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0;overflow:hidden}.MAiD8G_dirtyDot{background:var(--dsw-alias-state-warning-primary,#d99b2b);border-radius:999px;flex:none;width:6px;height:6px}.MAiD8G_status{text-align:center;letter-spacing:.02em;border-radius:999px;flex:none;min-width:22px;padding:0 5px;font-size:10px;font-weight:600;line-height:16px}.MAiD8G_status_unmerged{color:var(--dsw-alias-state-error-primary,#d83e3e);background:#d83e3e1f}.MAiD8G_status_untracked{color:var(--dsw-alias-state-warning-primary,#d99b2b);background:#d99b2b24}.MAiD8G_status_deleted{color:var(--dsw-alias-state-error-primary,#d83e3e);background:#d83e3e1f}.MAiD8G_status_added{color:var(--dsw-alias-state-success-primary,#3aab6f);background:#3aab6f24}.MAiD8G_status_renamed{color:var(--dsw-alias-state-info-primary,#4d6bfe);background:#4d6bfe1f}.MAiD8G_status_modified{color:var(--dsw-alias-state-warning-primary,#d99b2b);background:#d99b2b24}.MAiD8G_status_other{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}.MAiD8G_empty{color:var(--dsw-alias-label-tertiary);text-align:center;padding:12px 10px;font-size:12px;line-height:18px}.MAiD8G_error{color:var(--dsw-alias-state-error-primary,#d83e3e);overflow-wrap:anywhere;background:#d83e3e1f;border:1px solid #d83e3e66;border-radius:10px;margin:10px;padding:10px;font-size:12px;line-height:18px}.MAiD8G_errorDetail{color:var(--dsw-alias-label-tertiary);margin-top:4px}.MAiD8G_error button{color:inherit;cursor:pointer;background:0 0;border:1px solid;border-radius:999px;margin-top:8px;padding:4px 10px}.MAiD8G_truncated{color:var(--dsw-alias-label-tertiary);text-align:center;padding:6px 12px 10px;font-size:11px;line-height:16px}.MAiD8G_preview{background:var(--dsw-alias-bg-base);min-width:0;height:100%;color:var(--dsw-alias-label-primary);flex-direction:column;display:flex}.MAiD8G_detailPath{min-width:0;color:var(--dsw-alias-label-secondary);font-family:var(--ds-font-family-code,monospace);text-overflow:ellipsis;white-space:nowrap;flex:1;font-size:12px;line-height:18px;overflow:hidden}.MAiD8G_detailTabs{flex:none;gap:4px;padding:0 12px 8px;display:flex}.MAiD8G_tab{color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:1px solid #0000;border-radius:999px;padding:3px 10px;font-size:12px;line-height:18px}.MAiD8G_tab:hover{background:var(--dsw-alias-interactive-bg-hover)}.MAiD8G_tab.MAiD8G_active{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-interactive-bg-selected,var(--dsw-alias-interactive-bg-hover));color:var(--dsw-alias-label-primary)}.MAiD8G_detailBody{flex:1;min-height:0;padding:6px 12px 12px;overflow:auto}.MAiD8G_code,.MAiD8G_diff{font-family:var(--ds-font-family-code,monospace);white-space:pre-wrap;word-break:break-word;margin:0;font-size:12px;line-height:18px}.MAiD8G_diffLine{white-space:pre-wrap;border-radius:4px;min-height:18px;padding:0 6px}.MAiD8G_diffLine.MAiD8G_add{color:var(--dsw-alias-state-success-primary,#3aab6f);background:#3aab6f24}.MAiD8G_diffLine.MAiD8G_remove{color:var(--dsw-alias-state-error-primary,#d83e3e);background:#d83e3e1f}.MAiD8G_diffLine.MAiD8G_hunk{color:var(--dsw-alias-state-info-primary,#4d6bfe)}.MAiD8G_diffLine.MAiD8G_diffHeader{color:var(--dsw-alias-label-secondary);font-weight:600}.MAiD8G_railSpacer{flex:1;min-height:0}.MAiD8G_railButtonActive{background:var(--dsw-alias-interactive-bg-selected,var(--dsw-alias-interactive-bg-hover));color:var(--dsw-alias-label-primary)}.MAiD8G_activityBar{border-top:1px solid var(--dsw-alias-border-l1);background:var(--dsw-specific-sidebar-fill);flex:none;justify-content:center;gap:4px;padding:6px 0 8px;display:flex}.MAiD8G_activityButton{width:28px;height:28px;color:var(--dsw-alias-label-tertiary);cursor:pointer;background:0 0;border:none;border-radius:8px;place-items:center;padding:0;display:grid}.MAiD8G_activityButton:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.MAiD8G_activityButtonActive,.MAiD8G_activityButtonActive:hover{background:var(--dsw-alias-interactive-bg-selected,var(--dsw-alias-interactive-bg-hover));color:var(--dsw-alias-label-primary)}.MAiD8G_scmPane{flex:1;min-height:0;padding:8px 10px 10px;overflow-y:auto}.MAiD8G_scmCommitBox{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);border-radius:10px;flex:none;padding:8px}.MAiD8G_scmMessage{box-sizing:border-box;resize:vertical;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);width:100%;color:var(--dsw-alias-label-primary);font:inherit;border-radius:8px;outline:none;padding:6px 8px;font-size:12px;line-height:18px;display:block}.MAiD8G_scmMessage:focus{border-color:var(--dsw-alias-state-business-primary,#4d6bfe)}.MAiD8G_scmActions{justify-content:flex-end;align-items:center;gap:6px;margin-top:8px;display:flex}.MAiD8G_scmAction,.MAiD8G_scmBulkAction{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-button-secondary-bg,var(--dsw-alias-interactive-bg-hover));color:var(--dsw-alias-label-primary);cursor:pointer;border-radius:999px;padding:4px 10px;font-size:12px;line-height:18px}.MAiD8G_scmAction{background:var(--dsw-alias-state-business-primary,#4d6bfe);color:#fff;border-color:#0000;min-width:64px}.MAiD8G_scmAction:disabled,.MAiD8G_scmBulkAction:disabled{opacity:.45;cursor:default}.MAiD8G_scmBulkActions{align-items:center;gap:4px;margin-top:8px;display:flex}.MAiD8G_scmBulkAction{align-items:center;gap:4px;padding:3px 8px;display:inline-flex}.MAiD8G_scmGroup{margin-top:12px}.MAiD8G_scmGroupTitle{height:24px;color:var(--dsw-alias-label-secondary);text-transform:uppercase;justify-content:space-between;align-items:center;gap:8px;padding:0 2px;font-size:11px;font-weight:600;line-height:18px;display:flex}.MAiD8G_scmRow{border-radius:8px;align-items:center;gap:4px;height:30px;padding:0 2px 0 6px;display:flex}.MAiD8G_scmRow:hover{background:var(--dsw-alias-interactive-bg-hover)}.MAiD8G_scmRowMain{min-width:0;height:100%;color:var(--dsw-alias-label-primary);text-align:left;cursor:pointer;background:0 0;border:none;flex:1;align-items:center;gap:6px;padding:0;font-size:13px;line-height:20px;display:flex}.MAiD8G_scmOriginal{max-width:120px;color:var(--dsw-alias-label-tertiary);text-overflow:ellipsis;white-space:nowrap;flex:none;font-size:11px;line-height:16px;overflow:hidden}";
		const tagId = "@zhangsan5213/dsh-right_sidebar/WorkspaceFileExplorer.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "@zhangsan5213/dsh-right_sidebar";
			tag.dataset.pluginCss = tagId;
			tag.textContent = css;
			document.head.appendChild(tag);
		}
		var WorkspaceFileExplorer_module_css_default = {
			"active": "MAiD8G_active",
			"activityBar": "MAiD8G_activityBar",
			"activityButton": "MAiD8G_activityButton",
			"activityButtonActive": "MAiD8G_activityButtonActive",
			"add": "MAiD8G_add",
			"changedCount": "MAiD8G_changedCount",
			"changesOnly": "MAiD8G_changesOnly",
			"chevron": "MAiD8G_chevron",
			"chevronOpen": "MAiD8G_chevronOpen",
			"code": "MAiD8G_code",
			"detailBody": "MAiD8G_detailBody",
			"detailPath": "MAiD8G_detailPath",
			"detailTabs": "MAiD8G_detailTabs",
			"diff": "MAiD8G_diff",
			"diffHeader": "MAiD8G_diffHeader",
			"diffLine": "MAiD8G_diffLine",
			"dirtyDot": "MAiD8G_dirtyDot",
			"empty": "MAiD8G_empty",
			"error": "MAiD8G_error",
			"errorDetail": "MAiD8G_errorDetail",
			"fileName": "MAiD8G_fileName",
			"fileRow": "MAiD8G_fileRow",
			"fileSpacer": "MAiD8G_fileSpacer",
			"folderIcon": "MAiD8G_folderIcon",
			"header": "MAiD8G_header",
			"headerActions": "MAiD8G_headerActions",
			"hunk": "MAiD8G_hunk",
			"iconButton": "MAiD8G_iconButton",
			"nodeName": "MAiD8G_nodeName",
			"nodeWrap": "MAiD8G_nodeWrap",
			"panel": "MAiD8G_panel",
			"preview": "MAiD8G_preview",
			"previewHeader": "MAiD8G_previewHeader",
			"rail": "MAiD8G_rail",
			"railButton": "MAiD8G_railButton",
			"railButtonActive": "MAiD8G_railButtonActive",
			"railIcon": "MAiD8G_railIcon",
			"railSpacer": "MAiD8G_railSpacer",
			"remove": "MAiD8G_remove",
			"scmAction": "MAiD8G_scmAction",
			"scmActions": "MAiD8G_scmActions",
			"scmBulkAction": "MAiD8G_scmBulkAction",
			"scmBulkActions": "MAiD8G_scmBulkActions",
			"scmCommitBox": "MAiD8G_scmCommitBox",
			"scmGroup": "MAiD8G_scmGroup",
			"scmGroupTitle": "MAiD8G_scmGroupTitle",
			"scmMessage": "MAiD8G_scmMessage",
			"scmOriginal": "MAiD8G_scmOriginal",
			"scmPane": "MAiD8G_scmPane",
			"scmRow": "MAiD8G_scmRow",
			"scmRowMain": "MAiD8G_scmRowMain",
			"selected": "MAiD8G_selected",
			"spin": "MAiD8G_spin",
			"spinning": "MAiD8G_spinning",
			"status": "MAiD8G_status",
			"status_added": "MAiD8G_status_added",
			"status_deleted": "MAiD8G_status_deleted",
			"status_modified": "MAiD8G_status_modified",
			"status_other": "MAiD8G_status_other",
			"status_renamed": "MAiD8G_status_renamed",
			"status_unmerged": "MAiD8G_status_unmerged",
			"status_untracked": "MAiD8G_status_untracked",
			"subtitle": "MAiD8G_subtitle",
			"tab": "MAiD8G_tab",
			"title": "MAiD8G_title",
			"titleGroup": "MAiD8G_titleGroup",
			"titleIcon": "MAiD8G_titleIcon",
			"titleText": "MAiD8G_titleText",
			"toolbar": "MAiD8G_toolbar",
			"tree": "MAiD8G_tree",
			"treePane": "MAiD8G_treePane",
			"treeRow": "MAiD8G_treeRow",
			"truncated": "MAiD8G_truncated"
		};
		//#endregion
		//#region src/client/files/SourceControlPanel.tsx
		/**
		* VS Code-like Source Control view. It reads the same porcelain status
		* snapshot as the file tree, groups it into staged/unstaged lists, and drives
		* the Host `/scm` mutation verbs (stage / unstage / commit). Discard, push,
		* and pull are intentionally absent from this first version.
		*/
		const TONE_CLASS = {
			unmerged: WorkspaceFileExplorer_module_css_default.status_unmerged,
			untracked: WorkspaceFileExplorer_module_css_default.status_untracked,
			deleted: WorkspaceFileExplorer_module_css_default.status_deleted,
			added: WorkspaceFileExplorer_module_css_default.status_added,
			renamed: WorkspaceFileExplorer_module_css_default.status_renamed,
			modified: WorkspaceFileExplorer_module_css_default.status_modified,
			other: WorkspaceFileExplorer_module_css_default.status_other
		};
		/** Compact status badge shared by both groups. */
		function StatusBadge({ status }) {
			if (status === null) return null;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				className: clsx(WorkspaceFileExplorer_module_css_default.status, TONE_CLASS[gitStatusTone(status)]),
				children: gitStatusLabel(status)
			});
		}
		/** One source-control file row plus its stage/unstage affordance. */
		function ScmRow({ entry, action, onAction, onOpen }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: clsx(WorkspaceFileExplorer_module_css_default.scmRow, WorkspaceFileExplorer_module_css_default.fileRow),
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
					type: "button",
					className: WorkspaceFileExplorer_module_css_default.scmRowMain,
					onClick: () => {
						onOpen(entry);
					},
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: WorkspaceFileExplorer_module_css_default.fileName,
							title: entry.path,
							children: entry.path
						}),
						entry.originalPath !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: WorkspaceFileExplorer_module_css_default.scmOriginal,
							title: entry.originalPath,
							children: ["← ", entry.originalPath]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(StatusBadge, { status: entry.status })
					]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					className: WorkspaceFileExplorer_module_css_default.iconButton,
					"aria-label": action === "stage" ? "Stage" : "Unstage",
					title: action === "stage" ? "Stage" : "Unstage",
					onClick: () => {
						onAction(entry);
					},
					children: action === "stage" ? "+" : "−"
				})]
			});
		}
		function SourceControlPanel({ rootPath, actions, sourceControl, openPreview, refreshTree, t }) {
			const [snapshot, setSnapshot] = (0, react.useState)(null);
			const [loading, setLoading] = (0, react.useState)(false);
			const [error, setError] = (0, react.useState)(null);
			const [message, setMessage] = (0, react.useState)("");
			const [busy, setBusy] = (0, react.useState)(null);
			const request = (0, react.useRef)(null);
			const load = (0, react.useCallback)(async () => {
				request.current?.abort();
				const next = new AbortController();
				request.current = next;
				setLoading(true);
				setError(null);
				try {
					setSnapshot(await sourceControl.status(rootPath, next.signal));
				} catch (reason) {
					if (next.signal.aborted) return;
					setSnapshot(null);
					setError(reason instanceof Error ? reason.message : String(reason));
				} finally {
					if (!next.signal.aborted) setLoading(false);
				}
			}, [rootPath, sourceControl]);
			(0, react.useEffect)(() => {
				load();
				return () => {
					request.current?.abort();
				};
			}, [load]);
			const changed = (0, react.useMemo)(() => snapshot?.files.filter((entry) => entry.status !== null) ?? [], [snapshot]);
			const staged = (0, react.useMemo)(() => changed.filter((entry) => isGitStaged(entry.status)), [changed]);
			const unstaged = (0, react.useMemo)(() => changed.filter((entry) => isGitUnstaged(entry.status) || isGitUntracked(entry.status)), [changed]);
			const run = (0, react.useCallback)(async (label, task) => {
				setBusy(label);
				setError(null);
				try {
					await task();
					await load();
					refreshTree();
				} catch (reason) {
					setError(reason instanceof Error ? reason.message : String(reason));
				} finally {
					setBusy(null);
				}
			}, [load, refreshTree]);
			const openFile = (0, react.useCallback)((entry) => {
				actions.select(entry.path, rootPath, "diff");
				openPreview();
			}, [
				actions,
				openPreview,
				rootPath
			]);
			if (loading && snapshot === null) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: WorkspaceFileExplorer_module_css_default.scmPane,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: WorkspaceFileExplorer_module_css_default.empty,
					children: t("scm.loading")
				})
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: WorkspaceFileExplorer_module_css_default.scmPane,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: WorkspaceFileExplorer_module_css_default.scmCommitBox,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
								className: WorkspaceFileExplorer_module_css_default.scmMessage,
								value: message,
								placeholder: t("scm.commitPlaceholder"),
								rows: 3,
								onChange: (event) => {
									setMessage(event.currentTarget.value);
								}
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: WorkspaceFileExplorer_module_css_default.scmActions,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: WorkspaceFileExplorer_module_css_default.scmAction,
									disabled: busy !== null || message.trim() === "" || staged.length === 0,
									onClick: () => {
										run("commit", async () => {
											await sourceControl.commit(rootPath, message);
											setMessage("");
										});
									},
									children: t("scm.commit")
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: WorkspaceFileExplorer_module_css_default.iconButton,
									"aria-label": t("files.refresh"),
									disabled: busy !== null,
									onClick: () => {
										run("refresh", async () => {});
									},
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconRefreshOutline16, { className: busy === "refresh" ? WorkspaceFileExplorer_module_css_default.spinning : void 0 })
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: WorkspaceFileExplorer_module_css_default.scmBulkActions,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
									type: "button",
									className: WorkspaceFileExplorer_module_css_default.scmBulkAction,
									disabled: busy !== null || unstaged.length === 0,
									onClick: () => {
										run("stageAll", async () => {
											await sourceControl.stageAll(rootPath);
										});
									},
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCheckOutline16, {}),
										" ",
										t("scm.stageAll")
									]
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: WorkspaceFileExplorer_module_css_default.scmBulkAction,
									disabled: busy !== null || staged.length === 0,
									onClick: () => {
										run("unstageAll", async () => {
											await sourceControl.unstageAll(rootPath);
										});
									},
									children: t("scm.unstageAll")
								})]
							})
						]
					}),
					error !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: WorkspaceFileExplorer_module_css_default.error,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { children: error })
					}),
					snapshot !== null && changed.length === 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: WorkspaceFileExplorer_module_css_default.empty,
						children: t("scm.noChanges")
					}),
					staged.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
						className: WorkspaceFileExplorer_module_css_default.scmGroup,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: WorkspaceFileExplorer_module_css_default.scmGroupTitle,
							children: [
								t("scm.stagedChanges"),
								" (",
								staged.length,
								")",
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: WorkspaceFileExplorer_module_css_default.scmBulkAction,
									disabled: busy !== null,
									onClick: () => {
										run("unstageAll", async () => {
											await sourceControl.unstage(rootPath, staged.map((entry) => entry.path));
										});
									},
									children: t("scm.unstageAll")
								})
							]
						}), staged.map((entry) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ScmRow, {
							entry,
							action: "unstage",
							onAction: (selected) => {
								run("unstage", async () => {
									await sourceControl.unstage(rootPath, [selected.path]);
								});
							},
							onOpen: openFile
						}, `staged:${entry.path}`))]
					}),
					unstaged.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
						className: WorkspaceFileExplorer_module_css_default.scmGroup,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: WorkspaceFileExplorer_module_css_default.scmGroupTitle,
							children: [
								t("scm.changes"),
								" (",
								unstaged.length,
								")",
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: WorkspaceFileExplorer_module_css_default.scmBulkAction,
									disabled: busy !== null,
									onClick: () => {
										run("stageAll", async () => {
											await sourceControl.stage(rootPath, unstaged.map((entry) => entry.path));
										});
									},
									children: t("scm.stageAll")
								})
							]
						}), unstaged.map((entry) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ScmRow, {
							entry,
							action: "stage",
							onAction: (selected) => {
								run("stage", async () => {
									await sourceControl.stage(rootPath, [selected.path]);
								});
							},
							onOpen: openFile
						}, `unstaged:${entry.path}`))]
					})
				]
			});
		}
		//#endregion
		//#region src/client/files/WorkspaceFilePanel.tsx
		/**
		* Workspace-file tree column. ui-layout owns the column geometry and passes
		* `collapsed`/`width` exactly like the left sidebar; this component renders
		* either the 56px rail (one file-tree button) or the full tree with header,
		* Git-status filter, and the interactive rows.
		*/
		/** Build the local tree once per Host snapshot; directories inherit a dirty mark. */
		function buildTree(tree) {
			const root = {
				name: "",
				path: "",
				kind: "dir",
				status: null,
				dirty: false,
				children: []
			};
			const dirs = /* @__PURE__ */ new Map();
			for (const entry of tree.files) {
				const parts = entry.path.split("/").filter(Boolean);
				if (parts.length === 0) continue;
				let current = root;
				let prefix = "";
				for (let index = 0; index < parts.length - 1; index++) {
					const name = parts[index] ?? "";
					prefix = prefix === "" ? name : `${prefix}/${name}`;
					let dir = dirs.get(prefix);
					if (dir === void 0) {
						dir = {
							name,
							path: prefix,
							kind: "dir",
							status: null,
							dirty: false,
							children: []
						};
						dirs.set(prefix, dir);
						current.children.push(dir);
					}
					current = dir;
				}
				current.children.push({
					name: parts.at(-1) ?? "",
					path: entry.path,
					kind: "file",
					status: entry.status,
					...entry.originalPath === void 0 ? {} : { originalPath: entry.originalPath },
					dirty: entry.status !== null,
					children: []
				});
			}
			const markDirty = (node) => {
				if (node.kind === "file") return node.dirty;
				const childDirty = node.children.some(markDirty);
				node.dirty = childDirty;
				return childDirty;
			};
			markDirty(root);
			const sortNode = (node) => {
				node.children.sort((a, b) => {
					if (a.kind !== b.kind) return a.kind === "dir" ? -1 : 1;
					return a.name.localeCompare(b.name);
				});
				for (const child of node.children) sortNode(child);
			};
			sortNode(root);
			return root;
		}
		const STATUS_TONE_CLASS = {
			unmerged: WorkspaceFileExplorer_module_css_default.status_unmerged,
			untracked: WorkspaceFileExplorer_module_css_default.status_untracked,
			deleted: WorkspaceFileExplorer_module_css_default.status_deleted,
			added: WorkspaceFileExplorer_module_css_default.status_added,
			renamed: WorkspaceFileExplorer_module_css_default.status_renamed,
			modified: WorkspaceFileExplorer_module_css_default.status_modified,
			other: WorkspaceFileExplorer_module_css_default.status_other
		};
		function WorkspaceFilePanel({ collapsed, width, useSessions, useWorkspaces, useStore, actions, listWorkspaceFiles, openFiles, openSourceControl, sourceControl, closePanel, openPreview, closePreview, t }) {
			const [tree, setTree] = (0, react.useState)(null);
			const [treeLoading, setTreeLoading] = (0, react.useState)(false);
			const [treeError, setTreeError] = (0, react.useState)(null);
			const [changesOnly, setChangesOnly] = (0, react.useState)(false);
			const [expanded, setExpanded] = (0, react.useState)(/* @__PURE__ */ new Set());
			const treeRequest = (0, react.useRef)(null);
			const selectedPath = useStore((s) => s.selectedPath);
			const activeView = useStore((s) => s.activeView);
			const sessionCwd = useSessions((s) => s.current === void 0 ? void 0 : s.byId[s.current]?.cwd);
			const workspaces = useWorkspaces((s) => s.items);
			const recentWorkspaceId = useWorkspaces((s) => s.recentWorkspaceId);
			const rootPath = (0, react.useMemo)(() => {
				if (sessionCwd !== void 0 && sessionCwd !== "") return sessionCwd;
				if (workspaces.length > 0) return (workspaces.find((workspace) => workspace.workspaceId === recentWorkspaceId) ?? workspaces[0])?.path;
			}, [
				recentWorkspaceId,
				sessionCwd,
				workspaces
			]);
			const rootName = (0, react.useMemo)(() => {
				if (rootPath === void 0) return "";
				return rootPath.split(/[\\/]/).filter(Boolean).at(-1) ?? rootPath;
			}, [rootPath]);
			const loadTree = (0, react.useCallback)(async (path) => {
				treeRequest.current?.abort();
				const request = new AbortController();
				treeRequest.current = request;
				setTreeLoading(true);
				setTreeError(null);
				try {
					setTree(await listWorkspaceFiles(path, request.signal));
				} catch (error) {
					if (request.signal.aborted) return;
					setTree(null);
					setTreeError(error instanceof Error ? error.message : String(error));
				} finally {
					if (!request.signal.aborted) setTreeLoading(false);
				}
			}, [listWorkspaceFiles]);
			const previousRoot = (0, react.useRef)(rootPath);
			(0, react.useEffect)(() => {
				if (previousRoot.current !== void 0 && previousRoot.current !== rootPath) {
					closePreview();
					setExpanded(/* @__PURE__ */ new Set());
				}
				previousRoot.current = rootPath;
			}, [closePreview, rootPath]);
			(0, react.useEffect)(() => {
				if (collapsed || rootPath === void 0 || activeView !== "files") return;
				loadTree(rootPath);
				return () => {
					treeRequest.current?.abort();
				};
			}, [
				activeView,
				collapsed,
				loadTree,
				rootPath
			]);
			(0, react.useEffect)(() => () => {
				treeRequest.current?.abort();
			}, []);
			const root = (0, react.useMemo)(() => tree === null ? null : buildTree(tree), [tree]);
			const changedCount = (0, react.useMemo)(() => tree?.files.reduce((sum, entry) => sum + (entry.status === null ? 0 : 1), 0) ?? 0, [tree]);
			const visibleRoot = (0, react.useMemo)(() => {
				if (root === null || !changesOnly) return root;
				const filter = (node) => {
					if (node.kind === "file") return node.dirty ? node : null;
					const children = node.children.map(filter).filter((child) => child !== null);
					if (children.length === 0 && node.path !== "") return null;
					return {
						...node,
						children
					};
				};
				return filter(root);
			}, [changesOnly, root]);
			const toggleDir = (0, react.useCallback)((path) => {
				setExpanded((previous) => {
					const next = new Set(previous);
					if (next.has(path)) next.delete(path);
					else next.add(path);
					return next;
				});
			}, []);
			const renderNode = (0, react.useCallback)((node, depth) => {
				const indent = { paddingLeft: `${10 + depth * 14}px` };
				if (node.kind === "dir") {
					const isOpen = expanded.has(node.path);
					return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: WorkspaceFileExplorer_module_css_default.nodeWrap,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							type: "button",
							className: clsx(WorkspaceFileExplorer_module_css_default.treeRow, WorkspaceFileExplorer_module_css_default.dirRow),
							style: indent,
							"aria-expanded": isOpen,
							onClick: () => {
								toggleDir(node.path);
							},
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconChevronRightOutline14, { className: clsx(WorkspaceFileExplorer_module_css_default.chevron, isOpen && WorkspaceFileExplorer_module_css_default.chevronOpen) }),
								isOpen ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconFolderOpen16, { className: WorkspaceFileExplorer_module_css_default.folderIcon }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconFolderClose16, { className: WorkspaceFileExplorer_module_css_default.folderIcon }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: WorkspaceFileExplorer_module_css_default.nodeName,
									children: node.name
								}),
								node.dirty && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: WorkspaceFileExplorer_module_css_default.dirtyDot,
									title: t("files.changesOnly")
								})
							]
						}), isOpen && node.children.map((child) => renderNode(child, depth + 1))]
					}, `dir:${node.path}`);
				}
				const entry = tree?.files.find((file) => file.path === node.path) ?? {
					path: node.path,
					status: node.status,
					...node.originalPath === void 0 ? {} : { originalPath: node.originalPath }
				};
				return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
					type: "button",
					className: clsx(WorkspaceFileExplorer_module_css_default.treeRow, WorkspaceFileExplorer_module_css_default.fileRow, selectedPath === node.path && WorkspaceFileExplorer_module_css_default.selected),
					style: indent,
					onClick: () => {
						actions.select(entry.path, rootPath ?? "", entry.status === null ? "content" : "diff");
						openPreview();
					},
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: WorkspaceFileExplorer_module_css_default.fileSpacer }),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: WorkspaceFileExplorer_module_css_default.fileName,
							title: node.path,
							children: node.name
						}),
						node.status !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: clsx(WorkspaceFileExplorer_module_css_default.status, STATUS_TONE_CLASS[gitStatusTone(node.status)]),
							children: gitStatusLabel(node.status)
						})
					]
				}, `file:${node.path}`);
			}, [
				actions,
				expanded,
				openPreview,
				rootPath,
				selectedPath,
				t,
				tree
			]);
			const scmActive = activeView === "source-control";
			const refreshTree = (0, react.useCallback)(() => {
				if (rootPath !== void 0) loadTree(rootPath);
			}, [loadTree, rootPath]);
			if (collapsed) return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("aside", {
				className: WorkspaceFileExplorer_module_css_default.rail,
				"data-collapsed": true,
				"aria-label": t("files.toggle"),
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
						label: t("files.toggle"),
						side: "top",
						delayMs: 500,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: clsx(WorkspaceFileExplorer_module_css_default.railButton, activeView === "files" && WorkspaceFileExplorer_module_css_default.railButtonActive),
							"aria-label": t("files.toggle"),
							"aria-expanded": false,
							onClick: () => {
								openFiles();
							},
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconPanelLeftOutline16, { className: WorkspaceFileExplorer_module_css_default.railIcon })
						})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
						label: t("activity.sourceControl"),
						side: "top",
						delayMs: 500,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: clsx(WorkspaceFileExplorer_module_css_default.railButton, activeView === "source-control" && WorkspaceFileExplorer_module_css_default.railButtonActive),
							"aria-label": t("activity.sourceControl"),
							"aria-expanded": false,
							onClick: () => {
								openSourceControl();
							},
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconBranchOutline16, { className: WorkspaceFileExplorer_module_css_default.railIcon })
						})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { className: WorkspaceFileExplorer_module_css_default.railSpacer })
				]
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("aside", {
				className: WorkspaceFileExplorer_module_css_default.panel,
				style: { width },
				"aria-label": scmActive ? t("scm.title") : t("files.title"),
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("header", {
						className: WorkspaceFileExplorer_module_css_default.header,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: WorkspaceFileExplorer_module_css_default.titleGroup,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconBranchOutline16, { className: WorkspaceFileExplorer_module_css_default.titleIcon }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: WorkspaceFileExplorer_module_css_default.titleText,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: WorkspaceFileExplorer_module_css_default.title,
									children: scmActive ? t("scm.title") : rootName
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: WorkspaceFileExplorer_module_css_default.subtitle,
									title: rootPath,
									children: rootPath
								})]
							})]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: WorkspaceFileExplorer_module_css_default.headerActions,
							children: [!scmActive && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
								label: t("files.refresh"),
								side: "bottom",
								delayMs: 500,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: WorkspaceFileExplorer_module_css_default.iconButton,
									"aria-label": t("files.refresh"),
									disabled: treeLoading || rootPath === void 0,
									onClick: () => {
										if (rootPath !== void 0) loadTree(rootPath);
									},
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconRefreshOutline16, { className: treeLoading ? WorkspaceFileExplorer_module_css_default.spinning : void 0 })
								})
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
								label: t("files.close"),
								side: "bottom",
								delayMs: 500,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: WorkspaceFileExplorer_module_css_default.iconButton,
									"aria-label": t("files.close"),
									onClick: () => {
										closePanel();
									},
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCloseOutline16, {})
								})
							})]
						})]
					}),
					scmActive ? rootPath === void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: WorkspaceFileExplorer_module_css_default.treePane,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: WorkspaceFileExplorer_module_css_default.empty,
							children: t("files.noWorkspace")
						})
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(SourceControlPanel, {
						rootPath,
						actions,
						sourceControl,
						openPreview,
						refreshTree,
						t
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: WorkspaceFileExplorer_module_css_default.toolbar,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
							className: WorkspaceFileExplorer_module_css_default.changesOnly,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: changesOnly,
								onChange: (event) => {
									setChangesOnly(event.currentTarget.checked);
								}
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("files.changesOnly") })]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: WorkspaceFileExplorer_module_css_default.changedCount,
							children: t("files.changed", { n: changedCount })
						})]
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: WorkspaceFileExplorer_module_css_default.treePane,
						children: [
							rootPath === void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: WorkspaceFileExplorer_module_css_default.empty,
								children: t("files.noWorkspace")
							}),
							rootPath !== void 0 && treeLoading && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: WorkspaceFileExplorer_module_css_default.empty,
								children: t("files.loading")
							}),
							rootPath !== void 0 && !treeLoading && treeError !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: WorkspaceFileExplorer_module_css_default.error,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { children: treeError }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										loadTree(rootPath);
									},
									children: t("files.retry")
								})]
							}),
							rootPath !== void 0 && !treeLoading && treeError === null && visibleRoot !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: WorkspaceFileExplorer_module_css_default.tree,
								role: "tree",
								children: [visibleRoot.children.map((node) => renderNode(node, 0)), visibleRoot.children.length === 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: WorkspaceFileExplorer_module_css_default.empty,
									children: t("files.empty")
								})]
							}),
							tree !== null && tree.truncated && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: WorkspaceFileExplorer_module_css_default.truncated,
								children: t("files.truncated", { n: tree.files.length })
							})
						]
					})] }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: WorkspaceFileExplorer_module_css_default.activityBar,
						role: "tablist",
						"aria-label": "Workspace activities",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							role: "tab",
							"aria-selected": activeView === "files",
							className: clsx(WorkspaceFileExplorer_module_css_default.activityButton, activeView === "files" && WorkspaceFileExplorer_module_css_default.activityButtonActive),
							"aria-label": t("files.toggle"),
							onClick: () => {
								actions.setActiveView("files");
							},
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconPanelLeftOutline16, {})
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							role: "tab",
							"aria-selected": scmActive,
							className: clsx(WorkspaceFileExplorer_module_css_default.activityButton, scmActive && WorkspaceFileExplorer_module_css_default.activityButtonActive),
							"aria-label": t("activity.sourceControl"),
							onClick: () => {
								actions.setActiveView("source-control");
							},
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconBranchOutline16, {})
						})]
					})
				]
			});
		}
		//#endregion
		//#region src/client/files/WorkspaceFilePreview.tsx
		/**
		* File-preview column: reads the shared viewing store's selection and renders
		* the Content/Diff tabs. The tree column writes the selection and opens this
		* column through ctx.layout; this component only renders the selected file.
		*/
		const EMPTY_DETAIL = {
			loading: false,
			content: null,
			binary: false,
			truncated: false,
			diff: null,
			contentError: null,
			diffError: null
		};
		/** Case-fold one file name to its syntax-highlight language, if known. */
		function langOf(name) {
			const ext = name.includes(".") ? name.slice(name.lastIndexOf(".") + 1).toLowerCase() : "";
			if (ext === "ts" || ext === "tsx" || ext === "mts" || ext === "cts") return "typescript";
			if (ext === "js" || ext === "jsx" || ext === "mjs" || ext === "cjs") return "javascript";
			if (ext === "json") return "json";
			if (ext === "css") return "css";
			if (ext === "html" || ext === "htm") return "html";
			if (ext === "md" || ext === "markdown") return "markdown";
			if (ext === "py") return "python";
			if (ext === "sh" || ext === "bash") return "shellscript";
			if (ext === "yaml" || ext === "yml") return "yaml";
			if (ext === "toml") return "toml";
		}
		function WorkspaceFilePreview({ useStore, actions, readWorkspaceFile, workspaceFileDiff, closePreview, t }) {
			const selectedPath = useStore((s) => s.selectedPath);
			const selectedRootPath = useStore((s) => s.selectedRootPath);
			const detailMode = useStore((s) => s.detailMode);
			const [detail, setDetail] = (0, react.useState)(EMPTY_DETAIL);
			const request = (0, react.useRef)(null);
			const loadDetail = (0, react.useCallback)(async (rootPath, filePath) => {
				request.current?.abort();
				const next = new AbortController();
				request.current = next;
				setDetail({
					...EMPTY_DETAIL,
					loading: true
				});
				const content = readWorkspaceFile(rootPath, filePath, next.signal).then((value) => ({ value }), (error) => ({ error }));
				const diff = workspaceFileDiff(rootPath, filePath, next.signal).then((value) => ({ value }), (error) => ({ error }));
				const [contentResult, diffResult] = await Promise.all([content, diff]);
				if (next.signal.aborted) return;
				setDetail({
					loading: false,
					content: "value" in contentResult ? contentResult.value.content : null,
					binary: "value" in contentResult && contentResult.value.binary,
					truncated: "value" in contentResult && contentResult.value.truncated,
					diff: "value" in diffResult ? diffResult.value.diff : null,
					contentError: "error" in contentResult ? contentResult.error instanceof Error ? contentResult.error.message : String(contentResult.error) : null,
					diffError: "error" in diffResult ? diffResult.error instanceof Error ? diffResult.error.message : String(diffResult.error) : null
				});
			}, [readWorkspaceFile, workspaceFileDiff]);
			(0, react.useEffect)(() => {
				if (selectedPath === null || selectedRootPath === null) return;
				loadDetail(selectedRootPath, selectedPath);
				return () => {
					request.current?.abort();
				};
			}, [
				loadDetail,
				selectedPath,
				selectedRootPath
			]);
			(0, react.useEffect)(() => () => {
				request.current?.abort();
			}, []);
			if (selectedPath === null || selectedRootPath === null) return null;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: WorkspaceFileExplorer_module_css_default.preview,
				"aria-label": t("files.title"),
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("header", {
						className: WorkspaceFileExplorer_module_css_default.previewHeader,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: WorkspaceFileExplorer_module_css_default.detailPath,
							title: selectedPath,
							children: selectedPath
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: WorkspaceFileExplorer_module_css_default.iconButton,
							"aria-label": t("files.close"),
							onClick: () => {
								closePreview();
							},
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCloseOutline16, {})
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: WorkspaceFileExplorer_module_css_default.detailTabs,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: clsx(WorkspaceFileExplorer_module_css_default.tab, detailMode === "content" && WorkspaceFileExplorer_module_css_default.active),
							onClick: () => {
								actions.setDetailMode("content");
							},
							children: t("files.content")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: clsx(WorkspaceFileExplorer_module_css_default.tab, detailMode === "diff" && WorkspaceFileExplorer_module_css_default.active),
							onClick: () => {
								actions.setDetailMode("diff");
							},
							children: t("files.diff")
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: WorkspaceFileExplorer_module_css_default.detailBody,
						children: [
							detail.loading && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: WorkspaceFileExplorer_module_css_default.empty,
								children: t("files.loading")
							}),
							!detail.loading && detailMode === "content" && detail.contentError !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: WorkspaceFileExplorer_module_css_default.error,
								children: [t("files.deleted"), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: WorkspaceFileExplorer_module_css_default.errorDetail,
									children: detail.contentError
								})]
							}),
							!detail.loading && detailMode === "content" && detail.contentError === null && detail.binary && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: WorkspaceFileExplorer_module_css_default.empty,
								children: t("files.binary")
							}),
							!detail.loading && detailMode === "content" && detail.contentError === null && !detail.binary && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("pre", {
								className: WorkspaceFileExplorer_module_css_default.code,
								"data-lang": langOf(selectedPath),
								children: [detail.content, detail.truncated ? "\n…" : ""]
							}),
							!detail.loading && detailMode === "diff" && detail.diffError !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: WorkspaceFileExplorer_module_css_default.error,
								children: detail.diffError
							}),
							!detail.loading && detailMode === "diff" && detail.diffError === null && detail.diff !== null && (detail.diff === "" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: WorkspaceFileExplorer_module_css_default.empty,
								children: t("files.noDiff")
							}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DiffText, { diff: detail.diff }))
						]
					})
				]
			});
		}
		/** Minimal unified-diff renderer: line prefixes drive the three colors. */
		function DiffText({ diff }) {
			const lines = (0, react.useMemo)(() => diff.split("\n"), [diff]);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("pre", {
				className: WorkspaceFileExplorer_module_css_default.diff,
				children: lines.map((line, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: clsx(WorkspaceFileExplorer_module_css_default.diffLine, line.startsWith("+") && !line.startsWith("+++") && WorkspaceFileExplorer_module_css_default.add, line.startsWith("-") && !line.startsWith("---") && WorkspaceFileExplorer_module_css_default.remove, line.startsWith("@@") && WorkspaceFileExplorer_module_css_default.hunk, line.startsWith("diff ") && WorkspaceFileExplorer_module_css_default.diffHeader),
					children: line === "" ? " " : line
				}, index))
			});
		}
		//#endregion
		//#region src/client/files/locales.ts
		/**
		* `workspace-files` namespace dictionaries for the right-docked explorer.
		*/
		/** Simplified Chinese dictionary (the key-set source of truth). */
		const zh = {
			"files.toggle": "文件",
			"files.title": "工作区文件",
			"files.refresh": "刷新",
			"files.close": "关闭",
			"files.changesOnly": "仅显示变更",
			"files.empty": "暂无文件",
			"files.noWorkspace": "未选择工作区",
			"files.loading": "正在加载文件树…",
			"files.retry": "重试",
			"files.content": "内容",
			"files.diff": "Diff",
			"files.noDiff": "无变更",
			"files.binary": "二进制文件不支持预览",
			"files.deleted": "文件已被删除（仅显示 Diff）",
			"files.truncated": "文件过多，仅显示前 {n} 个",
			"files.changed": "{n} 个变更",
			"activity.sourceControl": "源代码管理",
			"scm.title": "源代码管理",
			"scm.commit": "提交",
			"scm.commitPlaceholder": "提交信息（仅提交已暂存变更）",
			"scm.stage": "暂存",
			"scm.unstage": "取消暂存",
			"scm.stageAll": "全部暂存",
			"scm.unstageAll": "全部取消暂存",
			"scm.stagedChanges": "已暂存的更改",
			"scm.changes": "更改",
			"scm.noChanges": "暂无变更",
			"scm.loading": "正在加载源代码管理…",
			"scm.commitSuccess": "提交成功"
		};
		/** English dictionary, checked complete against the zh key set. */
		const en = {
			"files.toggle": "Files",
			"files.title": "Workspace files",
			"files.refresh": "Refresh",
			"files.close": "Close",
			"files.changesOnly": "Changes only",
			"files.empty": "No files",
			"files.noWorkspace": "No workspace selected",
			"files.loading": "Loading file tree…",
			"files.retry": "Retry",
			"files.content": "Content",
			"files.diff": "Diff",
			"files.noDiff": "No changes",
			"files.binary": "Binary files cannot be previewed",
			"files.deleted": "File deleted (Diff only)",
			"files.truncated": "Too many files; showing the first {n}",
			"files.changed": "{n} changed",
			"activity.sourceControl": "Source Control",
			"scm.title": "Source Control",
			"scm.commit": "Commit",
			"scm.commitPlaceholder": "Commit message (commits staged changes only)",
			"scm.stage": "Stage",
			"scm.unstage": "Unstage",
			"scm.stageAll": "Stage all",
			"scm.unstageAll": "Unstage all",
			"scm.stagedChanges": "Staged Changes",
			"scm.changes": "Changes",
			"scm.noChanges": "No changes",
			"scm.loading": "Loading source control…",
			"scm.commitSuccess": "Commit succeeded"
		};
		//#endregion
		//#region src/client/files/index.ts
		/** Dictionary namespace owned by this plugin. */
		const NS = "workspace-files";
		/** Services required before the two column registrations can mount. */
		const inject$1 = [
			"connection",
			"slots",
			"locale",
			"layout"
		];
		/** Shared result unwrapping for the host RPC channel. */
		async function callWorkspaceFiles(connection, endpoint, payload, signal) {
			const result = await connection.rpc.call(WORKSPACE_FILES_CHANNEL, endpoint, payload, signal);
			if (!result.ok) throw new Error(result.error.message);
			return result.value;
		}
		/** Shared result unwrapping for the source-control RPC channel. */
		async function callScm(connection, endpoint, payload, signal) {
			const result = await connection.rpc.call(SCM_CHANNEL, endpoint, payload, signal);
			if (!result.ok) throw new Error(result.error.message);
			return result.value;
		}
		/**
		* Register the file-tree column and the preview column once ui-layout declares
		* their slots.
		* @param ctx - client root context.
		*/
		function apply$1(ctx) {
			ctx.effect(() => ctx.locale.register(NS, {
				zh,
				en
			}), "workspace-files: dictionaries");
			const connection = ctx.get("connection");
			const viewStore = createWorkspaceFilesViewStore();
			const listWorkspaceFiles = async (path, signal) => await callWorkspaceFiles(connection, "tree", { path }, signal);
			const readWorkspaceFile = async (path, relativePath, signal) => await callWorkspaceFiles(connection, "read", {
				path,
				relativePath
			}, signal);
			const workspaceFileDiff = async (path, relativePath, signal) => await callWorkspaceFiles(connection, "diff", {
				path,
				relativePath
			}, signal);
			ctx.slots.inject("workspace.files", () => ctx.slots.register({
				name: "workspace.files",
				store: viewStore,
				locale: NS,
				inject: (actions) => ({
					listWorkspaceFiles,
					openFiles: () => {
						actions.setActiveView("files");
						ctx.layout.openFiles();
					},
					openSourceControl: () => {
						actions.setActiveView("source-control");
						ctx.layout.openFiles();
					},
					sourceControl: {
						status: async (path, signal) => await callScm(connection, "status", { path }, signal),
						stage: async (path, files, signal) => await callScm(connection, "stage", {
							path,
							files
						}, signal),
						unstage: async (path, files, signal) => await callScm(connection, "unstage", {
							path,
							files
						}, signal),
						stageAll: async (path, signal) => await callScm(connection, "stageAll", { path }, signal),
						unstageAll: async (path, signal) => await callScm(connection, "unstageAll", { path }, signal),
						commit: async (path, message, signal) => await callScm(connection, "commit", {
							path,
							message
						}, signal)
					},
					closePanel: () => {
						actions.clear();
						ctx.layout.closeFilePreview();
						ctx.layout.closeFiles();
					},
					openPreview: () => {
						ctx.layout.openFilePreview();
					},
					closePreview: () => {
						actions.clear();
						ctx.layout.closeFilePreview();
					}
				})
			}, WorkspaceFilePanel));
			ctx.slots.inject("workspace.files.preview", () => ctx.slots.register({
				name: "workspace.files.preview",
				store: viewStore,
				locale: NS,
				inject: (actions) => ({
					readWorkspaceFile,
					workspaceFileDiff,
					closePreview: () => {
						actions.clear();
						ctx.layout.closeFilePreview();
					}
				})
			}, WorkspaceFilePreview));
		}
		//#endregion
		//#region src/client/index.ts
		/**
		* Services required before the combined plugin can mount. `layout` is
		* intentionally absent: this plugin provides ctx.layout itself, and waiting
		* for its own service would deadlock the fiber.
		*/
		const inject = [.../* @__PURE__ */ new Set([...inject$2, ...inject$1.filter((service) => service !== "layout")])];
		/**
		* Run the layout half first (its ctx.effect bodies execute immediately), then
		* the files half. The files half's `slots.inject()` call therefore observes
		* the already-declared workspace.files / workspace.files.preview slots.
		* @param ctx - client root context.
		*/
		function apply(ctx) {
			apply$2(ctx);
			apply$1(ctx);
		}
		//#endregion
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map