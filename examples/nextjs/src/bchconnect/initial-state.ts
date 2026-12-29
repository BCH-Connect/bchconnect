import { cookieToInitialState } from "@bchconnect/core";
import { headers } from "next/headers";
import { createBchConnectClient } from "./client";

/**
 * Reads the wallet the visitor connected last time from the request's
 * cookie. Runs on the server, before the page renders.
 *
 * Resolves `undefined` for a visitor with nothing to restore.
 */
export async function readInitialState() {
	const cookieHeader = (await headers()).get("cookie") ?? undefined;
	const client = createBchConnectClient({ cookieHeader });
	return cookieToInitialState(client, cookieHeader);
}
