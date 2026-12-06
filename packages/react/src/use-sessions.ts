import type { RegisteredSession } from "@bchconnect/core";
import { useMemo } from "react";
import { useClientState } from "./client-state.js";

/**
 * Returns every connected session, oldest first, and re-renders when one
 * connects, changes or disconnects.
 *
 * The array keeps its identity until the sessions change, so it is safe as an
 * effect or memo dependency.
 *
 * @example
 * ```tsx
 * function Wallets() {
 * 	const sessions = useSessions();
 *
 * 	return (
 * 		<ul>
 * 			{sessions.map((session) => (
 * 				<li key={session.id}>{session.wallet.name}</li>
 * 			))}
 * 		</ul>
 * 	);
 * }
 * ```
 *
 * @beta
 */
export function useSessions(): readonly RegisteredSession[] {
	const sessions = useClientState((state) => state.sessions);

	return useMemo(
		// The store holds sessions of any protocol; `Register` tells the dapp's code which ones they are.
		() => Array.from(sessions.values()) as RegisteredSession[],
		[sessions],
	);
}
