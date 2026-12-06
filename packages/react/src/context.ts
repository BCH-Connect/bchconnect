import { type ClientLifecycle, ConfigError } from "@bchconnect/core";
import { type Context, createContext, useContext } from "react";

/**
 * Carries the client from {@link BchConnectProvider} to the hooks.
 *
 * @internal
 */
export const ClientContext: Context<ClientLifecycle | null> =
	createContext<ClientLifecycle | null>(null);

/**
 * Returns the client of the nearest {@link BchConnectProvider}.
 *
 * @throws ConfigError when no provider is above the calling component.
 *
 * @example
 * ```ts
 * const { store } = useClientContext();
 * ```
 *
 * @internal
 */
export function useClientContext(): ClientLifecycle {
	const client = useContext(ClientContext);
	if (client === null) {
		throw new ConfigError("No BchConnectProvider found above this component");
	}

	return client;
}
