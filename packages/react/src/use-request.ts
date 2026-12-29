import type {
	MethodName,
	MethodParams,
	MethodResult,
	ProtocolFor,
	RegisteredProtocol,
	RegisteredSession,
	RequestOptions,
} from "@bchconnect/core";
import { useCallback } from "react";
import { useAbortableCall } from "./abortable-call.js";
import { useClient } from "./use-client.js";

/**
 * What {@link useRequest} returns.
 *
 * @beta
 */
export interface UseRequestResult {
	/**
	 * Sends a method of the session's protocol to its wallet. Resolves with the
	 * wallet's result, or `null` when the request fails, is aborted, or another
	 * request from this hook is still pending.
	 */
	request<
		S extends RegisteredSession,
		M extends MethodName<ProtocolFor<RegisteredProtocol, S>>,
	>(
		this: void,
		session: S,
		method: M,
		params: MethodParams<ProtocolFor<RegisteredProtocol, S>, M>,
		options?: Omit<RequestOptions, "signal">,
	): Promise<MethodResult<ProtocolFor<RegisteredProtocol, S>, M> | null>;
	/** Whether a request is pending. */
	readonly pending: boolean;
	/** Why the latest request failed; `null` while it is pending or once it succeeds. */
	readonly error: Error | null;
	/** Ends the pending request. It resolves `null` and sets no error. */
	abort(this: void): void;
}

/**
 * Sends requests to wallets, one at a time, and tracks the pending one for
 * rendering.
 *
 * `request()` never rejects: it resolves `null` on failure and keeps the
 * reason in `error`, such as `REJECTED` when the user declines in the wallet,
 * or `SESSION_MISSING` when the session has ended. While a request is pending,
 * another `request()` starts nothing and resolves `null`.
 *
 * @example
 * ```tsx
 * function SignButton({ session }: { session: Session<WalletConnect> }) {
 * 	const { request, pending, error } = useRequest();
 *
 * 	return (
 * 		<>
 * 			<button
 * 				disabled={pending}
 * 				onClick={() => request(session, "bch_signMessage", { message: "Hello" })}
 * 			>
 * 				Sign
 * 			</button>
 * 			{error && <p>{error.message}</p>}
 * 		</>
 * 	);
 * }
 * ```
 *
 * @beta
 */
export function useRequest(): UseRequestResult {
	const client = useClient();
	const { run, abort, pending, error } = useAbortableCall();

	const request: UseRequestResult["request"] = useCallback(
		(session, method, params, options) =>
			run(
				(signal) =>
					// The same types as the client's, which TypeScript cannot match through its generic signature.
					client.request(session, method as never, params as never, {
						...options,
						signal,
					}) as Promise<never>,
			),
		[client, run],
	);

	return { request, pending, error, abort };
}
