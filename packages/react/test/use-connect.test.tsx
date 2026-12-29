// @vitest-environment happy-dom
import { type ConnectUi, isBchConnectError } from "@bchconnect/core";
import { demoSession } from "@bchconnect/test-utils";
import { act, render, renderHook } from "@testing-library/react";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useConnect, useSession } from "../src/index.js";
import { createDemoClient, withProvider } from "./fixtures/client.js";

/** A connect the test finishes when it likes. */
function heldConnect() {
	let finish = () => {};
	const finished = new Promise<void>((resolve) => {
		finish = resolve;
	});
	const connect = async () => {
		await finished;
		return demoSession({ id: "s1" });
	};

	return { connect, finish };
}

const pairing = { kind: "uri", uri: "wc:demo" } as const;

describe("useConnect", () => {
	it("should resolve with the session and report the call as pending meanwhile", async () => {
		const held = heldConnect();
		const { client } = createDemoClient({ connect: held.connect });
		const { result } = renderHook(() => useConnect(), {
			wrapper: withProvider(client),
		});

		let connecting = Promise.resolve<unknown>(null);
		act(() => {
			connecting = result.current.connect("demo");
		});
		expect(result.current.pending).toBe(true);

		held.finish();
		const session = await act(() => connecting);

		expect(session).toBe(client.current);
		expect(result.current.pending).toBe(false);
		expect(result.current.error).toBeNull();
	});

	it("should resolve null and keep the error when the call fails", async () => {
		const { client } = createDemoClient({ connect: "reject" });
		const { result } = renderHook(() => useConnect(), {
			wrapper: withProvider(client),
		});

		const session = await act(() => result.current.connect("demo"));

		expect(session).toBeNull();
		expect(result.current.pending).toBe(false);
		expect(isBchConnectError(result.current.error, "REJECTED")).toBe(true);
	});

	it("should clear the previous error when a new call starts", async () => {
		const { client } = createDemoClient({ connect: "reject" });
		const { result } = renderHook(() => useConnect(), {
			wrapper: withProvider(client),
		});
		await act(() => result.current.connect("demo"));

		act(() => {
			void result.current.connect("demo-alt");
		});

		expect(result.current.pending).toBe(true);
		expect(result.current.error).toBeNull();
	});

	it("should ignore a second call while one is pending", async () => {
		const { client, connector } = createDemoClient({ connect: "hang" });
		const { result } = renderHook(() => useConnect(), {
			wrapper: withProvider(client),
		});
		act(() => {
			void result.current.connect("demo");
		});

		const second = await act(() => result.current.connect("demo-alt"));

		expect(second).toBeNull();
		expect(result.current.pending).toBe(true);
		expect(
			connector.log.filter((entry) => entry.kind === "connect"),
		).toHaveLength(1);
	});

	it("should end the pending call on abort without reporting an error", async () => {
		const { client } = createDemoClient({ connect: "hang" });
		const { result } = renderHook(() => useConnect(), {
			wrapper: withProvider(client),
		});
		let connecting = Promise.resolve<unknown>(undefined);
		act(() => {
			connecting = result.current.connect("demo");
		});

		act(() => result.current.abort());

		expect(await act(() => connecting)).toBeNull();
		expect(result.current.pending).toBe(false);
		expect(result.current.error).toBeNull();
	});

	it("should start a new call right after an abort", async () => {
		const { client } = createDemoClient({ connect: "hang" });
		const { result } = renderHook(() => useConnect(), {
			wrapper: withProvider(client),
		});
		act(() => {
			void result.current.connect("demo");
		});

		const session = await act(async () => {
			result.current.abort();
			return result.current.connect("demo-alt");
		});

		expect(session).toBe(client.session("demo-alt"));
		expect(result.current.error).toBeNull();
	});

	it("should retry the same protocol right after an abort", async () => {
		let attempts = 0;
		const { client } = createDemoClient({
			connect: ({ signal }) => {
				attempts += 1;
				if (attempts === 2) return Promise.resolve(demoSession({ id: "s1" }));
				return new Promise((_, reject) => {
					signal?.addEventListener("abort", () => reject(signal.reason));
				});
			},
		});
		const { result } = renderHook(() => useConnect(), {
			wrapper: withProvider(client),
		});
		await act(async () => {
			void result.current.connect("demo");
		});

		const session = await act(async () => {
			result.current.abort();
			return result.current.connect("demo");
		});

		expect(session).toBe(client.session("demo"));
		expect(result.current.error).toBeNull();
	});

	it("should keep the next call pending when the aborted one resolves with its session", async () => {
		let calls = 0;
		const { client } = createDemoClient({
			connect: () => {
				calls += 1;
				return calls === 1
					? Promise.resolve(demoSession({ id: "first" }))
					: new Promise(() => {});
			},
		});
		const { result } = renderHook(() => useConnect(), {
			wrapper: withProvider(client),
		});
		client.on("session:connected", () => {
			result.current.abort();
			void result.current.connect("demo");
		});

		const first = await act(() => result.current.connect("demo"));

		expect(first).toBe(client.current);
		expect(first).not.toBeNull();
		expect(calls).toBe(2);
		expect(result.current.pending).toBe(true);
	});

	it("should leave the call to the configured ui", async () => {
		const ui: ConnectUi = {
			connect: vi.fn((context) => context.connect("demo")),
		};
		const { client } = createDemoClient({ ui });
		const { result } = renderHook(() => useConnect(), {
			wrapper: withProvider(client),
		});

		const session = await act(() => result.current.connect());

		expect(ui.connect).toHaveBeenCalledOnce();
		expect(session).toBe(client.session("demo"));
	});

	it("should wrap a rejection that is not an error", async () => {
		const { client } = createDemoClient({
			ui: { connect: () => Promise.reject("closed") },
		});
		const { result } = renderHook(() => useConnect(), {
			wrapper: withProvider(client),
		});

		await act(() => result.current.connect());

		expect(result.current.error).toBeInstanceOf(Error);
		expect(result.current.error?.message).toBe("closed");
	});

	it("should pass the options on to the client", async () => {
		const { client } = createDemoClient();
		const { result } = renderHook(() => useConnect(), {
			wrapper: withProvider(client),
		});
		await act(() => result.current.connect("demo"));

		await act(() => result.current.connect("demo-alt", { mode: "add" }));

		expect(client.sessions.size).toBe(2);
	});

	it("should connect from an effect on mount", async () => {
		const { client } = createDemoClient();
		const { result } = renderHook(
			() => {
				const { connect, error } = useConnect();
				useEffect(() => void connect("demo"), [connect]);
				return error;
			},
			{ wrapper: withProvider(client) },
		);

		await vi.waitFor(() => expect(client.current).not.toBeNull());

		expect(result.current).toBeNull();
	});

	it("should keep the error a ui rejects with", async () => {
		const failure = new Error("The modal could not open");
		const { client } = createDemoClient({
			ui: { connect: () => Promise.reject(failure) },
		});
		const { result } = renderHook(() => useConnect(), {
			wrapper: withProvider(client),
		});

		await act(() => result.current.connect());

		expect(result.current.error).toBe(failure);
	});

	it("should keep a call running when the component unmounts", async () => {
		const held = heldConnect();
		const { client } = createDemoClient({ connect: held.connect });
		const { result, unmount } = renderHook(() => useConnect(), {
			wrapper: withProvider(client),
		});
		let connecting = Promise.resolve<unknown>(null);
		act(() => {
			connecting = result.current.connect("demo");
		});

		unmount();
		held.finish();

		expect(await connecting).not.toBeNull();
	});

	describe("with pairing", () => {
		it("should expose the pairing while the call is pending", async () => {
			const { client } = createDemoClient({ connect: "hang", pairing });
			const { result } = renderHook(() => useConnect({ pairing: true }), {
				wrapper: withProvider(client),
			});
			expect(result.current.pairing).toBeNull();

			await act(async () => {
				void result.current.connect("demo");
			});

			expect(result.current.pairing).toEqual(pairing);
		});

		it("should not show the previous call's pairing when a new call starts", async () => {
			const { client } = createDemoClient({ connect: "hang", pairing });
			const { result } = renderHook(() => useConnect({ pairing: true }), {
				wrapper: withProvider(client),
			});
			await act(async () => {
				void result.current.connect("demo");
			});

			act(() => {
				result.current.abort();
				void result.current.connect("demo");
			});

			expect(result.current.pending).toBe(true);
			expect(result.current.pairing).toBeNull();
		});

		it("should keep the running call's pairing when an aborted attempt pairs late", async () => {
			let attempts = 0;
			const { client } = createDemoClient({
				connect: ({ signal, onPairing }) => {
					attempts += 1;
					const own = { kind: "uri", uri: `wc:attempt-${attempts}` } as const;
					onPairing?.(own);
					return new Promise((_, reject) => {
						signal?.addEventListener("abort", () => {
							setTimeout(() => onPairing?.(own));
							reject(signal.reason);
						});
					});
				},
			});
			const { result } = renderHook(() => useConnect({ pairing: true }), {
				wrapper: withProvider(client),
			});
			await act(async () => {
				void result.current.connect("demo");
			});

			await act(async () => {
				result.current.abort();
				void result.current.connect("demo");
				await new Promise((resolve) => setTimeout(resolve));
			});

			expect(result.current.pairing).toEqual({
				kind: "uri",
				uri: "wc:attempt-2",
			});
		});

		it("should drop the pairing once the call ends", async () => {
			const { client } = createDemoClient({ pairing });
			const { result } = renderHook(() => useConnect({ pairing: true }), {
				wrapper: withProvider(client),
			});

			await act(() => result.current.connect("demo"));

			expect(result.current.pairing).toBeNull();
		});

		it("should render the pairing itself rather than open the ui", async () => {
			const ui: ConnectUi = { connect: vi.fn() };
			const { client } = createDemoClient({ ui, pairing });
			const { result } = renderHook(() => useConnect({ pairing: true }), {
				wrapper: withProvider(client),
			});

			const session = await act(() => result.current.connect("demo"));

			expect(ui.connect).not.toHaveBeenCalled();
			expect(session).toBe(client.session("demo"));
		});

		it("should abort the pending call when the component unmounts", async () => {
			const { client } = createDemoClient({ connect: "hang", pairing });
			const { result, unmount } = renderHook(
				() => useConnect({ pairing: true }),
				{ wrapper: withProvider(client) },
			);
			let connecting = Promise.resolve<unknown>(undefined);
			act(() => {
				connecting = result.current.connect("demo");
			});

			unmount();

			expect(await connecting).toBeNull();
		});

		it("should pair again when the component is replaced by a new one", async () => {
			const { client } = createDemoClient({ connect: "hang", pairing });
			function Pairing() {
				const { connect, pairing, error } = useConnect({ pairing: true });
				useEffect(() => void connect("demo"), [connect]);
				return <p>{error?.message ?? pairing?.kind}</p>;
			}
			const Wrapper = withProvider(client);
			const page = (key: number) => (
				<Wrapper>
					<Pairing key={key} />
				</Wrapper>
			);
			const { container, rerender } = render(page(1));
			await vi.waitFor(() => expect(container.textContent).toBe("uri"));

			await act(async () => rerender(page(2)));

			expect(container.textContent).toBe("uri");
		});

		describe("when React renders on its own schedule", () => {
			// `act()` delays rendering until the call has settled, which hides this race.
			afterEach(() => vi.unstubAllGlobals());

			it("should resolve with the session whose arrival unmounts the component", async () => {
				vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", false);
				const held = heldConnect();
				const { client } = createDemoClient({ connect: held.connect, pairing });
				let connecting = Promise.resolve<unknown>(undefined);
				function Pairing() {
					const { connect, pairing } = useConnect({ pairing: true });
					const [started, setStarted] = useState(false);
					useEffect(() => {
						if (started) connecting = connect("demo");
						setStarted(true);
					}, [connect, started]);
					return <p>{pairing?.kind}</p>;
				}
				function Page() {
					return useSession() === null ? <Pairing /> : <p>connected</p>;
				}
				const Wrapper = withProvider(client);
				const container = document.createElement("div");
				const root = createRoot(container);
				root.render(
					<Wrapper>
						<Page />
					</Wrapper>,
				);
				await vi.waitFor(() => expect(container.textContent).toBe("uri"));

				held.finish();

				await vi.waitFor(() => expect(container.textContent).toBe("connected"));
				expect(await connecting).toBe(client.current);
				root.unmount();
			});
		});
	});
});
