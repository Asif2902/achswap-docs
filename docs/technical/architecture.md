---
sidebar_position: 0
title: Architecture
description: How a swap request moves through AchSwap, from quote to on-chain execution.
---

# Architecture

AchSwap is a multi-chain DEX aggregator on **Arc Mainnet (`5042`)** and **Base Mainnet (`8453`)**: it finds a price for your trade across every source it can reach, then hands your wallet a transaction (or zero-approval gasless signature) to execute it. Finding the price happens **off chain**, on AchSwap's servers and the providers it asks. Executing it happens **on chain**, in a transaction your wallet signs and sends. No AchSwap server ever holds your tokens or your keys.

## A swap request, end to end

```mermaid
flowchart TD
  subgraph offchain["Off chain: finding a price"]
    U["AchSwap app<br/>or your integration"] --> API["AchSwap API"]
    API --> R["AchSwap routers<br/>Arc + Base indexed pool state,<br/>route search, eth_call simulation"]
    API --> K["KyberSwap API<br/>(external)"]
    API --> L["LI.FI API<br/>(external)"]
    R --> C{"Compare expected delivery:<br/>quote − gas, KyberSwap − 0.12 bp"}
    K --> C
    L --> C
    C --> B["Build the chosen route's transaction"]
  end
  subgraph onchain["On chain: Arc (5042) & Base (8453)"]
    W["Your wallet signs"] --> X{"Which route?"}
    X -->|AchSwap| E["AchRouteExecutorV3 (Arc)<br/>AchRouteExecutorBase (Base)<br/>+ adapters → pools"]
    X -->|KyberSwap| KR["KyberSwap router"]
    X -->|LI.FI| LD["LI.FI diamond"]
  end
  B --> W
```

The partner [Developer API](/developers/developer-api) uses the left-hand path with AchSwap's Arc router only: it returns `AchRouteExecutorV3` transactions and does not include KyberSwap or LI.FI routes.

## The pieces

| Component | Where it runs | What it does |
| --- | --- | --- |
| **AchSwap app** | Your browser | Collects the trade, shows quotes and the route, resolves verified Basenames (`*.base.eth`) on Base, checks allowances, asks your wallet to sign. |
| **AchSwap API** | AchSwap servers | Takes quote and build requests, validates them, applies rate limits, and configures KyberSwap and LI.FI requests (**0%** AchSwap fee on regular swaps; [dynamic gasless fee](/technical/fee-structure#dynamic-gasless-fees) or configured flat rate on Arc and Base gasless swaps). Identical quotes requested within a few seconds share one result. |
| **AchSwap routers** | AchSwap servers | Keep the state of every supported pool on Arc and Base in memory, updated block by block. Search direct, multi-hop and split routes, price them with each pool's exact integer maths, and simulate the finished route as an `eth_call` before returning it. See [routing engine](/technical/routing-engine). |
| **Dynamic pricing engine** | AchSwap servers | 4-layer live USD valuation for gasless floors, analytics, volume, and XP (`ETH`, `BTC`, `EUR`, `GOLD`): local Base/Arc router `/reference` → cached Explore snapshot → batched DeFiLlama Coins API → 24-hour bounded SQLite last-known-good store. Verified non-yield USD stables remain $1.00; volatile assets carry zero hardcoded fallbacks and fail closed if all feeds fail. |
| **Basenames resolver** | AchSwap servers | Resolves `*.base.eth` via Base's L2Resolver (`0xC6d5…3BCD`) using ENSIP-19 reverse records (`.80002105.reverse`) with mandatory forward-address verification (`addr(node) == wallet`) and strict `https://` avatar sanitization, batched over Multicall3. |
| **KyberSwap and LI.FI** | External services | Independent aggregators. AchSwap asks them for exact-input quotes and uses their transactions as they build them. |
| **Route comparison** | The swap page | Ranks the providers' quotes by what each is expected to deliver after gas. See [how the best route is chosen](/achswap/smart-routing#how-the-best-route-is-chosen). |
| **Gasless relay** | AchSwap servers | For [gasless swaps](/technical/gasless) on Arc and Base: verifies signatures off chain, computes dynamic gasless fees from live sampled relayer gas (with Arc `eth_feeHistory` smart-tip optimization), enforces gas-aware USD floors and overrun caps, simulates, and submits with per-chain nonce isolation. |
| **Route executors** | Arc & Base | `AchRouteExecutorV3` (Arc) and `AchRouteExecutorBase` (Base) execute routes atomically through [execution adapters](/technical/swap-execution#adapters), apply the live protocol fee (0% on regular swaps), and enforce your minimum. |
| **Gasless executors** | Arc & Base | `AchSponsoredExecutorV5` (Arc) and `AchSponsoredExecutorBaseV5` (Base) execute zero-approval EIP-2612 + Permit2 swaps leaving `allowance == 0`. |
| **Limit orders** | Arc & Base + public orderbook | Non-custodial, zero-lockup limit orders on verbatim audited 1inch LOP v4.3.5 (`AchLimitOrderProtocol` `0x00000000889E…2aeB` on Arc; canonical `0x1111…2A65` on Base) with cross-chain `AchFeeTakerV2` (`0x00000000c937…2407`, `0.01%` initial fee, `0%`–`0.50%` governed cap + `0s` open public keeper fills), `AchStopPrice` (`0x000000000db0…9a6a`, Chainlink prices for take profit and stop loss) and stateless fallback helper `AchLimitFiller`. See [limit orders](/technical/limit-orders). |

## Off chain versus on chain

What you can rely on is decided on chain:

- **Your minimum is enforced on chain.** Every route, whoever built it, carries a minimum output. If the pools have moved and the output would be smaller, the transaction reverts and you keep your input.
- **Quotes are estimates.** A quote describes the state at one moment. AchSwap's router simulates its own routes against that state, so its quote is exact for that block. KyberSwap's and LI.FI's quotes come from their own models.
- **Simulation is a check, not a guarantee.** A transaction that simulated correctly can still revert if the state changes before it is mined, for example because another trade moved the price.

Next: [swap lifecycle](/achswap/swap#what-happens-when-you-swap) for the user's view, [smart contracts](/technical/smart-contracts) for what runs on chain, and [security](/technical/security) for trust assumptions.
