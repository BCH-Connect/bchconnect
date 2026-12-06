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
	const { store } = useClientContext();
	const getSelection = () => select(store.getState());

	// React throws while rendering on the server unless the third argument is given.
	return useSyncExternalStore(store.subscribe, getSelection, getSelection);
}
