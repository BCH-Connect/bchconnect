// @vitest-environment happy-dom
import type { ClientSnapshot } from "@bchconnect/core";
import { demoSession } from "@bchconnect/test-utils";
import { renderHook, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BchConnectProvider, useSnapshot } from "../src/index.js";
import { createDemoClient, withProvider } from "./fixtures/client.js";

const snapshot: ClientSnapshot = {
	version: 1,
	currentSessionId: "s1",
	sessions: [
		{
			id: "s1",
			protocol: "demo",
			wallet: demoSession({ id: "s1" }).wallet,
			network: "chipnet",
		},
	],
};

function SnapshotSessions() {
	return (
		<p>
			{useSnapshot()
				?.sessions.map(({ id }) => id)
				.join()}
		</p>
	);
}

describe("useSnapshot", () => {
	it("should return the snapshot while rendering on the server", () => {
		const { client } = createDemoClient({ initialState: snapshot });

		const html = renderToString(
			<BchConnectProvider client={client}>
				<SnapshotSessions />
			</BchConnectProvider>,
		);

		expect(html).toBe("<p>s1</p>");
	});

	it("should return null once the client has restored its sessions", async () => {
		const { client } = createDemoClient({ initialState: snapshot });

		const { result } = renderHook(() => useSnapshot(), {
			wrapper: withProvider(client),
		});

		await waitFor(() => expect(client.status).toBe("ready"));
		expect(result.current).toBeNull();
	});

	it("should return null for a client created without a snapshot", () => {
		const { client } = createDemoClient();

		const { result } = renderHook(() => useSnapshot(), {
			wrapper: withProvider(client),
		});

		expect(result.current).toBeNull();
	});
});
