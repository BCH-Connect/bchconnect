import { type ClientLifecycle, createClient, memory } from "@bchconnect/core";
import {
	createFakeConnector,
	type DemoProtocol,
	demoSession,
} from "@bchconnect/test-utils";
import type { ReactElement, ReactNode } from "react";
import { BchConnectProvider } from "../../src/index.js";

export function createDemoClient() {
	const connector = createFakeConnector<DemoProtocol>({
		protocol: "demo",
		session: demoSession({ id: "s1" }),
	});
	const client = createClient({
		connectors: [connector],
		network: "chipnet",
		appMetadata: { name: "Test dapp", url: "https://example.com" },
		storage: memory(),
	});

	return { client, connector };
}

export function withProvider(
	client: ClientLifecycle,
): (props: { children: ReactNode }) => ReactElement {
	return ({ children }) => (
		<BchConnectProvider client={client}>{children}</BchConnectProvider>
	);
}
