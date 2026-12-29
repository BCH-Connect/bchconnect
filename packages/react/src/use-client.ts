import type { RegisteredClient } from "@bchconnect/core";
import { useClientContext } from "./context.js";

/**
 * Returns the client given to {@link BchConnectProvider}, typed as the
 * registered client.
 *
 * Use it to call the client directly, for example `client.request()` or a
 * helper such as `signMessage(client, session, …)`. These reject when
 * they fail, so handle the error.
 *
 * @throws ConfigError when no provider is above the calling component.
 *
 * @example
 * ```tsx
 * function SignButton({ session }: { session: RegisteredSession }) {
 * 	const client = useClient();
 *
 * 	return (
 * 		<button onClick={() => signMessage(client, session, { message: "Bitcoin is cash" })}>
 * 			Sign message "Bitcoin is cash"
 * 		</button>
 * 	);
 * }
 * ```
 *
 * @beta
 */
export function useClient(): RegisteredClient {
	// The provider accepts any client; `Register` tells the dapp's code which one it is.
	return useClientContext().client as RegisteredClient;
}
