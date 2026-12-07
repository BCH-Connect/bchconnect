import {
	type ClientLifecycle,
	type ClientSnapshot,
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
} from "@bchconnect/test-utils";
import type { ReactElement, ReactNode } from "react";
import { BchConnectProvider } from "../../src/index.js";

export function createDemoClient(initialState?: ClientSnapshot) {
	const connector = createFakeConnector<DemoProtocol>({
		protocol: "demo",
		session: demoSession({ id: "s1" }),
		// biome-ignore lint/style/useNamingConvention: the protocol's method name.
		methods: { sign_message: "hang" },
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
