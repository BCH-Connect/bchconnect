import type { ClientState } from "@bchconnect/core";
import { useClientState } from "./client-state.js";

/**
 * Returns the requests waiting on a wallet, keyed by request id, and
 * re-renders when one is dispatched or settles.
 *
 * @example
 * ```tsx
 * function WalletPrompt() {
 * 	const pending = usePendingRequests();
 * 	const waiting = [...pending.values()].some(
 * 		({ userInteraction }) => userInteraction,
 * 	);
 *
 * 	return waiting ? <p>Confirm in your wallet</p> : null;
 * }
 * ```
 *
 * @beta
 */
export function usePendingRequests(): ClientState["pendingRequests"] {
	return useClientState((state) => state.pendingRequests);
}
