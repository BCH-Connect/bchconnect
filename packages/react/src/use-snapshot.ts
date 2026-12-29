import type { ClientSnapshot } from "@bchconnect/core";
import { useClientState } from "./client-state.js";

/**
 * Returns the server-rendering snapshot the client was created with, until
 * the client has restored its sessions; `null` after that, and for a client
 * created without one.
 *
 * Use it to render the same connected state on the server and during
 * hydration, before any session object exists.
 *
 * @example
 * ```tsx
 * function ConnectButton() {
 * 	const snapshot = useSnapshot();
 * 	const session = useSession();
 * 	const connected = session !== null || snapshot?.currentSessionId != null;
 *
 * 	return <button>{connected ? "Connected" : "Connect wallet"}</button>;
 * }
 * ```
 *
 * @beta
 */
export function useSnapshot(): ClientSnapshot | null {
	return useClientState((state) => state.snapshot);
}
