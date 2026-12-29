import type {
	RegisteredProtocol,
	RegisteredSession,
	Session,
	SessionOf,
} from "@bchconnect/core";
import { useClientState } from "./client-state.js";

/**
 * Returns the current session, or `null` when no session is current, and
 * re-renders when it changes.
 *
 * With several sessions connected, ending the current one leaves none current
 * while the others stay connected: {@link useSessions} lists them all.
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
export function useSession<K extends RegisteredProtocol["id"]>(
	protocol: K,
): SessionOf<Extract<RegisteredProtocol, { id: K }>> | null;
export function useSession(
	protocol?: RegisteredProtocol["id"],
): RegisteredSession | null {
	// The same rules as `client.current` and `client.session()`, applied to the
	// state being rendered, which during hydration is not the client's live one.
	const session = useClientState(({ sessions, currentSessionId }) => {
		const current =
			(currentSessionId !== null && sessions.get(currentSessionId)) || null;
		if (protocol === undefined || current?.protocol === protocol) {
			return current;
		}

		// Insertion order is connection order, so the last match is the newest.
		let newest: Session | null = null;
		for (const candidate of sessions.values()) {
			if (candidate.protocol === protocol) newest = candidate;
		}
		return newest;
	});

	// The store holds sessions of any protocol; `Register` tells the dapp's code which ones they are.
	return session as RegisteredSession | null;
}
