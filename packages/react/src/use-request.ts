import {
	type MethodName,
	type MethodParams,
	type MethodResult,
	type ProtocolFor,
	type RegisteredProtocol,
	type RegisteredSession,
	type RequestOptions,
	SessionMissingError,
} from "@bchconnect/core";
import { useCallback } from "react";
import { useAbortableCall } from "./abortable-call.js";
import { useClient } from "./use-client.js";

/**
 * What {@link useRequest} returns for a session `S`.
 *
 * @beta
 */
export interface UseRequestResult<S extends RegisteredSession> {
	/**
	 * Sends a method of the session's protocol to the wallet. Resolves with the
	 * wallet's result, or `null` when the request fails, is aborted, or another
	 * request from this hook is still pending.
	 */
	request<M extends MethodName<ProtocolFor<RegisteredProtocol, S>>>(
		method: M,
		params: MethodParams<ProtocolFor<RegisteredProtocol, S>, M>,
		options?: Omit<RequestOptions, "signal">,
	): Promise<MethodResult<ProtocolFor<RegisteredProtocol, S>, M> | null>;
	/** Whether a request is pending. */
	readonly pending: boolean;
	/** Why the latest request failed; `null` while it is pending or once it succeeds. */
	readonly error: Error | null;
	/** Ends the pending request. It resolves `null` and sets no error. */
	abort(): void;
}

/**
 * Sends requests over a session, one at a time, and tracks the pending one
 * for rendering.
 *
 * `request()` never rejects: it resolves `null` on failure and keeps the
 * reason in `error`, such as `REJECTED` when the user declines in the wallet.
 * Without a session it resolves `null` with `SESSION_MISSING`. While a request
 * is pending, another `request()` starts nothing and resolves `null`.
 *
 * @example
 * ```tsx
 * function SignButton() {
 * 	const { request, pending, error } = useRequest(useSession("bch-wc2"));
 *
 * 	return (
 * 		<>
 * 			<button
 * 				disabled={pending}
 * 				onClick={() => request("bch_signMessage", { message: "Hello" })}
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
export function useRequest<S extends RegisteredSession>(
	session: S | null,
): UseRequestResult<S> {
	const client = useClient();
	const { run, abort, pending, error } = useAbortableCall();

	const request = useCallback(
		<M extends MethodName<ProtocolFor<RegisteredProtocol, S>>>(
			method: M,
			params: MethodParams<ProtocolFor<RegisteredProtocol, S>, M>,
			options?: Omit<RequestOptions, "signal">,
		) =>
			run(async (signal) => {
				if (session === null) {
					throw new SessionMissingError("useRequest() was given no session");
				}
				// The same types as the client's, which TypeScript cannot match through its generic signature.
				return client.request(session, method as never, params as never, {
					...options,
					signal,
				}) as Promise<MethodResult<ProtocolFor<RegisteredProtocol, S>, M>>;
			}),
		[client, run, session],
	);

	return { request, pending, error, abort };
}
