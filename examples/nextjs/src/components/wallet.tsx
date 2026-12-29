"use client";

import type { WalletConnect } from "@bchconnect/connector-walletconnect";
import {
	isBchConnectError,
	type Session,
	type WalletIdentity,
} from "@bchconnect/core";
import {
	useConnect,
	useDisconnect,
	useSession,
	useSnapshot,
} from "@bchconnect/react";
import type { ReactNode } from "react";
import { SignMessage } from "./sign-message";

/**
 * The wallet, in each state a server-rendered page can show: connected,
 * remembered from the cookie while the browser restores it, or not connected.
 */
export function Wallet() {
	const session = useSession("bch-wc2");
	const snapshot = useSnapshot();

	if (session !== null) return <ConnectedWallet session={session} />;

	// Until the browser restores the session, the server's snapshot already
	// names the connected wallet, so the page never flashes "Connect wallet".
	const remembered = snapshot?.sessions.find(
		({ id }) => id === snapshot.currentSessionId,
	);
	if (remembered !== undefined) {
		return <RestoringWallet wallet={remembered.wallet} />;
	}

	return <ConnectWallet />;
}

function ConnectWallet() {
	const { connect, pending, error } = useConnect();
	// Closing the modal is the visitor's choice, not a failure to report.
	const failed = error !== null && !isBchConnectError(error, "ABORTED");

	return (
		<section className="wallet" aria-label="Wallet">
			<div className="wallet-empty">
				<h2>No wallet connected</h2>
				<p>Pick a wallet in the modal, or scan its code with your phone.</p>
			</div>
			<button
				type="button"
				className="button"
				// Not `disabled`, which would lose keyboard focus when the modal closes.
				// `connect()` ignores clicks while it is pending.
				aria-disabled={pending}
				onClick={() => connect()}
			>
				{pending ? "Connecting…" : "Connect wallet"}
			</button>
			{failed && (
				<p className="error" role="alert">
					{error.message}
				</p>
			)}
		</section>
	);
}

function ConnectedWallet({ session }: { session: Session<WalletConnect> }) {
	const { disconnect, pending } = useDisconnect();
	// A WalletConnect session always carries at least one address.
	const [address] = session.data.addresses;

	return (
		<section className="wallet" aria-label="Wallet">
			<WalletHeader wallet={session.wallet}>
				<button
					type="button"
					className="quiet-button"
					disabled={pending}
					onClick={() => disconnect(session)}
				>
					Disconnect
				</button>
			</WalletHeader>
			<p className="address arrive">{address}</p>
			{/* The key starts a new form, without the old signature, if the address changes. */}
			<SignMessage key={address} session={session} />
		</section>
	);
}

function RestoringWallet({ wallet }: { wallet: WalletIdentity }) {
	return (
		<section className="wallet" aria-label="Wallet" aria-busy="true">
			<WalletHeader wallet={wallet} />
			<p className="address placeholder">Restoring the session…</p>
		</section>
	);
}

function WalletHeader({
	wallet,
	children,
}: {
	wallet: WalletIdentity;
	children?: ReactNode;
}) {
	return (
		<div className="wallet-header">
			{wallet.icon ? (
				// biome-ignore lint/performance/noImgElement: next/image needs every host listed in advance, and wallets choose their own.
				<img className="wallet-icon" src={wallet.icon} alt="" />
			) : (
				<span className="wallet-icon" aria-hidden="true" />
			)}
			<h2>{wallet.name ?? "Your wallet"}</h2>
			{children}
		</div>
	);
}
