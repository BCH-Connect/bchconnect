import type { ClientLifecycle } from "@bchconnect/core";
import { type ReactElement, type ReactNode, useEffect, useMemo } from "react";
import { ClientContext } from "./context.js";

/**
 * Props of {@link BchConnectProvider}.
 *
 * @beta
 */
export interface BchConnectProviderProps {
	/** The client the hooks below read. Create it once and keep it for the app's lifetime. */
	client: ClientLifecycle;
	/** The part of the app that uses the hooks. */
	children?: ReactNode;
}

/**
 * Makes a client available to the hooks below it and starts it.
 *
 * Calls `client.init()` once mounted, so persisted sessions are restored
 * after hydration, and hydrates the hooks below with the state the server
 * rendered. It never disposes the client: the code that created it owns it.
 * A client that is already disposed is left as it is.
 *
 * @example
 * ```tsx
 * const client = createClient({
 * 	connectors: [walletConnect({ projectId })],
 * 	network: "mainnet",
 * 	appMetadata: { name: "My dapp", url: "https://example.com" },
 * });
 *
 * function App() {
 * 	return (
 * 		<BchConnectProvider client={client}>
 * 			<ConnectButton />
 * 		</BchConnectProvider>
 * 	);
 * }
 * ```
 *
 * @beta
 */
export function BchConnectProvider({
	client,
	children,
}: BchConnectProviderProps): ReactElement {
	// Read while rendering, so before the effect below can start the client.
	const value = useMemo(
		() => ({ client, initialState: client.store.getState() }),
		[client],
	);

	useEffect(() => {
		// `init()` rejects for a disposed client, and nothing here could catch it.
		if (client.status === "disposed") return;
		void client.init();
	}, [client]);

	return (
		<ClientContext.Provider value={value}>{children}</ClientContext.Provider>
	);
}
