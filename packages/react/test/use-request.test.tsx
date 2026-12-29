// @vitest-environment happy-dom
import { isBchConnectError, type RegisteredSession } from "@bchconnect/core";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useConnect, useRequest } from "../src/index.js";
import {
	createDemoClient,
	type DemoClientOptions,
	withProvider,
} from "./fixtures/client.js";

const addresses = { addresses: ["bchtest:qq-demo"] };

/** Renders `useRequest`, once the demo wallet is connected. */
async function renderConnected(methods?: DemoClientOptions["methods"]) {
	const demo = createDemoClient(methods && { methods });
	const rendered = renderHook(() => useRequest(), {
		wrapper: withProvider(demo.client),
	});
	const session: RegisteredSession = await act(() =>
		demo.client.connect("demo"),
	);

	return { ...demo, ...rendered, session };
}

describe("useRequest", () => {
	it("should resolve with the wallet's result", async () => {
		const { result, session } = await renderConnected({
			// biome-ignore lint/style/useNamingConvention: the protocol's method name.
			get_addresses: async () => addresses,
		});

		const reply = await act(() =>
			result.current.request(session, "get_addresses", undefined),
		);

		expect(reply).toEqual(addresses);
		expect(result.current.pending).toBe(false);
		expect(result.current.error).toBeNull();
	});

	it("should report the request as pending while the wallet answers", async () => {
		const { result, session } = await renderConnected();

		act(() => {
			void result.current.request(session, "sign_message", {
				message: "Hello",
			});
		});

		expect(result.current.pending).toBe(true);
	});

	it("should resolve null and keep the error when the wallet declines", async () => {
		const { result, session } = await renderConnected({
			// biome-ignore lint/style/useNamingConvention: the protocol's method name.
			get_addresses: "reject",
		});

		const reply = await act(() =>
			result.current.request(session, "get_addresses", undefined),
		);

		expect(reply).toBeNull();
		expect(isBchConnectError(result.current.error, "REJECTED")).toBe(true);
	});

	it("should ignore a second call while one is pending", async () => {
		const { result, session, connector } = await renderConnected();
		act(() => {
			void result.current.request(session, "sign_message", {
				message: "Hello",
			});
		});

		const second = await act(() =>
			result.current.request(session, "get_addresses", undefined),
		);

		expect(second).toBeNull();
		expect(result.current.pending).toBe(true);
		expect(connector.calls).toHaveLength(1);
	});

	it("should end the pending request on abort without reporting an error", async () => {
		const { result, session, connector } = await renderConnected();
		let signing = Promise.resolve<unknown>(undefined);
		await act(async () => {
			signing = result.current.request(session, "sign_message", {
				message: "Hello",
			});
		});
		const signal = connector.pending[0]?.signal;
		expect(signal?.aborted).toBe(false);

		act(() => result.current.abort());

		expect(await act(() => signing)).toBeNull();
		expect(signal?.aborted).toBe(true);
		expect(result.current.pending).toBe(false);
		expect(result.current.error).toBeNull();
	});

	it("should keep a request running when the component unmounts", async () => {
		const { result, session, connector, unmount } = await renderConnected();
		await act(async () => {
			void result.current.request(session, "sign_message", {
				message: "Hello",
			});
		});

		unmount();

		expect(connector.pending[0]?.signal?.aborted).toBe(false);
	});

	it("should pass the options on to the client", async () => {
		const { result, session } = await renderConnected();

		await act(() =>
			result.current.request(
				session,
				"sign_message",
				{ message: "Hello" },
				{ timeoutMs: 1 },
			),
		);

		expect(isBchConnectError(result.current.error, "TIMEOUT")).toBe(true);
	});

	it("should send a request over a session the same handler just connected", async () => {
		const { client } = createDemoClient({
			// biome-ignore lint/style/useNamingConvention: the protocol's method name.
			methods: { get_addresses: async () => addresses },
		});
		const { result } = renderHook(
			() => ({ ...useConnect(), request: useRequest().request }),
			{ wrapper: withProvider(client) },
		);
		const { connect, request } = result.current;

		const reply = await act(async () => {
			const session = (await connect("demo")) as RegisteredSession | null;
			return session && request(session, "get_addresses", undefined);
		});

		expect(reply).toEqual(addresses);
	});

	it("should keep the same request function when the session changes", async () => {
		const { result, connector, session, rerender } = await renderConnected();
		const { request } = result.current;

		act(() =>
			connector.emit("session:changed", {
				session: {
					...session,
					status: { ...session.status, transport: "reconnecting" },
				},
				previous: session,
			}),
		);
		rerender();

		expect(result.current.request).toBe(request);
	});

	it("should resolve null with a missing-session error once the session has ended", async () => {
		const { result, client, session } = await renderConnected();
		await act(() => client.disconnect());

		const reply = await act(() =>
			result.current.request(session, "get_addresses", undefined),
		);

		expect(reply).toBeNull();
		expect(isBchConnectError(result.current.error, "SESSION_MISSING")).toBe(
			true,
		);
	});
});
