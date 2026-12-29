// @vitest-environment happy-dom
import { act, type FunctionComponent, lazy, Suspense } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
	BchConnectProvider,
	useCapability,
	useSession,
	useSessions,
	useStatus,
} from "../src/index.js";
import { createDemoClient } from "./fixtures/client.js";

function Status() {
	return <p>{useStatus()}</p>;
}

function CurrentSession() {
	return <p>{useSession()?.id ?? "none"}</p>;
}

function SessionCount() {
	return <p>{useSessions().length}</p>;
}

function Signing() {
	const signing = useCapability(useSession(), "message-signing");
	return <p>{signing === null ? "none" : "message-signing"}</p>;
}

describe("hydration", () => {
	it.each([
		{ hook: "useStatus", component: Status, server: "idle", live: "ready" },
		{
			hook: "useSession",
			component: CurrentSession,
			server: "none",
			live: "s1",
		},
		{ hook: "useSessions", component: SessionCount, server: "0", live: "1" },
		{
			hook: "useCapability",
			component: Signing,
			server: "none",
			live: "message-signing",
		},
	])(
		"should hydrate $hook with the server's state after the client has moved on",
		async ({
			component: Component,
			server,
			live,
		}: {
			component: FunctionComponent;
			server: string;
			live: string;
		}) => {
			const tree = (
				Child: FunctionComponent,
				client: ReturnType<typeof createDemoClient>["client"],
			) => (
				<BchConnectProvider client={client}>
					<Suspense fallback="loading">
						<Child />
					</Suspense>
				</BchConnectProvider>
			);
			const container = document.createElement("div");
			container.innerHTML = renderToString(
				tree(Component, createDemoClient().client),
			);
			expect(container.textContent).toBe(server);

			const { client } = createDemoClient();
			let resolveChunk = () => {};
			const chunk = new Promise<void>((resolve) => {
				resolveChunk = resolve;
			});
			// A component whose code arrives after the provider has hydrated and started the client.
			const LazyComponent = lazy(async () => {
				await chunk;
				return { default: Component };
			});
			const errors: unknown[] = [];
			await act(async () => {
				hydrateRoot(container, tree(LazyComponent, client), {
					onRecoverableError: (error) => errors.push(error),
				});
			});
			await act(async () => {
				await client.init();
				await client.connect("demo");
			});

			await act(async () => {
				resolveChunk();
				await chunk;
			});

			expect(errors).toEqual([]);
			expect(container.textContent).toBe(live);
		},
	);
});
