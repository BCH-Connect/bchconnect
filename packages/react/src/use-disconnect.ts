import type { RegisteredSession } from "@bchconnect/core";
import { useCallback, useState } from "react";
import { providerEffect, toError } from "./abortable-call.js";
import { useClient } from "./use-client.js";

/**
 * What {@link useDisconnect} returns.
 *
 * @beta
 */
export interface UseDisconnectResult {
	/** Ends a session, the current one when omitted. Resolves once it has ended or failed. */
	disconnect(this: void, session?: RegisteredSession): Promise<void>;
	/** Whether any call is pending. */
	readonly pending: boolean;
	/** Why the most recent failed call failed; cleared when a call starts. */
	readonly error: Error | null;
}

/**
 * Disconnects wallets and tracks the calls for rendering.
 *
 * `disconnect()` never rejects. The session ends in the dapp even when the
 * wallet cannot be told: that failure is a `client:error` event, which
 * {@link useLifecycleEvent} listens to. `error` holds a call the client itself
 * refused, such as one made after it was disposed. Every call runs, also while
 * another is pending, so several sessions can be ended at once.
 *
 * @example
 * ```tsx
 * function DisconnectButton() {
 * 	const { disconnect, pending } = useDisconnect();
 *
 * 	return (
 * 		<button disabled={pending} onClick={() => disconnect()}>
 * 			Disconnect
 * 		</button>
 * 	);
 * }
 * ```
 *
 * @beta
 */
export function useDisconnect(): UseDisconnectResult {
	const client = useClient();
	const [running, setRunning] = useState(0);
	const [error, setError] = useState<Error | null>(null);

	const disconnect = useCallback(
		async (session?: RegisteredSession) => {
			setRunning((count) => count + 1);
			setError(null);
			try {
				await providerEffect();
				await client.disconnect(session);
			} catch (failure) {
				setError(toError(failure));
			} finally {
				setRunning((count) => count - 1);
			}
		},
		[client],
	);

	return { disconnect, pending: running > 0, error };
}
