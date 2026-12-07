// @vitest-environment happy-dom
import { isBchConnectError } from "@bchconnect/core";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useRequest, useSession } from "../src/index.js";
import {
	createDemoClient,
	type DemoClientOptions,
	withProvider,
} from "./fixtures/client.js";

const addresses = { addresses: ["bchtest:qq-demo"] };

/** Renders `useRequest` over the current session, once the demo wallet is connected. */
async function renderConnected(methods?: DemoClientOptions["methods"]) {
	const demo = createDemoClient(methods && { methods });
	const rendered = renderHook(() => useRequest(useSession()), {
		wrapper: withProvider(demo.client),
	});
	await act(() => demo.client.connect("demo"));

	return { ...demo, ...rendered };
}

describe("useRequest", () => {
	it("should resolve with the wallet's result", async () => {
		const { result } = await renderConnected({
			// biome-ignore lint/style/useNamingConvention: the protocol's method name.
			get_addresses: async () => addresses,
		});

		const reply = await act(() =>
			result.current.request("get_addresses", undefined),
		);

		expect(reply).toEqual(addresses);
		expect(result.current.pending).toBe(false);
		expect(result.current.error).toBeNull();
	});

	it("should report the request as pending while the wallet answers", async () => {
		const { result } = await renderConnected();

		act(() => {
			void result.current.request("sign_message", { message: "Hello" });
		});

		expect(result.current.pending).toBe(true);
	});

	it("should resolve null and keep the error when the wallet declines", async () => {
		// biome-ignore lint/style/useNamingConvention: the protocol's method name.
		const { result } = await renderConnected({ get_addresses: "reject" });

		const reply = await act(() =>
			result.current.request("get_addresses", undefined),
		);

		expect(reply).toBeNull();
		expect(isBchConnectError(result.current.error, "REJECTED")).toBe(true);
	});

	it("should ignore a second call while one is pending", async () => {
		const { result, connector } = await renderConnected();
		act(() => {
			void result.current.request("sign_message", { message: "Hello" });
		});

		const second = await act(() =>
			result.current.request("get_addresses", undefined),
		);

		expect(second).toBeNull();
		expect(result.current.pending).toBe(true);
		expect(connector.calls).toHaveLength(1);
	});

	it("should end the pending request on abort without reporting an error", async () => {
		const { result, connector } = await renderConnected();
		let signing = Promise.resolve<unknown>(undefined);
		act(() => {
			signing = result.current.request("sign_message", { message: "Hello" });
		});

		act(() => result.current.abort());

		expect(await act(() => signing)).toBeNull();
		expect(connector.pending).toHaveLength(0);
		expect(result.current.pending).toBe(false);
		expect(result.current.error).toBeNull();
	});

	it("should keep a request running when the component unmounts", async () => {
		const { result, connector, unmount } = await renderConnected();
		await act(async () => {
			void result.current.request("sign_message", { message: "Hello" });
		});

		unmount();

		expect(connector.pending[0]?.signal?.aborted).toBe(false);
	});

	it("should resolve null with a missing-session error without a session", async () => {
		const { client } = createDemoClient();
		const { result } = renderHook(() => useRequest(useSession()), {
			wrapper: withProvider(client),
		});

		const reply = await act(() =>
			result.current.request("get_addresses", undefined),
		);

		expect(reply).toBeNull();
		expect(isBchConnectError(result.current.error, "SESSION_MISSING")).toBe(
			true,
		);
	});
});
