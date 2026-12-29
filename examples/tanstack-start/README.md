# BCH Connect with TanStack Start

A dapp that connects a Bitcoin Cash wallet over WalletConnect, signs a
message, and renders the connected wallet on the server. Reload the page while
connected and the HTML already names your wallet, before any JavaScript runs.

## Run it

You need a free WalletConnect project id from
[dashboard.reown.com](https://dashboard.reown.com). Then, from the repository
root:

```sh
pnpm install
cp examples/tanstack-start/.env.example examples/tanstack-start/.env.local
# Paste your project id into examples/tanstack-start/.env.local
pnpm --filter "@bchconnect/example-tanstack-start^..." build
pnpm --filter @bchconnect/example-tanstack-start dev
```

Open http://localhost:3000. The `build` step compiles the BCH Connect
packages the example uses, since it runs against this repository's code.

In your own dapp, install `@walletconnect/sign-client` next to the WalletConnect
connector, as this example does. The connector loads it when it needs it.

## Read the code

The client lives in `src/bchconnect`, and the root route puts it on every page.
In the order a request goes through them:

| File                              | Runs on            | What it does                                                                                     |
| --------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------ |
| `src/bchconnect/client.ts`        | Server and browser | Creates the client: the WalletConnect connector, the modal, and a cookie to remember the wallet. |
| `src/bchconnect/initial-state.ts` | Server             | Reads the connected wallet from the request's cookie, in a server function.                      |
| `src/bchconnect/provider.tsx`     | Server and browser | Creates a client from what the server read, and hands it to the components below it.             |
| `src/routes/__root.tsx`           | Server and browser | Calls the server function in the root loader and wraps the page in the provider.                 |

The page itself uses the hooks from `@bchconnect/react`:

| File                               | Hooks                                                      |
| ---------------------------------- | ---------------------------------------------------------- |
| `src/components/wallet.tsx`        | `useSession`, `useSnapshot`, `useConnect`, `useDisconnect` |
| `src/components/sign-message.tsx`  | `useRequest`                                               |
| `src/components/client-status.tsx` | `useStatus`                                                |

## How the server knows the wallet

1. When a wallet connects, the client writes a small snapshot of the session
   to a cookie: which wallet, over which protocol. No keys or addresses.
2. On the next request, the root loader reads that cookie on the server with
   `cookieToInitialState()` and passes the snapshot to the provider.
3. The server renders with `useSnapshot()`, which names the wallet before any
   session exists, so the page arrives connected instead of flashing a
   "Connect wallet" button.
4. In the browser, the provider calls `client.init()` after hydration. The
   client restores the real session, and `useSession()` takes over with the
   wallet's addresses.

The client is created with `ssr: true`, which makes it wait for that `init()`
call, so the server and the browser render the same first page.
