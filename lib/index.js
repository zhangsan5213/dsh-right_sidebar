import { execFile } from "node:child_process";
import { open, stat } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
//#region lib/types/contract.js
/**
* Shared wire contract between the host half (Git/filesystem RPC) and the
* browser half (tree + preview UI). This file is browser-safe and value-free,
* so both tsdown faces can inline it into their own bundles.
*/
/** Logical RPC channel the host half registers with `ctx.connection.rpc`. */
const WORKSPACE_FILES_CHANNEL = "/workspace-files";
/** Logical RPC channel hosting the read/write Git source-control verbs. */
const SCM_CHANNEL = "/scm";
/** Logical RPC channel hosting user-owned interactive terminals. */
const TERMINAL_CHANNEL = "/terminal";
//#endregion
//#region lib/types/index.js
/**
* Host half of the workspace-file explorer plugin. It adds NO method to the
* closed API gateway; instead it uses the Connection RPC registry
* (`ctx.connection.rpc.handle`) to mount a dedicated logical channel and lets
* the existing transport, body bridge, and trust fence own the HTTP layer.
*
* The browser half lives in `./client` and calls back through
* `ctx.connection.rpc.call('/workspace-files', ...)`.
*/
/** Stable Cordis plugin name. */
const name = "workspace-files";
/** The Connection host half owns the route and transport bridge. */
const inject = ["connection", "subprocess"];
/** Maximum files reported by one snapshot. */
const WORKSPACE_FILES_MAX = 4e3;
/** Maximum UTF-8 bytes decoded for one preview. */
const WORKSPACE_FILE_READ_MAX_BYTES = 524288;
/** Git child-process output cap. */
const GIT_OUTPUT_MAX_BYTES = 16777216;
/** Split one `-z` NUL-delimited Git output into its raw records. */
function splitZRecords(output) {
	return output.split("\0").filter((record) => record !== "");
}
/** Parse `git status --porcelain=v1 -z` records (rename source rides the following record). */
function parseStatusZ(output) {
	const records = output.split("\0");
	const entries = [];
	for (let i = 0; i < records.length;) {
		const header = records[i++] ?? "";
		if (header.length < 3) continue;
		const status = header.slice(0, 2);
		const path = header.slice(3);
		if (path === "") continue;
		let originalPath;
		if (status.includes("R") || status.includes("C")) {
			const source = records[i] ?? "";
			if (source !== "") {
				originalPath = source;
				i++;
			}
		}
		entries.push({
			path,
			status,
			...originalPath === void 0 ? {} : { originalPath }
		});
	}
	return entries;
}
/** Resolve a repository-relative path without allowing `..`/absolute escape. */
function workspaceFilePath(root, relativePath) {
	if (relativePath.includes("\0") || isAbsolute(relativePath)) throw new Error(`workspace file path must be repository-relative: ${relativePath}`);
	const rootResolved = resolve(root);
	const target = resolve(rootResolved, ...relativePath.split(/[\\/]+/).filter(Boolean));
	const fromRoot = relative(rootResolved, target);
	if (fromRoot === "" || fromRoot === ".." || fromRoot.startsWith(`..${sep}`) || isAbsolute(fromRoot)) throw new Error(`workspace file path escapes its root: ${relativePath}`);
	return target;
}
/** Run Git in one repository; stderr becomes the rejection message when it fails. */
function runGit(root, args, signal) {
	return new Promise((resolvePromise, reject) => {
		execFile("git", [
			"-C",
			root,
			...args
		], {
			encoding: "utf8",
			maxBuffer: GIT_OUTPUT_MAX_BYTES,
			windowsHide: true,
			signal
		}, (error, stdout, stderr) => {
			if (error !== null) {
				const message = typeof stderr === "string" && stderr.trim() !== "" ? stderr.trim() : error.message;
				reject(new Error(message));
				return;
			}
			resolvePromise(typeof stdout === "string" ? stdout : "");
		});
	});
}
/** Snapshot a workspace through Git: all non-ignored files plus porcelain statuses. */
async function readWorkspaceFileTree(root, signal) {
	const [statusOutput, filesOutput] = await Promise.all([runGit(root, [
		"status",
		"--porcelain=v1",
		"-z",
		"--untracked-files=all"
	], signal), runGit(root, [
		"ls-files",
		"--cached",
		"--others",
		"--exclude-standard",
		"-z"
	], signal)]);
	const byPath = /* @__PURE__ */ new Map();
	for (const entry of parseStatusZ(statusOutput)) byPath.set(entry.path, entry);
	for (const path of splitZRecords(filesOutput)) if (!byPath.has(path)) byPath.set(path, {
		path,
		status: null
	});
	const files = [...byPath.values()].sort((a, b) => {
		const aChanged = a.status === null ? 1 : 0;
		const bChanged = b.status === null ? 1 : 0;
		return aChanged !== bChanged ? aChanged - bChanged : a.path.localeCompare(b.path);
	});
	const truncated = files.length > WORKSPACE_FILES_MAX;
	return {
		root: resolve(root),
		files: truncated ? files.slice(0, WORKSPACE_FILES_MAX) : files,
		truncated
	};
}
/** Read a bounded UTF-8 preview, rejecting binary content with `binary: true`. */
async function readWorkspaceFileContent(absolutePath, relativePath) {
	const handle = await open(absolutePath, "r");
	try {
		const chunk = Buffer.alloc(524289);
		const { bytesRead } = await handle.read(chunk, 0, chunk.length, 0);
		const truncated = bytesRead > WORKSPACE_FILE_READ_MAX_BYTES;
		const decodedBytes = truncated ? WORKSPACE_FILE_READ_MAX_BYTES : bytesRead;
		const view = chunk.subarray(0, decodedBytes);
		const binary = view.subarray(0, Math.min(view.length, 8e3)).includes(0);
		return {
			path: relativePath,
			content: binary ? "" : view.toString("utf8"),
			truncated,
			binary
		};
	} finally {
		await handle.close();
	}
}
/** Whole-file addition diff for an untracked file. */
function untrackedFileDiff(relativePath, content) {
	const lines = content === "" ? [] : content.split("\n");
	const lineCount = content.endsWith("\n") ? Math.max(0, lines.length - 1) : lines.length;
	const body = lines.slice(0, Math.max(0, lineCount)).map((line) => `+${line}`).join("\n");
	return [
		`diff --git a/${relativePath} b/${relativePath}`,
		"new file mode 100644",
		"--- /dev/null",
		`+++ b/${relativePath}`,
		`@@ -0,0 +1,${lineCount} @@`,
		body
	].join("\n") + "\n";
}
/** Unified diff of one repository-relative file (tracked or untracked). */
async function readWorkspaceFileDiff(root, absolutePath, relativePath, signal) {
	const diff = await runGit(root, [
		"diff",
		"HEAD",
		"--no-ext-diff",
		"--unified=3",
		"--",
		relativePath
	], signal);
	if (diff !== "") return {
		path: relativePath,
		diff
	};
	if ((await runGit(root, [
		"status",
		"--porcelain=v1",
		"-z",
		"--untracked-files=all",
		"--",
		relativePath
	], signal)).startsWith("??")) {
		const content = await readWorkspaceFileContent(absolutePath, relativePath);
		if (content.binary) return {
			path: relativePath,
			diff: `Binary file ${relativePath} is untracked\n`
		};
		return {
			path: relativePath,
			diff: untrackedFileDiff(relativePath, content.content)
		};
	}
	return {
		path: relativePath,
		diff: ""
	};
}
/** Minimal structural validation for one RPC payload. */
function asPayload(payload) {
	if (payload === null || typeof payload !== "object" || Array.isArray(payload)) throw new Error("payload must be a JSON object");
	return payload;
}
function requireString(record, key) {
	const value = record[key];
	if (typeof value !== "string" || value.length === 0) throw new Error(`"${key}" must be a non-empty string`);
	return value;
}
function requireStringArray(record, key) {
	const value = record[key];
	if (!Array.isArray(value) || value.length === 0 || value.some((item) => typeof item !== "string" || item.length === 0)) throw new Error(`"${key}" must be a non-empty array of non-empty strings`);
	return value;
}
/** Dispatch one validated endpoint and fold every failure into the RPC error branch. */
async function dispatch(endpoint, payload, signal) {
	try {
		if (signal.aborted) return {
			ok: false,
			error: {
				code: "cancelled",
				message: "workspace file request was aborted",
				details: {}
			}
		};
		const body = asPayload(payload);
		const action = endpoint;
		if (action === "tree") return {
			ok: true,
			value: await readWorkspaceFileTree(requireString(body, "path"), signal)
		};
		if (action === "read" || action === "diff") {
			const path = requireString(body, "path");
			const relativePath = requireString(body, "relativePath");
			const absolutePath = workspaceFilePath(path, relativePath);
			return {
				ok: true,
				value: action === "read" ? await readWorkspaceFileContent(absolutePath, relativePath) : await readWorkspaceFileDiff(path, absolutePath, relativePath, signal)
			};
		}
		throw new Error(`unknown workspace-files endpoint ${JSON.stringify(action)}`);
	} catch (error) {
		if (signal.aborted) return {
			ok: false,
			error: {
				code: "cancelled",
				message: "workspace file request was aborted",
				details: {}
			}
		};
		return {
			ok: false,
			error: {
				code: "internal",
				message: error instanceof Error ? error.message : String(error),
				details: {}
			}
		};
	}
}
/** Maximum retained terminal output in UTF-16 code units (~512KB). */
const TERMINAL_BUFFER_MAX = 524288;
/** One terminal write payload cap, to keep a stray paste from dominating memory. */
const TERMINAL_WRITE_MAX = 65536;
/** User-owned PTY sessions served over the /terminal RPC channel. */
var TerminalManager = class {
	ctx;
	nextId = 0;
	sessions = /* @__PURE__ */ new Map();
	constructor(ctx) {
		this.ctx = ctx;
	}
	list() {
		return [...this.sessions.values()].map((record) => this.info(record));
	}
	async spawn(cwd, rows, cols) {
		const resolvedCwd = resolve(cwd);
		if (!(await stat(resolvedCwd)).isDirectory()) throw new Error(`terminal cwd is not a directory: ${cwd}`);
		const shell = process.platform === "win32" ? process.env.ComSpec ?? "cmd.exe" : process.env.SHELL ?? "/bin/bash";
		const handle = await this.ctx.subprocess.spawnTerminal({
			argv: [shell],
			cwd: resolvedCwd,
			env: {
				TERM: "xterm-256color",
				COLORTERM: "truecolor",
				PAGER: "cat",
				GIT_PAGER: "cat"
			},
			rows,
			cols,
			graceMs: 5e3
		});
		const id = `term-${++this.nextId}`;
		const record = {
			id,
			cwd: resolvedCwd,
			handle,
			buffer: "",
			baseOffset: 0,
			nextOffset: 0,
			exited: false
		};
		this.sessions.set(id, record);
		handle.output.on("data", (chunk) => {
			const text = typeof chunk === "string" ? chunk : chunk.toString("utf8");
			record.buffer += text;
			record.nextOffset += text.length;
			if (record.buffer.length > TERMINAL_BUFFER_MAX) {
				const drop = record.buffer.length - TERMINAL_BUFFER_MAX;
				record.buffer = record.buffer.slice(drop);
				record.baseOffset += drop;
			}
		});
		handle.done.then((outcome) => {
			record.exited = true;
			record.exitCode = outcome.exitCode;
		}, () => {
			record.exited = true;
			record.exitCode = null;
		});
		return this.info(record);
	}
	async read(id, offset) {
		const record = this.require(id);
		if (!Number.isFinite(offset) || offset < 0) throw new Error("terminal read offset must be a non-negative number");
		const truncated = offset < record.baseOffset;
		return {
			text: truncated ? record.buffer : record.buffer.slice(offset - record.baseOffset),
			nextOffset: record.baseOffset + record.buffer.length,
			baseOffset: record.baseOffset,
			truncated,
			exited: record.exited,
			...record.exitCode === void 0 ? {} : { exitCode: record.exitCode }
		};
	}
	async write(id, data) {
		const record = this.require(id);
		if (data.length > TERMINAL_WRITE_MAX) throw new Error(`terminal write exceeds ${TERMINAL_WRITE_MAX} characters`);
		await record.handle.write(data);
	}
	async signal(id, signal) {
		await this.require(id).handle.signalForeground(signal);
	}
	async close(id) {
		const record = this.sessions.get(id);
		if (record === void 0) return;
		this.sessions.delete(id);
		await record.handle.terminate();
	}
	async disposeAll() {
		await Promise.all([...this.sessions.keys()].map((id) => this.close(id)));
	}
	info(record) {
		return {
			id: record.id,
			cwd: record.cwd,
			pid: record.handle.pid,
			exited: record.exited
		};
	}
	require(id) {
		const record = this.sessions.get(id);
		if (record === void 0) throw new Error(`unknown terminal session: ${id}`);
		return record;
	}
};
function requireNumber(record, key, min, max) {
	const value = record[key];
	if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`"${key}" must be a finite number`);
	return Math.min(max, Math.max(min, Math.round(value)));
}
const TERMINAL_SIGNALS = /* @__PURE__ */ new Set([
	"SIGINT",
	"SIGTERM",
	"SIGKILL",
	"SIGTSTP",
	"SIGHUP"
]);
/** Dispatch one validated terminal endpoint. */
async function dispatchTerminal(terminals, endpoint, payload, signal) {
	try {
		if (signal.aborted) return {
			ok: false,
			error: {
				code: "cancelled",
				message: "terminal request was aborted",
				details: {}
			}
		};
		const body = asPayload(payload);
		const action = endpoint;
		if (action === "list") return {
			ok: true,
			value: terminals.list()
		};
		if (action === "spawn") {
			const cwd = requireString(body, "cwd");
			const rows = requireNumber(body, "rows", 5, 200);
			const cols = requireNumber(body, "cols", 20, 500);
			return {
				ok: true,
				value: await terminals.spawn(cwd, rows, cols)
			};
		}
		if (action === "read") {
			const id = requireString(body, "id");
			const offset = body.offset;
			if (typeof offset !== "number") throw new Error("\"offset\" must be a number");
			return {
				ok: true,
				value: await terminals.read(id, offset)
			};
		}
		if (action === "write") {
			const id = requireString(body, "id");
			const data = typeof body.data === "string" ? body.data : "";
			return {
				ok: true,
				value: await terminals.write(id, data)
			};
		}
		if (action === "signal") {
			const id = requireString(body, "id");
			const terminalSignal = body.signal;
			if (typeof terminalSignal !== "string" || !TERMINAL_SIGNALS.has(terminalSignal)) throw new Error("\"signal\" must be one of SIGINT, SIGTERM, SIGKILL, SIGTSTP, SIGHUP");
			return {
				ok: true,
				value: await terminals.signal(id, terminalSignal)
			};
		}
		if (action === "close") {
			const id = requireString(body, "id");
			return {
				ok: true,
				value: await terminals.close(id)
			};
		}
		throw new Error(`unknown terminal endpoint ${JSON.stringify(action)}`);
	} catch (error) {
		if (signal.aborted) return {
			ok: false,
			error: {
				code: "cancelled",
				message: "terminal request was aborted",
				details: {}
			}
		};
		return {
			ok: false,
			error: {
				code: "internal",
				message: error instanceof Error ? error.message : String(error),
				details: {}
			}
		};
	}
}
/** Validate one repository-relative path per file before a mutating Git command. */
function assertWorkspaceFiles(root, relativePaths) {
	for (const relativePath of relativePaths) workspaceFilePath(root, relativePath);
}
/** Stage exactly the requested repository-relative paths. */
async function stageFiles(root, relativePaths, signal) {
	assertWorkspaceFiles(root, relativePaths);
	await runGit(root, [
		"add",
		"--",
		...relativePaths
	], signal);
	return { summary: "" };
}
/** Mixed-reset exactly the requested repository-relative paths. */
async function unstageFiles(root, relativePaths, signal) {
	assertWorkspaceFiles(root, relativePaths);
	await runGit(root, [
		"reset",
		"--",
		...relativePaths
	], signal);
	return { summary: "" };
}
/** Commit the staged index with a bounded user-authored message. */
async function commitStaged(root, message, signal) {
	const trimmed = message.trim();
	if (trimmed.length === 0) throw new Error("commit message must not be empty");
	if (trimmed.length > 4096) throw new Error("commit message is too long (4096 bytes max)");
	return { summary: (await runGit(root, [
		"commit",
		"-m",
		trimmed
	], signal)).trim() };
}
/** Dispatch one validated source-control endpoint. */
async function dispatchScm(endpoint, payload, signal) {
	try {
		if (signal.aborted) return {
			ok: false,
			error: {
				code: "cancelled",
				message: "source control request was aborted",
				details: {}
			}
		};
		const body = asPayload(payload);
		const action = endpoint;
		if (action === "status") return {
			ok: true,
			value: await readWorkspaceFileTree(requireString(body, "path"), signal)
		};
		if (action === "stage" || action === "unstage") {
			const path = requireString(body, "path");
			const files = requireStringArray(body, "files");
			return {
				ok: true,
				value: action === "stage" ? await stageFiles(path, files, signal) : await unstageFiles(path, files, signal)
			};
		}
		if (action === "stageAll" || action === "unstageAll") {
			const path = requireString(body, "path");
			return {
				ok: true,
				value: action === "stageAll" ? await runGit(path, ["add", "--all"], signal).then((summary) => ({ summary: summary.trim() })) : await runGit(path, ["reset"], signal).then((summary) => ({ summary: summary.trim() }))
			};
		}
		if (action === "commit") return {
			ok: true,
			value: await commitStaged(requireString(body, "path"), requireString(body, "message"), signal)
		};
		throw new Error(`unknown source-control endpoint ${JSON.stringify(action)}`);
	} catch (error) {
		if (signal.aborted) return {
			ok: false,
			error: {
				code: "cancelled",
				message: "source control request was aborted",
				details: {}
			}
		};
		return {
			ok: false,
			error: {
				code: "internal",
				message: error instanceof Error ? error.message : String(error),
				details: {}
			}
		};
	}
}
/**
* Mount the host half. Both channels use the `loopback` authority: reading
* workspace files and Git metadata stays on the local machine, matching the
* existing privileged `/api` methods. Source-control mutations remain
* loopback-only for the same reason.
* @param ctx - plugin context carrying the Connection host service.
*/
function apply(ctx) {
	const terminals = new TerminalManager(ctx);
	const filesHandler = (endpoint, payload, signal) => dispatch(endpoint, payload, signal);
	const scmHandler = (endpoint, payload, signal) => dispatchScm(endpoint, payload, signal);
	const terminalHandler = (endpoint, payload, signal) => dispatchTerminal(terminals, endpoint, payload, signal);
	ctx.effect(() => {
		const removeFiles = ctx.connection.rpc.handle(WORKSPACE_FILES_CHANNEL, filesHandler, { authority: "loopback" });
		const removeScm = ctx.connection.rpc.handle(SCM_CHANNEL, scmHandler, { authority: "loopback" });
		const removeTerminal = ctx.connection.rpc.handle(TERMINAL_CHANNEL, terminalHandler, { authority: "loopback" });
		return () => {
			removeFiles();
			removeScm();
			removeTerminal();
			terminals.disposeAll();
		};
	}, "workspace-files: RPC channels");
}
//#endregion
export { apply, inject, name };
