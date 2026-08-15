/**
 * Package-owned invariant companion for
 * `@zhangsan5213/dsh-right_sidebar`.
 * @module @zhangsan5213/dsh-right_sidebar/invariant
 */

/* jscpd:ignore-start */
import type { Context } from '@deepseek-ai/cordis'
import type { InvariantInstaller } from '@deepseek-ai/dsh-invariants'

const PACKAGE_NAME = '@zhangsan5213/dsh-right_sidebar'

/** Cordis companion plugin name. */
export const name = 'dsh-right-sidebar-invariant'
/** Service required before the companion can reserve package ownership. */
export const inject = ['invariants']

/**
 * No runtime invariant: the plugin owns one disposable RPC channel and one
 * shell.overlay registration; both lifecycle edges are covered by host/client
 * HMR conventions rather than a cross-plugin mutable relation.
 */
const install: InvariantInstaller = () => {}

/**
 * Register this package's invariant companion.
 * @param ctx - Cordis context carrying the invariant service.
 * @returns the installed registration's disposer after setup succeeds.
 */
export const apply = (ctx: Context): Promise<() => void> =>
  Promise.resolve(ctx.invariants.register(PACKAGE_NAME, install))
/* jscpd:ignore-end */
