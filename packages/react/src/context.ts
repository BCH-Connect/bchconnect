import {
	type ClientLifecycle,
	type ClientState,
	ConfigError,
} from "@bchconnect/core";
import { type Context, createContext, useContext } from "react";

/**
 * What {@link BchConnectProvider} hands to the hooks.
 *
 * @internal
 */
export interface ClientContextValue {
	/** The client given to the provider. */
	client: ClientLifecycle;
	/**
	 * The client's state when the provider first rendered it, before `init()`
	 * could change it: what the server rendered, so what hydration must render.
	 */
	initialState: ClientState;
}

/**
 * Carries the client from {@link BchConnectProvider} to the hooks.
 *
 * @internal
 */
export const ClientContext: Context<ClientContextValue | null> =
	createContext<ClientContextValue | null>(null);

/**
 * Returns the client of the nearest {@link BchConnectProvider} and the state
 * it first rendered with.
 *
 * @throws ConfigError when no provider is above the calling component.
 *
 * @example
 * ```ts
 * const { client, initialState } = useClientContext();
 * ```
 *
 * @internal
 */
export function useClientContext(): ClientContextValue {
	const value = useContext(ClientContext);
	if (value === null) {
		throw new ConfigError("No BchConnectProvider found above this component");
	}

	return value;
}
