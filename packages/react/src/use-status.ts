import type { ClientStatus } from "@bchconnect/core";
import { useClientState } from "./client-state.js";

/**
 * Returns the client's lifecycle status and re-renders when it changes.
 *
 * @example
 * ```tsx
 * function ConnectButton() {
 * 	const status = useStatus();
 *
 * 	return <button disabled={status !== "ready"}>Connect wallet</button>;
 * }
 * ```
 *
 * @beta
 */
export function useStatus(): ClientStatus {
	return useClientState((state) => state.status);
}
