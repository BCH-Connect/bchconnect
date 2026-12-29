# @bchconnect/react

React bindings for [BCH Connect](https://github.com/BCH-Connect/bchconnect),
a wallet-connection library for Bitcoin Cash dapps: a provider that hands your
client to the components below it, and hooks that read its state and call it.

> This package is in alpha and not yet stable. Expect breaking changes.

## Install

```sh
npm install @bchconnect/core @bchconnect/react
```

Add a connector package for each protocol your dapp supports, such as
`@bchconnect/connector-walletconnect`, and `@bchconnect/ui` for the ready-made
modal.

## Usage

Create the client once, outside your components, and register its type so
every hook knows your protocols:

```ts
// client.ts
import { createClient } from "@bchconnect/core";
import { walletConnect } from "@bchconnect/connector-walletconnect";
import { bchconnectModal } from "@bchconnect/ui/modal";

export const client = createClient({
	connectors: [walletConnect({ projectId: "your-project-id" })],
	network: "mainnet",
	appMetadata: { name: "My dapp", url: "https://example.com" },
	ui: bchconnectModal(),
});

declare module "@bchconnect/core" {
	interface Register {
		client: typeof client;
	}
}
```

Wrap your app in the provider. It calls `client.init()` once mounted, which
restores the sessions of the previous visit:

```tsx
import { BchConnectProvider } from "@bchconnect/react";
import { client } from "./client";

export function App() {
	return (
		<BchConnectProvider client={client}>
			<Wallet />
		</BchConnectProvider>
	);
}
```

Then read and act from any component below it:

```tsx
import {
	useConnect,
	useDisconnect,
	useRequest,
	useSession,
} from "@bchconnect/react";

function Wallet() {
	const session = useSession("bch-wc2");
	const { connect, pending } = useConnect();
	const { disconnect } = useDisconnect();
	const { request, error } = useRequest();

	if (session === null) {
		return (
			<button disabled={pending} onClick={() => connect()}>
				Connect wallet
			</button>
		);
	}

	return (
		<>
			<p>{session.data.addresses[0]}</p>
			<button
				onClick={() => request(session, "bch_signMessage", { message: "Hello" })}
			>
				Sign a message
			</button>
			<button onClick={() => disconnect(session)}>Disconnect</button>
			{error && <p>{error.message}</p>}
		</>
	);
}
```

## Hooks

| Hook                           | Returns                                                                  |
| ------------------------------ | ------------------------------------------------------------------------ |
| `useClient()`                  | The client.                                                              |
| `useStatus()`                  | The client's status: `idle`, `restoring`, `ready` or `disposed`.         |
| `useSession()`                 | The current session, or `null` when no session is current.               |
| `useSession(protocol)`         | That protocol's session, typed for it, or `null`.                        |
| `useSessions()`                | Every session, in connection order.                                      |
| `useSnapshot()`                | The sessions the server rendered, until `init()` restores the real ones. |
| `usePendingRequests()`         | The requests waiting on a wallet.                                        |
| `useCapability(session, name)` | The session's interface for a capability, or `null`.                     |
| `useLifecycleEvent(event, fn)` | Nothing. Calls `fn` on each event while the component is mounted.        |
| `useConnect()`                 | `{ connect, pending, error, abort }`.                                    |
| `useDisconnect()`              | `{ disconnect, pending, error }`.                                        |
| `useRequest()`                 | `{ request, pending, error, abort }`.                                    |

Each hook re-renders its component only when its own value changes.

`connect()`, `disconnect()` and `request()` never reject, so they are safe to
call straight from an event handler. `connect()` and `request()` resolve `null`
on failure and keep the reason in `error`. While one is pending, another call
from the same hook starts nothing and resolves `null`.

A handler can use the session it just connected, for example to sign the
visitor in:

```tsx
const { connect } = useConnect();
const { request } = useRequest();

async function signIn() {
	const session = await connect("bch-wc2");
	if (session === null) return;
	await request(session, "bch_signMessage", { message: "Sign in" });
}
```

`disconnect()` ends the session in your dapp even when the wallet cannot be
told. That failure is an event, while `error` holds a call the client itself
refused, such as one made after it was disposed:

```tsx
useLifecycleEvent("client:error", ({ error }) => console.error(error));
```

When the user closes the modal, `error` holds an `ABORTED` error. Tell a cancel
from a failure with `isBchConnectError` from `@bchconnect/core`:

```tsx
const { connect, error } = useConnect();
const failed = error !== null && !isBchConnectError(error, "ABORTED");
```

### Rendering the pairing yourself

Without a modal, `useConnect({ pairing: true })` hands you the pairing to show,
such as a link for a QR code. To switch protocol or retry, call `abort()`
first. Unmounting the component aborts the attempt.

```tsx
function PairingQr() {
	const { connect, pairing } = useConnect({ pairing: true });

	if (pairing?.kind === "uri") return <QrCode value={pairing.uri} />;
	return <button onClick={() => connect("bch-wc2")}>Show QR code</button>;
}
```

## Server rendering

The hooks render on the server, and the provider starts the client only after
hydration. To render the connected state on the first paint, keep the client's
state in a cookie and seed a client per request with it. The client then comes
from a function, so register that function's return type:

```tsx
import {
	type ClientSnapshot,
	cookieStorage,
	cookieToInitialState,
	createClient,
} from "@bchconnect/core";

function makeClient(cookieHeader?: string, initialState?: ClientSnapshot) {
	return createClient({
		...config,
		ssr: true,
		storage: cookieStorage(cookieHeader),
		initialState,
	});
}

declare module "@bchconnect/core" {
	interface Register {
		client: ReturnType<typeof makeClient>;
	}
}

// On the server, per request: read the snapshot from the request's cookies.
const initialState = cookieToInitialState(makeClient(cookieHeader), cookieHeader);

// In a client component: one client per mount, seeded with that snapshot.
function Providers({
	initialState,
	children,
}: {
	initialState: ClientSnapshot | undefined;
	children: ReactNode;
}) {
	const [client] = useState(() => makeClient(undefined, initialState));
	return <BchConnectProvider client={client}>{children}</BchConnectProvider>;
}
```

Mount one provider per client, at the root of your app. With React Server
Components, keep `makeClient` in a file without `"use client"`, since the server
calls it too, and `Providers` in a file with it.

## Examples

Complete dapps that connect a wallet and sign a message:

- [React and Vite](https://github.com/BCH-Connect/bchconnect/tree/main/examples/react-vite),
  rendered in the browser.
- [Next.js](https://github.com/BCH-Connect/bchconnect/tree/main/examples/nextjs)
  and
  [TanStack Start](https://github.com/BCH-Connect/bchconnect/tree/main/examples/tanstack-start),
  which render the connected wallet on the server.

## Testing

Test your components against a real client and the fake connector from
`@bchconnect/test-utils`, wrapped in the provider. No mocks are needed:

```tsx
import { createClient, memory } from "@bchconnect/core";
import { BchConnectProvider, useSession } from "@bchconnect/react";
import {
	createFakeConnector,
	type DemoProtocol,
	demoSession,
} from "@bchconnect/test-utils";
import { act, render, screen } from "@testing-library/react";

function SessionStatus() {
	return <p>{useSession() === null ? "Not connected" : "Connected"}</p>;
}

it("shows the wallet once it connects", async () => {
	const client = createClient({
		connectors: [
			createFakeConnector<DemoProtocol>({
				protocol: "demo",
				session: demoSession({ id: "s1" }),
			}),
		],
		network: "chipnet",
		appMetadata: { name: "Test", url: "https://example.com" },
		storage: memory(),
	});
	render(
		<BchConnectProvider client={client}>
			<SessionStatus />
		</BchConnectProvider>,
	);

	await act(() => client.connect("demo"));

	expect(screen.getByText("Connected")).toBeDefined();
});
```

The fake connector can also script failures, hanging requests and pairing, to
test pending and error states.

## Requirements

- `@bchconnect/core` and React 18 or later, as peer dependencies.
- TypeScript 5.9 or later, for typed usage.
- ESM and CommonJS builds are both included.

## License

[MIT](https://github.com/BCH-Connect/bchconnect/blob/main/LICENSE)
