import { walletConnect } from "@bchconnect/connector-walletconnect";
import { createClient } from "@bchconnect/core";
import { bchconnectModal } from "@bchconnect/ui/modal";

export const walletConnectProjectId =
	import.meta.env.VITE_WALLETCONNECT_PROJECT_ID ?? "";

/**
 * The dapp's client. Nothing renders on a server, so one client, created once
 * when this module loads, serves the whole page. It remembers the connected
 * wallet in the browser's localStorage.
 */
export const client = createClient({
	connectors: [walletConnect({ projectId: walletConnectProjectId })],
	network: "mainnet",
	appMetadata: {
		name: "BCH Connect example",
		// Wallets show this address next to the name. Use your dapp's own.
		url: "http://localhost:5173",
	},
	ui: bchconnectModal(),
});

// Registers the client's type, so every hook knows the dapp's protocols.
declare module "@bchconnect/core" {
	interface Register {
		client: typeof client;
	}
}
