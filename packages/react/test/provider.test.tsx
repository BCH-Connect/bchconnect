// @vitest-environment happy-dom
import { render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BchConnectProvider } from "../src/index.js";
import { createDemoClient } from "./fixtures/client.js";

describe("BchConnectProvider", () => {
	it("should render its children", () => {
		const { client } = createDemoClient();

		render(
			<BchConnectProvider client={client}>
				<p>child</p>
			</BchConnectProvider>,
		);

		expect(screen.getByText("child")).toBeDefined();
	});

	it("should initialise the client on mount", async () => {
		const { client } = createDemoClient();

		render(<BchConnectProvider client={client}>{null}</BchConnectProvider>);

		await waitFor(() => expect(client.status).toBe("ready"));
	});

	it("should not initialise the client while rendering on the server", () => {
		const { client, connector } = createDemoClient();

		const html = renderToString(
			<BchConnectProvider client={client}>
				<p>child</p>
			</BchConnectProvider>,
		);

		expect(html).toBe("<p>child</p>");
		expect(client.status).toBe("idle");
		expect(connector.log).toEqual([]);
	});

	it("should initialise a client that replaces the first one", async () => {
		const first = createDemoClient();
		const second = createDemoClient();
		const { rerender } = render(
			<BchConnectProvider client={first.client}>{null}</BchConnectProvider>,
		);
		await waitFor(() => expect(first.client.status).toBe("ready"));

		rerender(
			<BchConnectProvider client={second.client}>{null}</BchConnectProvider>,
		);

		await waitFor(() => expect(second.client.status).toBe("ready"));
	});

	it("should leave the client usable when effects run twice", async () => {
		const { client, connector } = createDemoClient();

		render(
			<StrictMode>
				<BchConnectProvider client={client}>{null}</BchConnectProvider>
			</StrictMode>,
		);

		await waitFor(() => expect(client.status).toBe("ready"));
		expect(connector.log.filter(({ kind }) => kind === "setup")).toHaveLength(
			1,
		);
	});

	it("should not dispose the client on unmount", async () => {
		const { client } = createDemoClient();
		const { unmount } = render(
			<BchConnectProvider client={client}>{null}</BchConnectProvider>,
		);
		await waitFor(() => expect(client.status).toBe("ready"));

		unmount();

		expect(client.status).toBe("ready");
	});

	it("should leave a disposed client alone", async () => {
		const { client } = createDemoClient();
		await client.dispose();
		const rejections: unknown[] = [];
		const onRejection = (reason: unknown) => rejections.push(reason);
		process.on("unhandledRejection", onRejection);

		try {
			render(<BchConnectProvider client={client}>{null}</BchConnectProvider>);
			await new Promise((resolve) => setTimeout(resolve, 0));
		} finally {
			process.off("unhandledRejection", onRejection);
		}

		expect(rejections).toEqual([]);
		expect(client.status).toBe("disposed");
	});
});
