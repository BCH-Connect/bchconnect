import { useStatus } from "@bchconnect/react";

// The client starts as "idle", becomes "restoring" once the provider starts
// it, and is "ready" when the previous visit's sessions are back.
const descriptions = {
	idle: "The client has not started.",
	restoring: "Restoring the previous session.",
	ready: "The client is running.",
	disposed: "The client has stopped.",
} as const;

/** Shows the client's status, from its start to the end of the restore. */
export function ClientStatus() {
	const status = useStatus();

	return (
		<p className="client-status" data-status={status}>
			{descriptions[status]}
		</p>
	);
}
