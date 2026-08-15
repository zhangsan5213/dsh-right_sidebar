import type { Context } from '@deepseek-ai/cordis';
/** Stable Cordis plugin name. */
export declare const name = "workspace-files";
/** The Connection host half owns the route and transport bridge. */
export declare const inject: string[];
/**
 * Mount the host half. The channel uses the `loopback` authority: reading
 * workspace files and Git metadata stays on the local machine, matching the
 * existing privileged `/api` methods.
 * @param ctx - plugin context carrying the Connection host service.
 */
export declare function apply(ctx: Context): void;
//# sourceMappingURL=index.d.ts.map