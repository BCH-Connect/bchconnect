// @vitest-environment happy-dom
import type { RegisteredSession } from "@bchconnect/core";
import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { useCapability } from "../src/index.js";
import { createDemoClient, withProvider } from "./fixtures/client.js";

describe("useCapability", () => {
	it("should return null for a null session", () => {
		const { client } = createDemoClient();

		const { result } = renderHook(
			() => useCapability(null, "message-signing"),
			{ wrapper: withProvider(client) },
		);

		expect(result.current).toBeNull();
	});

	it("should return the client's interface for a capability the session has", async () => {
		const { client } = createDemoClient();
		await client.init();
		const session = await client.connect("demo");

		const { result } = renderHook(
			() => useCapability(session, "message-signing"),
			{ wrapper: withProvider(client) },
		);

		expect(result.current).not.toBeNull();
		expect(result.current).toBe(client.capability(session, "message-signing"));
	});

	it("should return null for a capability the session lacks", async () => {
		const { client } = createDemoClient();
		await client.init();
		const session = await client.connect("demo");

		const { result } = renderHook(
			() => useCapability(session, "libauth-signing"),
			{ wrapper: withProvider(client) },
		);

		expect(result.current).toBeNull();
	});

	it("should return the interface once the given session is connected", async () => {
		const { client } = createDemoClient();
		const initialProps: { session: RegisteredSession | null } = {
			session: null,
		};
		const { result, rerender } = renderHook(
			({ session }) => useCapability(session, "message-signing"),
			{ wrapper: withProvider(client), initialProps },
		);

		const session = await act(() => client.connect("demo"));
		rerender({ session });

		expect(result.current).toBe(client.capability(session, "message-signing"));
	});

	it("should return null once the session disconnects", async () => {
		const { client } = createDemoClient();
		await client.init();
		const session = await client.connect("demo");
		const { result } = renderHook(
			() => useCapability(session, "message-signing"),
			{ wrapper: withProvider(client) },
		);

		await act(() => client.disconnect(session));

		expect(result.current).toBeNull();
	});

	it("should return null once the client is disposed", async () => {
		const { client } = createDemoClient();
		await client.init();
		const session = await client.connect("demo");
		const { result } = renderHook(
			() => useCapability(session, "message-signing"),
			{ wrapper: withProvider(client) },
		);

		await act(() => client.dispose());

		expect(result.current).toBeNull();
	});

	it("should return the interface while rendering on the server", async () => {
		const { client } = createDemoClient();
		await client.init();
		const session = await client.connect("demo");
		const Wrapper = withProvider(client);
		function Signing() {
			const signing = useCapability(session, "message-signing");
			return <p>{signing === null ? "none" : "message-signing"}</p>;
		}

		const html = renderToString(
			<Wrapper>
				<Signing />
			</Wrapper>,
		);

		expect(html).toBe("<p>message-signing</p>");
	});
});
