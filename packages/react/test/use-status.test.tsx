// @vitest-environment happy-dom
import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useStatus } from "../src/index.js";
import { createDemoClient, withProvider } from "./fixtures/client.js";

describe("useStatus", () => {
	it("should follow the client's status", async () => {
		const { client } = createDemoClient();

		const { result } = renderHook(() => useStatus(), {
			wrapper: withProvider(client),
		});
		await waitFor(() => expect(result.current).toBe("ready"));
		await act(() => client.dispose());

		expect(result.current).toBe("disposed");
	});

	it("should not re-render when another part of the state changes", async () => {
		const { client } = createDemoClient();
		let renders = 0;
		const { result } = renderHook(
			() => {
				renders++;
				return useStatus();
			},
			{ wrapper: withProvider(client) },
		);
		await waitFor(() => expect(result.current).toBe("ready"));
		const rendersWhenReady = renders;

		await act(() => client.connect("demo"));

		expect(renders).toBe(rendersWhenReady);
	});
});
