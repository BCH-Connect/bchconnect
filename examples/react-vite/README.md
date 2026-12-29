# BCH Connect with React and Vite

A dapp that connects a Bitcoin Cash wallet over WalletConnect and signs a
message. It is a client-rendered single-page app: there is no server, and the
browser remembers the connected wallet. Reload the page while connected and it
shows a short placeholder, then your wallet, never a "Connect wallet" button
first.

## Run it

You need a free WalletConnect project id from
[dashboard.reown.com](https://dashboard.reown.com). Put it in
`examples/react-vite/.env.local`:

```sh
VITE_WALLETCONNECT_PROJECT_ID=your-project-id
```

Then, from the repository root:

```sh
pnpm install
pnpm --filter "@bchconnect/example-react-vite^..." build
pnpm --filter @bchconnect/example-react-vite dev
```

Open http://localhost:5173. The `build` step compiles the BCH Connect
packages the example uses, since it runs against this repository's code.

In your own dapp, install `@walletconnect/sign-client` next to the WalletConnect
connector, as this example does. The connector loads it when it needs it.

## Read the code

Everything BCH Connect needs lives in two files:

| File                | What it does                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------ |
| `src/bchconnect.ts` | Creates the client once: the WalletConnect connector and the modal. Registers its type.           |
| `src/main.tsx`      | Hands the client to `BchConnectProvider`, which starts it, and renders the app inside `StrictMode`. |

The page itself uses the hooks from `@bchconnect/react`:

| File                               | Hooks                                                    |
| ---------------------------------- | -------------------------------------------------------- |
| `src/components/wallet.tsx`        | `useSession`, `useStatus`, `useConnect`, `useDisconnect` |
| `src/components/sign-message.tsx`  | `useRequest`                                             |
| `src/components/client-status.tsx` | `useStatus`                                              |

## How the page knows the wallet

1. When a wallet connects, the client saves the session in the browser's
   `localStorage`.
2. On the next visit, the provider starts the client once the page has
   mounted. The client restores the saved session, which takes a moment.
3. Until then, `useStatus()` is not `"ready"`, and the page shows a
   placeholder instead of "Connect wallet", which would be wrong for a
   returning visitor.
4. Once the client is `"ready"`, `useSession()` returns the restored session,
   or `null` for a visitor who never connected, and the page shows the wallet
   or the "Connect wallet" button.

A server cannot read `localStorage`, so a server-rendered page cannot know the
wallet on the first request. The TanStack Start and Next.js examples solve that
with a cookie and `ssr: true`; a client-rendered app needs neither.

The client is created once, when its module loads, and lives as long as the
page. `StrictMode` mounts the provider twice in development, and the client
starts only once.
