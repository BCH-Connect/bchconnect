/**
 * React bindings for BCH Connect: a provider and hooks that read the client's
 * state and call its methods.
 *
 * @packageDocumentation
 */

export type { BchConnectProviderProps } from "./provider.js";
export { BchConnectProvider } from "./provider.js";
export { useCapability } from "./use-capability.js";
export { useClient } from "./use-client.js";
export type {
	UseConnectResult,
	UseConnectWithPairingResult,
} from "./use-connect.js";
export { useConnect } from "./use-connect.js";
export type { UseDisconnectResult } from "./use-disconnect.js";
export { useDisconnect } from "./use-disconnect.js";
export { useLifecycleEvent } from "./use-lifecycle-event.js";
export { usePendingRequests } from "./use-pending-requests.js";
export type { UseRequestResult } from "./use-request.js";
export { useRequest } from "./use-request.js";
export { useSession } from "./use-session.js";
export { useSessions } from "./use-sessions.js";
export { useSnapshot } from "./use-snapshot.js";
export { useStatus } from "./use-status.js";
