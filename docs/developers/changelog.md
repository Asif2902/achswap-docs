---
sidebar_position: 5
title: Changelog
description: Changes to the AchSwap Developer API and its documentation.
---

# Changelog

Changes to the [Developer API](/developers/developer-api) and to these developer docs, newest first.

## Versioning

The version is part of the API path (`/api/v1`).

AchSwap has not published a formal deprecation schedule. What you can rely on today:

- **Additive changes** (a new optional request field, a new response field) can ship within `v1`. Write your client to ignore response fields it doesn't know.
- **Breaking changes** (a removed or renamed field, a changed meaning) are recorded here.
- **Error codes** are the stable thing to branch on. Error messages may be reworded.
- **On-chain values are live.** The AchSwap fee is reported in every response (`fees.protocolBps`): read it from the response, don't hard-code it.

If you depend on the API in production, email [support@achswap.app](mailto:support@achswap.app) so you can be told about changes directly.

## API

### 2026-12-08: Live status page (`status.achswap.app`) and MCP server reliability

- **Independent status page:** Launched **[status.achswap.app](https://status.achswap.app)** and the read-only JSON feed `GET https://status.achswap.app/api/status`, hosted separately from AchSwap's trading servers. Monitors 8 components every 5 minutes across Core Trading (including live authenticated `POST /api/v1/quote` checks), Developer & AI (Developer API, Developer Portal, MCP server), and On-Chain & Ecosystem (`AchRouteExecutorV2`, `achswap.app`, `docs.achswap.app`), with retry and confirmation checks before declaring incidents.
- **Live on-chain contract transparency:** Reads `AchRouteExecutorV2` (`0xF69036De0e32566CfF7C79c29229D441cdE3e48E`) directly from Arc Mainnet RPC on every check cycle to surface the live `feeConfig()` rate, `paused()` state, active adapters, and any scheduled 48-hour timelocked updates (`pendingProtocolFeeBps`, `pendingProtocolFeeRecipient`, `pendingAdapters`, `pendingOwner`).
- **MCP server (`v0.7.1`) stability:** Eliminated synchronous SQLite event-loop pauses in the MCP market index (`SwapIndex`), added RPC fallback and DexScreener 429 backoff with on-chain index fallback in market research tools, and exposed `uptimeSec` on `/mcp/health`.

### 2026-12-03: 0% regular swap fee and AchSwap Developer Portal

- **0% protocol fee on regular & API swaps:** `AchRouteExecutorV2` now runs with `protocolFeeBps = 0` on regular and Developer API swaps (`fees.protocolBps: 0`, `fees.protocolAmount: "0"`). Gasless swaps in the web app carry a 0.12% AchSwap fee to cover relayer gas, and bridges remain 0.25%.
- **Self-service Developer Portal:** Create and manage a free API key (`60 calls/min`, 1 active key, live 30-day telemetry, partner fee tracking, and API playground) at [developer.achswap.app](https://developer.achswap.app).
- **New endpoints & higher concurrency:** Added `GET /api/v1/tokens` and `GET /api/v1/volume`, and raised per-key concurrency from 2 to **10 requests in flight** (scaling up to 20 for higher custom limits).

### 2026-10-20: new route executor

- `/swap` transactions now go to AchRouteExecutorV2 `0xF69036De0e32566CfF7C79c29229D441cdE3e48E`: `tx.to` and `approval.spender` changed. The same routes and output cost about 22% less gas. Request and response fields are unchanged.
- **Approve again:** an allowance given to the earlier AchRouteExecutor `0x1B844738455b8060D12839331b35893526E9d314` does not carry over. Use the `approval` object in each `/swap` response, as before.
- **Native USDC output:** both fees are now taken in whole 6-decimal units (`floor(gross / 10^12 × bps / 10000) × 10^12`). `fees` and `amountOut` in the response already reflect this.
- The `route` inside `tx.data` uses the executor's new packed encoding (see [swap execution](/technical/swap-execution#route-encoding)). Treat `tx.data` as opaque.

### 2026-10-02: v1 released

- `POST /api/v1/quote` and `POST /api/v1/swap` on Arc Mainnet (chain `5042`), exact input, AchSwap routes executed on AchRouteExecutor `0x1B844738455b8060D12839331b35893526E9d314`.
- API keys in `x-api-key` or `Authorization: Bearer`.
- Optional partner fee: `feeBps` (0 to 100) paid to `feeRecipient` in the output token, in the same transaction.
- `/swap` transactions are simulated from the sender before they are returned.

## Documentation

### 2026-12-08

- Added the [System status](/help/status) guide documenting **[status.achswap.app](https://status.achswap.app)**, the 8 monitored components, retry and confirmation thresholds, live `AchRouteExecutorV2` fee/adapter/48-hour timelock reads, and the `GET https://status.achswap.app/api/status` JSON feed.
- Added a **Status** link to the documentation footer and `llms.txt`, and cross-linked the status page from [Introduction](/introduction), [Troubleshooting](/help/troubleshooting), [Developer API](/developers/developer-api), [Errors and limits](/developers/errors-and-limits), [Fees](/technical/fee-structure), [Smart contracts](/technical/smart-contracts), and [Security](/technical/security).
- Clarified in [Fees](/technical/fee-structure) that the current **0% (0 bps)** protocol fee on regular and Developer API swaps is a promotional rate (not permanent) read live from `feeConfig()` on chain, with any increase subject to the 48-hour timelock.

### 2026-12-07

- Added the [Batch transactions (EIP-5792)](/achswap/batch-transactions) guide covering capability-gated 1-click atomic batching (`wallet_getCapabilities` → `wallet_sendCalls` → `wallet_getCallsStatus`) across regular swaps (AchSwap, KyberSwap, LI.FI, V2, V3, V4), V2/V3 add liquidity, V2 remove liquidity, V2 → V3 migration, and first-time Agent Wallet withdrawals, with automatic fail-closed fallback for standard EOAs and zero changes to Bridge or Gasless Permit2.
- Cross-linked batch transactions from [Swap tokens](/achswap/swap), [Wallet setup](/getting-started/wallet-setup), [Add liquidity](/achswap/add-liquidity), and [Remove liquidity](/achswap/remove-liquidity) (noting that V2 withdrawals also skip redundant LP approvals when allowance is already sufficient).
- **Developer Portal & platform polish:** Updated [developer.achswap.app](https://developer.achswap.app) to use standard `Authorization: Bearer` headers across the Playground and quick-start snippets, refined mobile header & API key cards, added custom favicons and OpenGraph link previews, and updated `robots.txt` so public landing pages are cleanly crawlable by search engines and AI assistants while `/dashboard` and `/api/` remain disallowed.

### 2026-12-06

- Added the [Developer Dashboard](/developers/developer-dashboard) guide covering Overview metrics, a rolling 90-day window (`1D`, `3D`, `7D`, `30D`, `90D`), separate **Quoted volume (USD)** and **Routed volume (USD)** charts, API key management, and the interactive Playground.
- Upgraded the [Analytics](/achswap/analytics) page and docs with a **Volume by routing source** breakdown (AchSwap, KyberSwap, LI.FI), Top traded tokens, Protocol insights, Today (UTC) live summary, and a **More → Analytics** navigation link.
- Refreshed [Arc Mainnet contract addresses](/technical/contract-addresses) (`AchRouteExecutorV2` live `feeConfig` version `3`) and updated [Bridge](/achswap/bridge) docs to reflect 65+ supported networks.
- Updated [API reference](/developers/api-reference) and [code examples](/developers/examples) (`GET /tokens`, `GET /volume`, self-service Developer Portal keys, and upgraded diagrams/code blocks), plus updated legal pages and link-preview metadata to reflect Quests & XP and current fees.

### 2026-12-03

- Updated fees across the docs to reflect **0%** AchSwap fee on regular swaps (AchSwap, KyberSwap, LI.FI and Developer API), **0.12%** on gasless swaps, and **0.25%** on bridges.
- Updated [Developer API](/developers/developer-api), [API reference](/developers/api-reference), and [errors and limits](/developers/errors-and-limits) for the [AchSwap Developer Portal](https://developer.achswap.app), `GET /tokens`, `GET /volume`, and 10 in-flight requests per key.

### 2026-10-20

- AchSwap routes execute on AchRouteExecutorV2; every AchSwap contract is source-verified (see [contract addresses](/technical/contract-addresses)).
- The Quests page, the pool page and the new Analytics page are live; their status notes are removed.
- [Gasless swaps](/achswap/gasless): only a swap that qualifies is gasless; any other swap goes through normally and you pay the gas, with no Permit2 request.
- [Verification](/technical/routing-engine#verification): the quote shown is what the simulated transaction paid, including when it pays up to 0.01% less than the router's estimate.

### 2026-10-10

- New pages: [API reference](/developers/api-reference), [code examples](/developers/examples), [errors and limits](/developers/errors-and-limits), this changelog.
- Request lifecycle and integration flow diagrams.
- Corrected: the swap page's tie margin between providers (see [smart routing](/achswap/smart-routing#how-the-best-route-is-chosen)).

### 2026-10-02

- First public Developer API page.
