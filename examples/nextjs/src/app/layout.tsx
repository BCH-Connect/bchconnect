import type { Metadata } from "next";
import { readInitialState } from "@/bchconnect/initial-state";
import { BchConnect } from "@/bchconnect/provider";
import "./globals.css";

export const metadata: Metadata = {
	title: "BCH Connect with Next.js",
	description: "A dapp that renders the connected wallet on the server.",
};

// The layout below waits for the cookie, so the HTML already shows the wallet.
// Next.js reports that as an error and asks for a `<Suspense>` fallback, which
// would start each visit with a placeholder. This accepts the wait instead.
export const instant = false;

export default async function RootLayout({ children }: LayoutProps<"/">) {
	const initialState = await readInitialState();

	return (
		<html lang="en">
			<body>
				<BchConnect initialState={initialState}>{children}</BchConnect>
			</body>
		</html>
	);
}
