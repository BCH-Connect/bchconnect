import { walletConnect } from "@bchconnect/connector-walletconnect";
import {
	type ClientSnapshot,
	cookieStorage,
	createClient,
} from "@bchconnect/core";
import { bchconnectModal } from "@bchconnect/ui/modal";

export const walletConnectProjectId =
	process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? "";

interface CreateBchConnectClientOptions {
	/** The request's `Cookie` header, on the server. The browser reads `document.cookie` itself. */
	cookieHeader?: string | undefined;
	/** What the server rendered, so the browser hydrates the same page. */
	initialState?: ClientSnapshot | undefined;
}

/**
 * Creates the dapp's client.
 *
 * A server renders many visitors at once, so it needs a client per request,
 * and the browser needs its own. That is why this is a function instead of a
 * client created once at the top of the module.
 *
 * This file has no `"use client"`, because the server calls it too.
 */
export function createBchConnectClient({
	cookieHeader,
	initialState,
}: CreateBchConnectClientOptions = {}) {
	return createClient({
		connectors: [walletConnect({ projectId: walletConnectProjectId })],
		network: "mainnet",
		appMetadata: {
			name: "BCH Connect example",
			// Wallets show this address next to the name. Use your dapp's own.
			url: "http://localhost:3000",
		},
		ui: bchconnectModal(),
		// The client waits for `init()`, which the provider calls after
		// hydration, so the server and the browser render the same state.
		ssr: true,
		// The connected wallet is remembered in a cookie, which the server can
		// read, instead of in localStorage, which it cannot.
		storage: cookieStorage(cookieHeader),
		...(initialState && { initialState }),
	});
}

// Registers the client's type, so every hook knows the dapp's protocols.
declare module "@bchconnect/core" {
	interface Register {
		client: ReturnType<typeof createBchConnectClient>;
	}
}
