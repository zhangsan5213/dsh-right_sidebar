//#region lib/types/invariant.js
/**
* Package-owned invariant companion for
* `@zhangsan5213/dsh-right_sidebar`.
* @module @zhangsan5213/dsh-right_sidebar/invariant
*/
const PACKAGE_NAME = "@zhangsan5213/dsh-right_sidebar";
/** Cordis companion plugin name. */
const name = "dsh-right-sidebar-invariant";
/** Service required before the companion can reserve package ownership. */
const inject = ["invariants"];
/**
* No runtime invariant: the plugin owns one disposable RPC channel and one
* shell.overlay registration; both lifecycle edges are covered by host/client
* HMR conventions rather than a cross-plugin mutable relation.
*/
const install = () => {};
/**
* Register this package's invariant companion.
* @param ctx - Cordis context carrying the invariant service.
* @returns the installed registration's disposer after setup succeeds.
*/
const apply = (ctx) => Promise.resolve(ctx.invariants.register(PACKAGE_NAME, install));
//#endregion
export { apply, inject, name };
