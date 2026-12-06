import type { RegisteredSession } from "@bchconnect/core";
import { useSyncExternalStore } from "react";
import { useClient } from "./use-client.js";

/**
 * Returns the current session, or `null` when none is connected, and
 * re-renders when it changes.
 *
 * @example
 * ```tsx
 * function Account() {
 * 	const session = useSession();
 *
 * 	if (session === null) return <p>Not connected</p>;
 * 	return <p>Connected to {session.wallet.name}</p>;
 * }
 * ```
 *
 * @beta
 */
export function useSession(): RegisteredSession | null;
/**
 * Returns a protocol's session, typed for that protocol, and re-renders when
 * it changes: the current session if it belongs to the protocol, else the
 * most recently connected one, else `null`.
 *
 * @example
 * ```tsx
 * function WalletConnectAccount() {
 * 	const session = useSession("bch-wc2");
 *
 * 	if (session === null) return null;
 * 	return <p>WalletConnect: {session.wallet.name}</p>;
 * }
 * ```
 *
 * @beta
 */
export function useSession<K extends RegisteredSession["protocol"]>(
	protocol: K,
): Extract<RegisteredSession, { protocol: K }> | null;
export function useSession(
	protocol?: RegisteredSession["protocol"],
): RegisteredSession | null {
	const client = useClient();
	const getSession = () =>
		protocol === undefined ? client.current : client.session(protocol);

	// React throws while rendering on the server unless the third argument is given.
	return useSyncExternalStore(client.store.subscribe, getSession, getSession);
}
