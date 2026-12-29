import {
	createRootRoute,
	HeadContent,
	Outlet,
	Scripts,
} from "@tanstack/react-router";
import { readInitialState } from "../bchconnect/initial-state";
import { BchConnect } from "../bchconnect/provider";
import styles from "../styles.css?url";

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1" },
			{ title: "BCH Connect with TanStack Start" },
			{
				name: "description",
				content: "A dapp that renders the connected wallet on the server.",
			},
		],
		links: [
			{ rel: "stylesheet", href: styles },
			{ rel: "icon", href: "/favicon.svg" },
		],
	}),
	// Runs on the server for the first page, so the HTML already shows the wallet.
	loader: () => readInitialState(),
	// The HTML names the visitor's wallet, so no shared cache may keep it.
	headers: () => ({ "Cache-Control": "private, no-store" }),
	component: RootDocument,
});

function RootDocument() {
	const initialState = Route.useLoaderData();

	return (
		<html lang="en">
			<head>
				<HeadContent />
			</head>
			<body>
				<BchConnect initialState={initialState}>
					<Outlet />
				</BchConnect>
				<Scripts />
			</body>
		</html>
	);
}
