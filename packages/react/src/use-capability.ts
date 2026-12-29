import type {
	CapabilityFor,
	CapabilityRegistry,
	ProtocolFor,
	RegisteredProtocol,
	RegisteredSession,
} from "@bchconnect/core";
import { useClientState } from "./client-state.js";
import { useClient } from "./use-client.js";

/**
 * Returns a session's interface for a capability, or `null` when the session
 * lacks it, and re-renders when the answer changes.
 *
 * Unlike `client.capability()` it never throws: it also returns `null` for a
 * `null` session, for a session that is no longer connected, and once the
 * client is disposed. The interface's own methods do reject, for example with
 * `REJECTED` when the user declines.
 *
 * The interface is replaced whenever its session changes, which includes the
 * connection to the wallet dropping and returning. An effect that should run
 * once per session depends on `session?.id` instead.
 *
 * @example
 * ```tsx
 * function SignButton() {
 * 	const session = useSession();
 * 	const signing = useCapability(session, "message-signing");
 *
 * 	if (signing === null) return null;
 *
 * 	const sign = async () => {
 * 		try {
 * 			await signing.signMessage({ message: "Hello" });
 * 		} catch (error) {
 * 			if (!isBchConnectError(error, "REJECTED")) throw error;
 * 		}
 * 	};
 * 	return <button onClick={sign}>Sign</button>;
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

	return useClientState((state) => {
		if (session === null) return null;
		// During hydration `state` is what the server rendered, not the client's live state.
		if (!state.sessions.has(session.id) || state.status === "disposed") {
			return null;
		}
		// `client.capability()` reads the live state, and throws for a session that is gone and for a disposed client.
		if (!client.sessions.has(session.id) || client.status === "disposed") {
			return null;
		}
		return client.capability(session, name);
	});
}
