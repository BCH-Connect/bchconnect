import { BchConnectProvider } from "@bchconnect/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app";
import { client } from "./bchconnect";
import "./styles.css";

const root = document.getElementById("root");
if (root === null) throw new Error("index.html has no #root element.");

createRoot(root).render(
	<StrictMode>
		{/* Starts the client once mounted, which restores the previous visit's wallet. */}
		<BchConnectProvider client={client}>
			<App />
		</BchConnectProvider>
	</StrictMode>,
);
