import { cookieToInitialState } from "@bchconnect/core";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { createBchConnectClient } from "./client";

/**
 * Reads the wallet the visitor connected last time from the request's
 * cookie. Runs on the server, before the page renders.
 *
 * Resolves `null` for a visitor with nothing to restore.
 */
export const readInitialState = createServerFn({ method: "GET" }).handler(
	() => {
		const cookieHeader = getRequestHeader("cookie");
		const client = createBchConnectClient({ cookieHeader });
		return cookieToInitialState(client, cookieHeader) ?? null;
	},
);
