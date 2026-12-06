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
});
