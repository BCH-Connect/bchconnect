"use client";

import type { ClientSnapshot } from "@bchconnect/core";
import { BchConnectProvider } from "@bchconnect/react";
import { type ReactNode, useState } from "react";
import { createBchConnectClient } from "./client";

interface BchConnectProps {
	/** What `readInitialState()` read from the cookie on the server. */
	initialState: ClientSnapshot | undefined;
	children: ReactNode;
}

/**
 * Gives the components below it a client seeded with the server's state.
 *
 * A Server Component cannot pass a client down, only plain data, so this
 * component creates it. `useState` keeps the same client across renders.
 */
export function BchConnect({ initialState, children }: BchConnectProps) {
	const [client] = useState(() => createBchConnectClient({ initialState }));

	return <BchConnectProvider client={client}>{children}</BchConnectProvider>;
}
