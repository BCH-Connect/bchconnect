// @vitest-environment happy-dom
import { ConfigError } from "@bchconnect/core";
import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useClient } from "../src/index.js";
import { createDemoClient, withProvider } from "./fixtures/client.js";

describe("useClient", () => {
	it("should return the client given to the provider", () => {
		const { client } = createDemoClient();

		const { result } = renderHook(() => useClient(), {
			wrapper: withProvider(client),
		});

		expect(result.current).toBe(client);
	});

	it("should throw a config error outside a provider", () => {
		expect(() => renderHook(() => useClient())).toThrow(ConfigError);
	});
});
