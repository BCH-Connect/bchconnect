import type { ClientSnapshot } from "@bchconnect/core";
import { BchConnectProvider } from "@bchconnect/react";
import { type ReactNode, useState } from "react";
import { createBchConnectClient } from "./client";

interface BchConnectProps {
	/** What `readInitialState()` read from the cookie on the server. */
	initialState: ClientSnapshot | null;
	children: ReactNode;
}

/**
 * Gives the components below it a client seeded with the server's state.
 *
 * `useState` creates the client once per mount and keeps it across renders.
 */
export function BchConnect({ initialState, children }: BchConnectProps) {
	const [client] = useState(() =>
		createBchConnectClient({ initialState: initialState ?? undefined }),
	);

	return <BchConnectProvider client={client}>{children}</BchConnectProvider>;
}
