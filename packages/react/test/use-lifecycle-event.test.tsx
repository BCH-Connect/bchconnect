// @vitest-environment happy-dom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useLifecycleEvent } from "../src/index.js";
import { createDemoClient, withProvider } from "./fixtures/client.js";

describe("useLifecycleEvent", () => {
	it("should call the listener with the event's payload", async () => {
		const { client } = createDemoClient();
		const listener = vi.fn();
		renderHook(() => useLifecycleEvent("session:connected", listener), {
			wrapper: withProvider(client),
		});

		const session = await act(() => client.connect("demo"));

		expect(listener).toHaveBeenCalledExactlyOnceWith({ session });
	});

	it("should not call the listener for another event", async () => {
		const { client } = createDemoClient();
		const listener = vi.fn();
		renderHook(() => useLifecycleEvent("session:disconnected", listener), {
			wrapper: withProvider(client),
		});

		await act(() => client.connect("demo"));

		expect(listener).not.toHaveBeenCalled();
	});

	it("should call the latest listener without subscribing again", async () => {
		const { client } = createDemoClient();
		const on = vi.spyOn(client, "on");
		const first = vi.fn();
		const latest = vi.fn();
		const { rerender } = renderHook(
			({ listener }) => useLifecycleEvent("session:connected", listener),
			{ wrapper: withProvider(client), initialProps: { listener: first } },
		);

		rerender({ listener: latest });
		await act(() => client.connect("demo"));

		expect(first).not.toHaveBeenCalled();
		expect(latest).toHaveBeenCalledOnce();
		expect(on).toHaveBeenCalledOnce();
	});

	it("should follow a change of event", async () => {
		const { client } = createDemoClient();
		const listener = vi.fn();
		const initialProps: {
			event: "session:connected" | "session:disconnected";
		} = { event: "session:disconnected" };
		const { rerender } = renderHook(
			({ event }) => useLifecycleEvent(event, listener),
			{ wrapper: withProvider(client), initialProps },
		);

		rerender({ event: "session:connected" });
		const session = await act(() => client.connect("demo"));

		expect(listener).toHaveBeenCalledExactlyOnceWith({ session });
	});

	it("should stop listening on unmount", async () => {
		const { client } = createDemoClient();
		const listener = vi.fn();
		const { unmount } = renderHook(
			() => useLifecycleEvent("session:connected", listener),
			{ wrapper: withProvider(client) },
		);

		unmount();
		await client.connect("demo");

		expect(listener).not.toHaveBeenCalled();
	});

	it("should mount without listening when the client is disposed", async () => {
		const { client } = createDemoClient();
		await client.dispose();
		const listener = vi.fn();

		const { result } = renderHook(
			() => {
				useLifecycleEvent("session:connected", listener);
				return "mounted";
			},
			{ wrapper: withProvider(client) },
		);

		expect(result.current).toBe("mounted");
		expect(listener).not.toHaveBeenCalled();
	});
});
