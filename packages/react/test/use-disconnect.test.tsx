// @vitest-environment happy-dom
import { isBchConnectError } from "@bchconnect/core";
import { demoSession } from "@bchconnect/test-utils";
import { act, renderHook } from "@testing-library/react";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";
import { useDisconnect } from "../src/index.js";
import { createDemoClient, withProvider } from "./fixtures/client.js";

describe("useDisconnect", () => {
	it("should disconnect the current session when given none", async () => {
		const { client } = createDemoClient();
		const { result } = renderHook(() => useDisconnect(), {
			wrapper: withProvider(client),
		});
		await act(() => client.connect("demo"));

		await act(() => result.current.disconnect());

		expect(client.sessions.size).toBe(0);
		expect(result.current.pending).toBe(false);
		expect(result.current.error).toBeNull();
	});

	it("should report the call as pending until it ends", async () => {
		const { client } = createDemoClient();
		const { result } = renderHook(() => useDisconnect(), {
			wrapper: withProvider(client),
		});
		await act(() => client.connect("demo"));
		let disconnecting = Promise.resolve();

		act(() => {
			disconnecting = result.current.disconnect();
		});
		expect(result.current.pending).toBe(true);

		await act(() => disconnecting);
		expect(result.current.pending).toBe(false);
	});

	it("should run every call, also while another is pending", async () => {
		const { client } = createDemoClient();
		const { result } = renderHook(() => useDisconnect(), {
			wrapper: withProvider(client),
		});
		const demo = await act(() => client.connect("demo"));
		const alt = await act(() => client.connect("demo-alt", { mode: "add" }));
		let release = () => {};
		const disconnectNow = client.disconnect.bind(client);
		vi.spyOn(client, "disconnect").mockImplementationOnce(
			(session) =>
				new Promise((resolve) => {
					release = () => resolve(disconnectNow(session));
				}),
		);
		let held = Promise.resolve();

		await act(async () => {
			held = result.current.disconnect(demo);
			await result.current.disconnect(alt);
		});

		expect(client.sessions.has(alt.id)).toBe(false);
		expect(result.current.pending).toBe(true);

		await act(async () => {
			release();
			await held;
		});
		expect(client.sessions.size).toBe(0);
		expect(result.current.pending).toBe(false);
	});

	it("should end the restored session from an effect on mount", async () => {
		const { client } = createDemoClient({
			restore: [demoSession({ id: "s1" })],
		});
		const { result } = renderHook(
			() => {
				const { disconnect, error } = useDisconnect();
				useEffect(() => void disconnect(), [disconnect]);
				return error;
			},
			{ wrapper: withProvider(client) },
		);

		await act(() => client.init());

		expect(result.current).toBeNull();
		expect(client.sessions.size).toBe(0);
	});

	it("should resolve and keep the error when the call fails", async () => {
		const { client } = createDemoClient();
		const { result } = renderHook(() => useDisconnect(), {
			wrapper: withProvider(client),
		});
		await act(() => client.connect("demo"));
		await act(() => client.dispose());

		await act(() => result.current.disconnect());

		expect(isBchConnectError(result.current.error, "CONFIG")).toBe(true);
		expect(result.current.pending).toBe(false);
	});

	it("should clear the previous error when a new call starts", async () => {
		const { client } = createDemoClient();
		const { result } = renderHook(() => useDisconnect(), {
			wrapper: withProvider(client),
		});
		await act(() => client.connect("demo"));
		vi.spyOn(client, "disconnect").mockRejectedValueOnce(
			new Error("The relay is unreachable"),
		);
		await act(() => result.current.disconnect());
		expect(result.current.error?.message).toBe("The relay is unreachable");
		let disconnecting = Promise.resolve();

		act(() => {
			disconnecting = result.current.disconnect();
		});
		expect(result.current.pending).toBe(true);
		expect(result.current.error).toBeNull();

		await act(() => disconnecting);
		expect(client.sessions.size).toBe(0);
	});
});
