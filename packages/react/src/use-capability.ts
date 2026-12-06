import type {
	CapabilityFor,
	CapabilityRegistry,
	ProtocolFor,
	RegisteredProtocol,
	RegisteredSession,
} from "@bchconnect/core";
import { useSyncExternalStore } from "react";
import { useClient } from "./use-client.js";

/**
 * Returns a session's interface for a capability, or `null` when the session
 * lacks it, and re-renders when the answer changes.
 *
 * Unlike `client.capability()` it never throws: it also returns `null` for a
 * `null` session, for a session that is no longer connected, and once the
 * client is disposed.
 *
 * @example
 * ```tsx
 * function SignButton() {
 * 	const session = useSession();
 * 	const signing = useCapability(session, "message-signing");
 *
 * 	if (signing === null) return null;
 * 	return (
 * 		<button onClick={() => signing.signMessage({ message: "Hello" })}>
 * 			Sign
 * 		</button>
 * 	);
 * }
 * ```
 *
 * @beta
 */
export function useCapability<
	S extends RegisteredSession,
	N extends keyof CapabilityRegistry,
>(
	session: S | null,
	name: N,
): CapabilityFor<ProtocolFor<RegisteredProtocol, S>, N> | null {
	const client = useClient();
	const getCapability = () => {
		if (session === null) return null;
		// `client.capability()` throws for a session that is gone and for a disposed client.
		if (!client.sessions.has(session.id)) return null;
		if (client.status === "disposed") return null;
		return client.capability(session, name);
	};

	// React throws while rendering on the server unless the third argument is given.
	return useSyncExternalStore(
		client.store.subscribe,
		getCapability,
		getCapability,
	);
}
