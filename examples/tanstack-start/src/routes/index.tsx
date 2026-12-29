import { createFileRoute } from "@tanstack/react-router";
import { walletConnectProjectId } from "../bchconnect/client";
import { ClientStatus } from "../components/client-status";
import { Wallet } from "../components/wallet";

export const Route = createFileRoute("/")({
	component: Home,
});

function Home() {
	return (
		<main className="page">
			<header className="intro">
				<h1>BCH Connect with TanStack Start</h1>
				<p>
					Connect a wallet, then reload the page. The server reads the wallet
					from a cookie and sends the page already connected, before any
					JavaScript runs.
				</p>
			</header>

			{walletConnectProjectId === "" && (
				<p className="notice">
					Add a WalletConnect project id to <code>.env.local</code> to connect a
					wallet. See the README.
				</p>
			)}

			<Wallet />
			<ClientStatus />
		</main>
	);
}
