// @vitest-environment happy-dom
import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useSessions } from "../src/index.js";
import { createDemoClient, withProvider } from "./fixtures/client.js";

describe("useSessions", () => {
	it("should list the sessions in connection order", async () => {
		const { client } = createDemoClient();
		const { result } = renderHook(() => useSessions(), {
			wrapper: withProvider(client),
		});
		expect(result.current).toEqual([]);

		await act(() => client.connect("demo"));
		await act(() => client.connect("demo-alt", { mode: "add" }));

		expect(result.current.map(({ id }) => id)).toEqual(["s1", "s2"]);
	});

	it("should keep the same array while the sessions are unchanged", async () => {
		const { client } = createDemoClient();
		const { result, rerender } = renderHook(() => useSessions(), {
			wrapper: withProvider(client),
		});
		const session = await act(() => client.connect("demo"));
		const sessions = result.current;

		act(() => {
			void client.request(session, "sign_message", { message: "hello" });
		});
		await waitFor(() =>
			expect(client.store.getState().pendingRequests.size).toBe(1),
		);

		rerender();

		expect(result.current).toBe(sessions);
	});

	it("should not re-render when another part of the state changes", async () => {
		const { client } = createDemoClient();
		let renders = 0;
		const { result } = renderHook(
			() => {
				renders++;
				return useSessions();
			},
			{ wrapper: withProvider(client) },
		);
		const session = await act(() => client.connect("demo"));
		const rendersWhenConnected = renders;

		act(() => {
			void client.request(session, "sign_message", { message: "hello" });
		});
		await waitFor(() =>
			expect(client.store.getState().pendingRequests.size).toBe(1),
		);

		expect(renders).toBe(rendersWhenConnected);
		expect(result.current).toHaveLength(1);
	});
});
