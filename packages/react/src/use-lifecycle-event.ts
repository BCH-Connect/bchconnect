import type { LifecycleEvents, RegisteredProtocol } from "@bchconnect/core";
import { useEffect, useRef } from "react";
import { useClient } from "./use-client.js";

/**
 * Calls a listener each time the client emits a lifecycle event, for as long
 * as the component is mounted. With a disposed client it listens to nothing,
 * since that client emits nothing more.
 *
 * The listener may be a new function on every render: the latest one is
 * called, and the subscription is kept.
 *
 * @example
 * ```tsx
 * function DisconnectNotice() {
 * 	const [reason, setReason] = useState<string | null>(null);
 * 	useLifecycleEvent("session:disconnected", (event) => {
 * 		setReason(event.reason);
 * 	});
 *
 * 	return reason === null ? null : <p>Disconnected: {reason}</p>;
 * }
 * ```
 *
 * @beta
 */
export function useLifecycleEvent<
	E extends keyof LifecycleEvents<RegisteredProtocol>,
>(
	event: E,
	listener: (payload: LifecycleEvents<RegisteredProtocol>[E]) => void,
): void {
	const client = useClient();
	const latestListener = useRef(listener);

	// Declared before the subscription, so a new subscription already calls this render's listener.
	useEffect(() => {
		latestListener.current = listener;
	});

	useEffect(() => {
		// A disposed client emits nothing more, and its `on()` throws.
		if (client.status === "disposed") return;
		return client.on(event, (payload) => latestListener.current(payload));
	}, [client, event]);
}
