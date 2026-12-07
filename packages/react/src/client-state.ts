import type { ClientState } from "@bchconnect/core";
import { useSyncExternalStore } from "react";
import { useClientContext } from "./context.js";

/**
 * Subscribes the calling component to the client's store and returns the part
 * of its state that `select` picks.
 *
 * `select` must return the same reference for the same state: React compares
 * results by identity and re-renders, or loops, on a fresh object.
 *
 * @example
 * ```ts
 * const status = useClientState((state) => state.status);
 * ```
 *
 * @internal
 */
export function useClientState<T>(select: (state: ClientState) => T): T {
	const { client, initialState } = useClientContext();

	return useSyncExternalStore(
		client.store.subscribe,
		() => select(client.store.getState()),
		// Hydration must render what the server did, even after `init()` has moved the client on.
		() => select(initialState),
	);
}
