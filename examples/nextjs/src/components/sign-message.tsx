import type { WalletConnect } from "@bchconnect/connector-walletconnect";
import type { Session } from "@bchconnect/core";
import { useRequest } from "@bchconnect/react";
import { type FormEvent, useId, useRef, useState } from "react";

/**
 * Asks the wallet to sign a message with the connected address.
 *
 * To log visitors in this way, have your server create a one-time message and
 * verify its signature. A signature alone, shown here, proves nothing yet.
 */
export function SignMessage({ session }: { session: Session<WalletConnect> }) {
	const { request, pending, error, abort } = useRequest();
	const [message, setMessage] = useState("I own this address.");
	const [signature, setSignature] = useState<string | null>(null);
	const messageId = useId();
	const signButton = useRef<HTMLButtonElement>(null);

	async function sign(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		// Resolves the signature, or `null` when there is none: the wallet
		// refused, the request failed, or the visitor canceled it.
		setSignature(await request(session, "bch_signMessage", { message }));
	}

	function cancel() {
		abort();
		// The Cancel button goes away, so keyboard focus moves to the one that stays.
		signButton.current?.focus();
	}

	return (
		<form className="sign" onSubmit={sign}>
			<label htmlFor={messageId}>Message to sign</label>
			<textarea
				id={messageId}
				rows={2}
				value={message}
				required
				readOnly={pending}
				onChange={(event) => {
					setMessage(event.target.value);
					setSignature(null);
				}}
			/>
			<div className="sign-actions">
				<button
					ref={signButton}
					type="submit"
					className="button"
					aria-disabled={pending}
				>
					{pending ? "Confirm in your wallet…" : "Sign message"}
				</button>
				{pending && (
					<button type="button" className="quiet-button" onClick={cancel}>
						Cancel
					</button>
				)}
			</div>
			{error && (
				<p className="error" role="alert">
					{error.message}
				</p>
			)}
			{signature && (
				<output className="signature arrive">
					<span>Signature</span>
					{signature}
				</output>
			)}
		</form>
	);
}
