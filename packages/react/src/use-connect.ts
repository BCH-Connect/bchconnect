import type {
	ConnectOptions,
	Pairing,
	RegisteredProtocol,
	SessionOf,
} from "@bchconnect/core";
import { useCallback, useEffect, useState } from "react";
import { useAbortableCall } from "./abortable-call.js";
import { useClient } from "./use-client.js";

/**
 * What {@link (useConnect:1)} returns.
 *
 * @beta
 */
export interface UseConnectResult {
	/**
	 * Connects over `protocol`, or lets the configured `ui` choose when it is
	 * omitted. Resolves with the new session, or `null` when the call fails,
	 * is aborted, or another call from this hook is still pending.
	 */
	connect<K extends RegisteredProtocol["id"] = RegisteredProtocol["id"]>(
		this: void,
		protocol?: K,
		options?: Omit<ConnectOptions, "signal">,
	): Promise<SessionOf<Extract<RegisteredProtocol, { id: K }>> | null>;
	/** Whether a call is pending. */
	readonly pending: boolean;
	/** Why the latest call failed; `null` while it is pending or once it succeeds. */
	readonly error: Error | null;
	/**
	 * Ends the pending call without setting an error. It resolves `null`, or the
	 * session when the wallet had already connected.
	 */
	abort(this: void): void;
}

/**
 * What {@link (useConnect:2)} returns, with `pairing: true`.
 *
 * @beta
 */
export interface UseConnectWithPairingResult
	extends Omit<UseConnectResult, "connect"> {
	/**
	 * Connects over `protocol`, handing its pairing to `pairing` instead of to
	 * the configured `ui`. Resolves like {@link UseConnectResult.connect}.
	 */
	connect<K extends RegisteredProtocol["id"]>(
		this: void,
		protocol: K,
		options?: Omit<ConnectOptions, "signal" | "onPairing">,
	): Promise<SessionOf<Extract<RegisteredProtocol, { id: K }>> | null>;
	/** The pending call's pairing, such as a URI to show as a QR code; `null` before there is one. */
	readonly pairing: Pairing | null;
}

/**
 * Connects a wallet, one call at a time, and tracks the call for rendering.
 *
 * `connect()` goes through the client unchanged, so a configured `ui`, such as
 * the built-in modal, handles it. It never rejects: it resolves `null` on
 * failure and keeps the reason in `error`, such as `ABORTED` when the user
 * closes the modal. While a call is pending, another `connect()` starts
 * nothing and resolves `null`. The `ui` handles retries and protocol switches
 * itself, and takes a new call only once it has closed.
 *
 * @example
 * ```tsx
 * function ConnectButton() {
 * 	const { connect, pending } = useConnect();
 *
 * 	return (
 * 		<button disabled={pending} onClick={() => connect()}>
 * 			Connect wallet
 * 		</button>
 * 	);
 * }
 * ```
 *
 * @beta
 */
export function useConnect(options?: { pairing?: false }): UseConnectResult;
/**
 * Connects a wallet whose pairing the component renders itself, such as a QR
 * code, instead of the configured `ui`.
 *
 * `pairing` holds the pending call's pairing. To switch protocol or retry,
 * call `abort()` first. Unmounting the component aborts the pending call,
 * since nothing shows its pairing anymore.
 *
 * @example
 * ```tsx
 * function PairingQr() {
 * 	const { connect, pairing } = useConnect({ pairing: true });
 *
 * 	if (pairing?.kind === "uri") return <QrCode value={pairing.uri} />;
 * 	return <button onClick={() => connect("bch-wc2")}>Show QR code</button>;
 * }
 * ```
 *
 * @beta
 */
export function useConnect(options: {
	pairing: true;
}): UseConnectWithPairingResult;
export function useConnect({
	pairing: withPairing = false,
} = {}): UseConnectResult | UseConnectWithPairingResult {
	const client = useClient();
	const { run, abort, pending, error, signal } = useAbortableCall();
	// Kept with the signal of the call it came from, so only the running call's pairing shows.
	const [pairing, setPairing] = useState<{
		signal: AbortSignal;
		value: Pairing;
	} | null>(null);

	const connect = useCallback(
		<K extends RegisteredProtocol["id"]>(
			protocol?: K,
			options?: Omit<ConnectOptions, "signal">,
		) =>
			run((signal) =>
				client.connect<K>(protocol, {
					...options,
					signal,
					...(withPairing && {
						onPairing(value: Pairing) {
							// An aborted attempt's late pairing must not replace the next call's.
							if (!signal.aborted) setPairing({ signal, value });
						},
					}),
				}),
			),
		[client, run, withPairing],
	);

	// The component showing the pairing is going away, so nobody could pair.
	useEffect(() => (withPairing ? abort : undefined), [withPairing, abort]);

	return {
		connect,
		pending,
		error,
		abort,
		pairing:
			pairing !== null && pairing.signal === signal ? pairing.value : null,
	};
}
