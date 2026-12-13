---
sidebar_position: 1
title: AchSwap Developer API
sidebar_label: Developer API
description: "Get AchSwap swap quotes and ready-to-sign transactions on Arc Mainnet from a REST API: how it works, API keys, authentication and a first request."
---

# Developer API

The AchSwap Developer API gives your application AchSwap's best route on Arc Mainnet. You send a token pair and an amount; it sends back a quote, or a ready-to-sign transaction that executes the swap. You can add your own fee on top, paid to your address in the same transaction.

| | |
| --- | --- |
| Base URL | `https://trade.achswap.app/api/v1` |
| Endpoints | [`POST /quote`](/developers/api-reference#post-quote), [`POST /swap`](/developers/api-reference#post-swap), [`GET /tokens`](/developers/api-reference#get-tokens), and [`GET /volume`](/developers/api-reference#get-volume) |
| Format | JSON in, JSON out |
| Network | Arc Mainnet, chain ID `5042` |
| Executes on | `AchRouteExecutorV3` `0xC78789b1c32DF7Dc2d92CE5795777AC5F3E0c1Cb` (since 9 December 2026) |
| Trades | Exact input. The API doesn't offer exact-output or gasless swaps. |

## Base Mainnet & Developer Portal expansion (On hold)

The Developer API (`/api/v1`) and [Developer Portal](https://developer.achswap.app) are live on **Arc Mainnet (`5042`)** only. Expanding the Developer Portal and partner API to **Base Mainnet (`8453`)** is a long-running process and is currently **on hold** until AchSwap completes onboarding and obtains full access across all Base liquidity pools (including permissioned and private liquidity sources). In the meantime, **Agent Wallet (Automatic mode) on Base** is our next upcoming expansion milestone, while Arc Mainnet `/api/v1` remains fully supported.

## How a swap works

Your server talks to the API. Your user's wallet signs and sends the transaction. The API only **prepares** transactions: it never submits anything to the chain, and AchSwap never holds your user's funds or keys.

```mermaid
flowchart TD
  K["API key<br/>(kept on your server)"] --> Q
  subgraph prepare["AchSwap API: prepares, never submits"]
    Q["POST /api/v1/quote<br/>price, minimum, fees, route"] --> S["POST /api/v1/swap<br/>tx + approval, simulated from sender"]
  end
  subgraph submit["Your app and the user's wallet: submit"]
    A{"approval not null and<br/>allowance below approval.amount?"}
    A -->|Yes| AP["Send approve(spender, amount)<br/>and wait for its receipt"]
    A -->|No| TX
    AP --> TX["Send tx exactly as returned"]
    TX --> RC{"Receipt status"}
    RC -->|success| OK["Done: recipient got<br/>at least minAmountOut"]
    RC -->|reverted| RQ["Nothing swapped.<br/>Request a fresh /swap"]
  end
  S --> A
```

1. **Quote.** `POST /quote` returns the expected output, the minimum after slippage, the fees and the route. Use it to show your user a price.
2. **Build.** When the user is ready, `POST /swap` with their address as `sender`. The API prices the trade again, builds the transaction, and simulates it from the sender before returning it.
3. **Approve.** If the input is an ERC-20 token, the sender approves the executor for the input amount, unless the allowance is already enough.
4. **Send.** The user signs and sends the transaction. The executor runs the route and pays the recipient, or reverts if the output would fall below `minAmountOut`.

## Get an API key

Sign in to the **[AchSwap Developer Portal](https://developer.achswap.app)** (Google or GitHub) to create a free API key immediately (`60 calls/min`, 1 active key per account, with live usage telemetry, partner fee tracking, and an interactive API playground).

Need higher rate limits? Email **[support@achswap.app](mailto:support@achswap.app)** with:

- your project's name and website;
- what you'll use the API for, and roughly how many requests per minute you need;
- your portal account email and a contact for technical and security notices.

### Keeping your key safe

- **Server only.** Call the API from your backend and keep the key in an environment variable or a secrets manager. Never put it in browser or mobile app code, a public repository, or a URL. Responses carry no CORS headers, so a browser on another site can't read them anyway.
- **Your users' keys are not involved.** The API never needs a private key. Transactions are signed by your user's wallet, or by your own signer if you run a server-side wallet; keep that key out of client code too.
- **Rotation.** AchSwap stores only a hash of your key, so a lost key can't be recovered. You can revoke your key and create a new one at any time in the [AchSwap Developer Portal](https://developer.achswap.app).
- **One active key per account.** Usage and rate limits are tracked per account across rotations. See the [Developer Dashboard](/developers/developer-dashboard) guide for details on keys, Quoted vs Routed volume charts, and the interactive Playground.

## Authentication

Send the key with every request, in either header:

```http
x-api-key: ach_dev_…
Authorization: Bearer ach_dev_…
```

A missing, wrong or revoked key gets `401 UNAUTHORIZED`. Repeated bad keys from the same IP are rate limited (`429 RATE_LIMITED`), so fix the key rather than retrying.

### How a request is handled

```mermaid
sequenceDiagram
  participant I as Your server
  participant API as AchSwap API
  participant R as AchSwap router
  I->>API: POST /api/v1/quote + x-api-key
  alt key missing, wrong or revoked
    API-->>I: 401 UNAUTHORIZED
  else over your key's per-minute limit
    API-->>I: 429 RATE_LIMITED + Retry-After
  else invalid body
    API-->>I: 400 INVALID_REQUEST (names the field)
  else too many requests in flight
    API-->>I: 429 CONCURRENCY_LIMITED
  else accepted
    API->>R: find and price the route
    alt no route
      R-->>API: none
      API-->>I: 422 NO_ROUTE
    else route found
      R-->>API: route, simulated
      API-->>I: 200 quote + X-RateLimit headers + requestId
    end
  end
```

`/swap` follows the same path, and also simulates the finished transaction from `sender`; a transaction that would revert is answered with `409 SIMULATION_FAILED`. Every response, success or error, carries a `requestId`. See [errors and limits](/developers/errors-and-limits).

## Your first request

Quote 1 USDC to EURC, with a 0.30% fee for you:

```bash
curl -s https://trade.achswap.app/api/v1/quote \
  -H "x-api-key: $ACHSWAP_KEY" \
  -H "content-type: application/json" \
  -d '{
    "tokenIn": "0x3600000000000000000000000000000000000000",
    "tokenOut": "0xbEf5f6d51CB62b58e6A8f77868681825C6fe21c1",
    "amountIn": "1000000",
    "feeBps": 30,
    "feeRecipient": "0xYourFeeAddress"
  }'
```

`amountIn` is `1000000` because USDC has 6 decimals. The response's `amountOut` is what the user would receive, after AchSwap's fee and yours.

## Next

- [Developer Dashboard](/developers/developer-dashboard): manage API keys, inspect Quoted vs Routed volume charts, and test endpoints in the Playground.
- [API reference](/developers/api-reference): every field, token addresses and decimals, and how fees are calculated.
- [Code examples](/developers/examples): a complete swap in TypeScript and Python.
- [Errors and limits](/developers/errors-and-limits): what each error means, when to retry, and rate limits.
- [System status](/help/status): live API, routing and on-chain `AchRouteExecutorV2` status at [status.achswap.app](https://status.achswap.app) (`GET /api/status`).
- [Changelog](/developers/changelog): API changes and the versioning policy.
- [Contract addresses](/technical/contract-addresses#swap-execution) and [network setup](/getting-started/network-setup): chain ID, RPC and the executor.
- [Gasless swaps](/technical/gasless) are not part of this API; they are an app feature with their own signing flow.

## Support

Questions, higher rate limits or a security report: **[support@achswap.app](mailto:support@achswap.app)**. Include the `requestId` from the response when you ask about a specific request.
