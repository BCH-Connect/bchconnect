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
cp examples/tanstack-start/.env.example examples/tanstack-start/.env
# Paste your project id into examples/tanstack-start/.env
pnpm --filter "@bchconnect/example-tanstack-start^..." build
pnpm --filter @bchconnect/example-tanstack-start dev
```

Open http://localhost:3000. The `build` step compiles the BCH Connect
packages the example uses, since it runs against this repository's code.

## Read the code

Everything BCH Connect needs lives in `src/bchconnect`, in the order a request
goes through it:

| File                             | What it does                                                                                      |
| -------------------------------- | ------------------------------------------------------------------------------------------------- |
| `src/bchconnect/client.ts`       | Creates the client: the WalletConnect connector, the modal, and a cookie to remember the wallet.  |
| `src/bchconnect/initial-state.ts` | A server function that reads the connected wallet from the request's cookie.                     |
| `src/bchconnect/provider.tsx`    | Creates the browser's client from what the server read, and hands it to the components below it. |
| `src/routes/__root.tsx`          | Runs the server function in the root loader and wraps the page in the provider.                   |

The page itself uses the hooks from `@bchconnect/react`:

| File                               | Hooks                                                  |
| ---------------------------------- | ------------------------------------------------------ |
| `src/components/wallet.tsx`        | `useSession`, `useSnapshot`, `useConnect`, `useDisconnect` |
| `src/components/sign-message.tsx`  | `useRequest`                                           |
| `src/components/client-status.tsx` | `useStatus`                                            |

## How the server knows the wallet

1. When a wallet connects, the client writes a small snapshot of the session
   to a cookie: which wallet, over which protocol. No keys or addresses.
2. On the next request, the root loader reads that cookie on the server with
   `cookieToInitialState()` and passes the snapshot to the page.
3. The server renders with `useSnapshot()`, which names the wallet before any
   session exists, so the page arrives connected instead of flashing a
   "Connect wallet" button.
4. In the browser, the provider calls `client.init()` after hydration. The
   client restores the real session, and `useSession()` takes over with the
   wallet's addresses.

The client is created with `ssr: true`, which makes it wait for that `init()`
call, so the server and the browser render the same first page.
