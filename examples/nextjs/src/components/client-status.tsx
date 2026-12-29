"use client";

import { useStatus } from "@bchconnect/react";

// A client created with `ssr: true` starts as "restoring": the server's HTML
// shows that state, and the browser leaves it once `init()` has finished.
const descriptions = {
	idle: "The client has not started.",
	restoring: "Starting the client in the browser.",
	ready: "The client is running in the browser.",
	disposed: "The client has stopped.",
} as const;

/** Shows the client's status, from the server's HTML to the running client. */
export function ClientStatus() {
	const status = useStatus();

	return (
		<p className="client-status" data-status={status}>
			{descriptions[status]}
		</p>
	);
}
