// @vitest-environment happy-dom
import { demoSession } from "@bchconnect/test-utils";
import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { useSession } from "../src/index.js";
import { createDemoClient, withProvider } from "./fixtures/client.js";

function CurrentWallet() {
	return <p>{useSession()?.id}</p>;
}

function DemoWallet() {
	return <p>{useSession("demo") === null ? "none" : "demo"}</p>;
}

describe("useSession", () => {
	it("should return null while nothing is connected", () => {
		const { client } = createDemoClient();

		const { result } = renderHook(() => useSession(), {
			wrapper: withProvider(client),
		});

		expect(result.current).toBeNull();
	});

	it("should return the current session", async () => {
		const { client } = createDemoClient();
		const { result } = renderHook(() => useSession(), {
			wrapper: withProvider(client),
		});

		const session = await act(() => client.connect("demo"));

		expect(result.current).toBe(session);
	});

	it("should follow a change of the current session", async () => {
		const { client } = createDemoClient();
		const { result } = renderHook(() => useSession(), {
			wrapper: withProvider(client),
		});
		const first = await act(() => client.connect("demo"));
		await act(() => client.connect("demo-alt", { mode: "add" }));

		act(() => client.setCurrent(first));

		expect(result.current).toBe(first);
	});

	it("should return null once the current session disconnects", async () => {
		const { client } = createDemoClient();
		const { result } = renderHook(() => useSession(), {
			wrapper: withProvider(client),
		});
		const session = await act(() => client.connect("demo"));

		await act(() => client.disconnect(session));

		expect(result.current).toBeNull();
	});

	it("should return null once the protocol's session disconnects", async () => {
		const { client } = createDemoClient();
		const { result } = renderHook(() => useSession("demo"), {
			wrapper: withProvider(client),
		});
		const session = await act(() => client.connect("demo"));

		await act(() => client.disconnect(session));

		expect(result.current).toBeNull();
	});

	it("should return a protocol's session when another one is current", async () => {
		const { client } = createDemoClient();
		const { result } = renderHook(() => useSession("demo"), {
			wrapper: withProvider(client),
		});

		const demo = await act(() => client.connect("demo"));
		await act(() => client.connect("demo-alt", { mode: "add" }));

		expect(client.current?.protocol).toBe("demo-alt");
		expect(result.current).toBe(demo);
	});

	it("should return the current one of a protocol's sessions, else the newest", async () => {
		let count = 0;
		const { client } = createDemoClient({
			connect: async () => {
				count += 1;
				return demoSession({ id: `demo-${count}` });
			},
		});
		const { result } = renderHook(() => useSession("demo"), {
			wrapper: withProvider(client),
		});
		const oldest = await act(() => client.connect("demo"));
		const newest = await act(() => client.connect("demo", { mode: "add" }));

		act(() => client.setCurrent(oldest));
		expect(result.current).toBe(oldest);

		await act(() => client.connect("demo-alt", { mode: "add" }));
		expect(result.current).toBe(newest);
	});

	it("should return null for a protocol with no session", async () => {
		const { client } = createDemoClient();
		const { result } = renderHook(() => useSession("demo-alt"), {
			wrapper: withProvider(client),
		});

		await act(() => client.connect("demo"));

		expect(result.current).toBeNull();
	});

	it("should render the current session on the server", async () => {
		const { client } = createDemoClient();
		await client.init();
		await client.connect("demo");
		const Wrapper = withProvider(client);

		const html = renderToString(
			<Wrapper>
				<CurrentWallet />
				<DemoWallet />
			</Wrapper>,
		);

		expect(html).toBe("<p>s1</p><p>demo</p>");
	});
});
