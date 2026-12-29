import { useCallback, useRef, useState } from "react";

interface CallState {
	/** The pending call's signal; `null` while no call is pending. */
	readonly signal: AbortSignal | null;
	readonly error: Error | null;
}

const idle: CallState = { signal: null, error: null };

/**
 * What {@link useAbortableCall} returns.
 *
 * @internal
 */
export interface AbortableCall extends CallState {
	/** Whether a call is pending. */
	readonly pending: boolean;
	/** Starts a call unless one is pending. Resolves its result, or `null`. */
	run<T>(start: (signal: AbortSignal) => Promise<T>): Promise<T | null>;
	/** Ends the pending call without an error. */
	abort(): void;
}

/**
 * Returns `error` as an `Error`, wrapping anything else that was thrown.
 *
 * @example
 * ```ts
 * toError("timed out").message; // "timed out"
 * ```
 *
 * @internal
 */
export function toError(error: unknown): Error {
	return error instanceof Error
		? error
		: new Error(String(error), { cause: error });
}

/**
 * Resolves once the provider's effect has started the client.
 *
 * React runs a component's effects before those of the provider above it, so a
 * call made in an effect on mount would otherwise reach the client too early.
 *
 * @example
 * ```ts
 * await providerEffect();
 * await client.disconnect();
 * ```
 *
 * @internal
 */
export function providerEffect(): Promise<void> {
	// Effects of one commit run in the same tick.
	return Promise.resolve();
}

/**
 * Runs one abortable call at a time and tracks it for rendering.
 *
 * `run()` resolves with the call's result, or `null` when it fails, with the
 * failure in `error`. A `run()` made while a call is pending starts nothing
 * and resolves `null`. `abort()` ends the pending call without an error.
 *
 * @example
 * ```ts
 * const { run, pending, error, abort } = useAbortableCall();
 * const session = await run((signal) => client.connect("demo", { signal }));
 * ```
 *
 * @internal
 */
export function useAbortableCall(): AbortableCall {
	const [state, setState] = useState<CallState>(idle);
	// The pending call, read synchronously so a second call in the same tick sees it.
	const running = useRef<AbortController | null>(null);

	const run = useCallback(
		async <T>(
			start: (signal: AbortSignal) => Promise<T>,
		): Promise<T | null> => {
			if (running.current !== null) return null;
			const controller = new AbortController();
			running.current = controller;
			setState({ signal: controller.signal, error: null });

			try {
				await providerEffect();
				controller.signal.throwIfAborted();
				const result = await start(controller.signal);
				if (running.current === controller) {
					running.current = null;
					setState(idle);
				}
				return result;
			} catch (error) {
				// After `abort()` the call is no longer the hook's: its error is not reported.
				if (running.current === controller) {
					running.current = null;
					setState({ signal: null, error: toError(error) });
				}
				return null;
			}
		},
		[],
	);

	const abort = useCallback(() => {
		const controller = running.current;
		if (controller === null) return;
		running.current = null;
		controller.abort();
		setState(idle);
	}, []);

	return { run, abort, pending: state.signal !== null, ...state };
}
