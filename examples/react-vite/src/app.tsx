import { walletConnectProjectId } from "./bchconnect";
import { ClientStatus } from "./components/client-status";
import { Wallet } from "./components/wallet";

export function App() {
	return (
		<main className="page">
			<header className="intro">
				<h1>BCH Connect with React and Vite</h1>
				<p>
					Connect a wallet, then reload the page. The browser restores the
					wallet from its storage, and the page waits for that instead of
					offering to connect again.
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
