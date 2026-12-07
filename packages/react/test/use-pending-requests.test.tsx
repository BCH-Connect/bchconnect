// @vitest-environment happy-dom
import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { usePendingRequests } from "../src/index.js";
import { createDemoClient, withProvider } from "./fixtures/client.js";

describe("usePendingRequests", () => {
	it("should hold a request from dispatch until it settles", async () => {
		const { client, connector } = createDemoClient();
		const { result } = renderHook(() => usePendingRequests(), {
			wrapper: withProvider(client),
		});
		const session = await act(() => client.connect("demo"));
		expect(result.current.size).toBe(0);

		const signing = client.request(session, "sign_message", {
			message: "hello",
		});
		await waitFor(() => expect(result.current.size).toBe(1));
		expect([...result.current.values()]).toMatchObject([
			{ sessionId: "s1", method: "sign_message", userInteraction: true },
		]);

		await act(async () => {
			connector.pending[0]?.resolve({ signature: "signed" });
			await signing;
		});

		expect(result.current.size).toBe(0);
	});
});
