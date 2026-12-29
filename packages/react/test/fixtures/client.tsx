import {
	type ClientLifecycle,
	type ClientSnapshot,
	type ConnectUi,
	createClient,
	memory,
} from "@bchconnect/core";
import {
	createFakeConnector,
	type DemoAltProtocol,
	type DemoProtocol,
	demoAltSession,
	demoCapabilities,
	demoMetadata,
	demoSession,
	type FakeConnectorScript,
} from "@bchconnect/test-utils";
import type { ReactElement, ReactNode } from "react";
import { BchConnectProvider } from "../../src/index.js";

export interface DemoClientOptions {
	initialState?: ClientSnapshot;
	ui?: ConnectUi;
	/** How the demo connector's `connect()` behaves, and the pairing it hands out. */
	connect?: FakeConnectorScript<DemoProtocol>["connect"];
	pairing?: FakeConnectorScript<DemoProtocol>["pairing"];
	/** The sessions the demo connector restores. */
	restore?: FakeConnectorScript<DemoProtocol>["restore"];
	/** The demo connector's methods. `sign_message` hangs by default. */
	methods?: FakeConnectorScript<DemoProtocol>["methods"];
}

export function createDemoClient({
	initialState,
	ui,
	connect,
	pairing,
	restore,
	// biome-ignore lint/style/useNamingConvention: the protocol's method name.
	methods = { sign_message: "hang" },
}: DemoClientOptions = {}) {
	const connector = createFakeConnector<DemoProtocol>({
		protocol: "demo",
		session: demoSession({ id: "s1" }),
		...(connect && { connect }),
		...(pairing && { pairing }),
		...(restore && { restore }),
		methods,
		metadata: demoMetadata,
		capabilities: ["message-signing"],
		interfaces: demoCapabilities,
	});
	const altConnector = createFakeConnector<DemoAltProtocol>({
		protocol: "demo-alt",
		session: demoAltSession({ id: "s2" }),
	});
	const client = createClient({
		connectors: [connector, altConnector],
		network: "chipnet",
		appMetadata: { name: "Test dapp", url: "https://example.com" },
		storage: memory(),
		...(initialState && { ssr: true, initialState }),
		...(ui && { ui }),
	});

	return { client, connector, altConnector };
}

export function withProvider(
	client: ClientLifecycle,
): (props: { children: ReactNode }) => ReactElement {
	return ({ children }) => (
		<BchConnectProvider client={client}>{children}</BchConnectProvider>
	);
}
