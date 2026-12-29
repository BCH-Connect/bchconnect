import type { WalletConnect } from "@bchconnect/connector-walletconnect";
import type { Session } from "@bchconnect/core";
import { useRequest } from "@bchconnect/react";
import { type FormEvent, useId, useState } from "react";

/**
 * Asks the wallet to sign a message with the connected address.
 *
 * To log visitors in this way, have your server create a one-time message and
 * verify its signature. A signature alone, shown here, proves nothing yet.
 */
export function SignMessage({ session }: { session: Session<WalletConnect> }) {
	const { request, pending, error, abort } = useRequest(session);
	const [message, setMessage] = useState("I own this address.");
	const [signature, setSignature] = useState<string | null>(null);
	const messageId = useId();

	async function sign(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		// Resolves the signature, or `null` when the wallet refused or failed.
		setSignature(await request("bch_signMessage", { message }));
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
				<button type="submit" className="button" aria-disabled={pending}>
					{pending ? "Confirm in your wallet…" : "Sign message"}
				</button>
				{pending && (
					<button type="button" className="quiet-button" onClick={abort}>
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
