---
sidebar_position: 1
slug: /
title: "AchSwap: DEX aggregator on Arc & Base"
sidebar_label: Introduction
description: AchSwap is a multi-chain DEX aggregator on Arc Mainnet (5042) and Base Mainnet (8453). It compares its own indexed routers with KyberSwap and LI.FI, offers zero-approval gasless swaps, non-custodial limit orders, V2/V3 liquidity on Arc, a LI.FI bridge, AI assistant access, and a Developer API.
---

# AchSwap

AchSwap is a **multi-chain DEX aggregator on Arc Mainnet (`5042`) and Base Mainnet (`8453`)**. For every swap it compares its own indexed router — which reads pools across every supported DEX on that chain and simulates every candidate on chain — with the KyberSwap and LI.FI aggregators, and routes through whichever path is expected to leave you the most after fees and gas. It also offers zero-approval gasless swaps and non-custodial limit orders on both chains, V2 and V3 liquidity pools on Arc, a cross-chain XP program, a bridge powered by LI.FI, AI assistant integration (MCP + Agent Wallets), and a Developer API. You keep full custody the whole time: every action is a transaction or off-chain signature from your own wallet, or, in Automatic mode, executed strictly within the on-chain permissions your wallet signed.

## What you can do

| | | Status |
| --- | --- | --- |
| [Swap](/achswap/swap) | Trade tokens on **Arc Mainnet (`5042`)** and **Base Mainnet (`8453`)** at **0% AchSwap fee**, comparing AchSwap's indexed routers against KyberSwap and LI.FI. | Live (Arc & Base) |
| [Gasless swaps](/achswap/gasless) | Pay with `USDC`, `EURC`, or `cirBTC` on Arc — or `USDC`, `EURC`, or `cbBTC` on Base — with **zero approval transactions** (exact-amount EIP-2612 + Permit2 on `AchSponsoredExecutorV5` & `AchSponsoredExecutorBaseV5`) and a [dynamic execution fee](/technical/fee-structure#dynamic-gasless-fees). | Live (Arc & Base) |
| [Limit orders](/achswap/limit-orders) | Non-custodial, zero-lockup limit orders with partial fills, optional [take profit and stop loss](/achswap/limit-orders#take-profit-and-stop-loss) (being rolled out), `$0` placement gas, **0.01%** fill fee (`0%`–`0.50%` governed cap), and 0-second permissionless keeper settlement on audited 1inch Limit Order Protocol v4.3.5. | Live (Arc & Base) |
| [Liquidity](/achswap/add-liquidity) | Deposit into AchSwap V2 or V3 pools and earn trading fees. | Live (Arc) |
| [Bridge](/achswap/bridge) | Move tokens between Arc, Base, and 65+ chains, Solana included. | Live, through LI.FI (external) |
| [Explore](/achswap/explore) | Browse and search Arc and Base tokens by price, volume, and liquidity, with on-chain Multicall3 `decimals()` verification and multi-source logo enrichment. | Live (Arc & Base) |
| [AI assistants & Agent Wallet](/ai/ai-assistants) | Use AchSwap from Claude, ChatGPT, or Cursor: approve each transaction manually, or trade from an agent wallet within your signed permissions and V2 risk policies on Arc and Base (incl. Arc ↔ Base agent-wallet bridging). | Live (Arc & Base) |
| [Developer API & Portal](/developers/developer-api) | Verified Arc quotes and ready-to-sign `AchRouteExecutorV3` transactions for your own app at [developer.achswap.app](https://developer.achswap.app). | Live (Arc) · **Base on hold** |
| [Quests and XP](/quests/overview) | Earn XP across Arc and Base swaps (regular & gasless), bridges, and Arc liquidity; levels, Basenames (`*.base.eth`), and leaderboard. | Live (Arc & Base) |
| [Pools](/achswap/pools) | A page per Arc pool: price history, volume, liquidity, depth, and trades. | Live (Arc) |
| [Analytics](/achswap/analytics) | Verified swap and bridge volume through AchSwap across Arc and Base, day by day. | Live (Arc & Base) |
| [System status](/help/status) | Live availability for trading, APIs, MCP, and on-chain executor fee and timelock state at [status.achswap.app](https://status.achswap.app). | Live |

AchSwap's own V4 liquidity contracts are not deployed on Arc or Base; AchSwap routes through Uniswap V4 pools instead.

## How a swap finds its price

AchSwap runs dedicated indexed routers for Arc and Base. Each router reads supported pools directly from chain state, evaluates direct paths, multi-hop routes, linear splits (`v3`), and merged topological DAGs (`v4`), refreshes competitive pools at the exact quoting block before finalizing large trades, and simulates the finished `execute()` transaction on chain before showing the quote. KyberSwap and LI.FI are queried in parallel, and the route with the highest expected net delivery after fees and gas wins.

- **Arc Mainnet (`AchRouteExecutorV3`, 6 consolidated adapters):** Uniswap V2/V3/V4 (incl. hooked pools), AchSwap V2/V3, Synthra V3 (two factories), UnitFlow V3, Slipstream (Aero CL all 3 factories, Archery, Topaz), PancakeSwap Infinity CL, Lunya, DyorSwap, Architex, SushiSwap V3, Bugle, FlutchPad, and Virtuals launch curves.
- **Base Mainnet (`AchRouteExecutorBase`, 23 adapters, 88 verified sources):** Aerodrome Slipstream & V2, Uniswap V2/V3/V4, PancakeSwap V2/V3/Infinity CL & Bin, Curve (5 factories), Fluid DEX T1, Balancer V2/V3 & Frontier, WOOFi V2.2, DODO V2, Maverick V2, Sky/Spark PSM3, Algebra Integral/V1.9, 12 ERC-4626 vaults, Virtuals Bonding, Metric Prop-AMM, Oracle Prop-AMMs, iZiSwap, EulerSwap V2, Liquidity Book, `MantaAMMV2`, `Syntropia`, and more.

Native AchSwap routes settle in one atomic transaction at **0% AchSwap fee** on regular and Developer API swaps. Gasless swaps use either a fixed fee or AchSwap's [self-funding dynamic fee curve](/technical/fee-structure#dynamic-gasless-fees) (tapering down to **0.02%** on large trades while enabling minimums down to **$1.00**), and LI.FI bridges carry **0.25%**. See [smart routing](/achswap/smart-routing) and [fees](/technical/fee-structure).

## Multi-chain status & roadmap

- **Arc Mainnet (`5042`) — Full Suite Live:** Swaps (`AchRouteExecutorV3`), zero-approval Gasless V5 (`AchSponsoredExecutorV5`), non-custodial Limit Orders (`AchLimitOrderProtocol` + `AchFeeTakerV2`), V2/V3 liquidity, Quests & XP, AI MCP + Agent Wallet, and Developer API & Portal (`/api/v1`).
- **Base Mainnet (`8453`) — Swaps, Gasless V5, Limit Orders, Agent Wallet V2, Basenames & XP Live:** Native swap aggregation across 88 verified Base DEX sources via `AchRouteExecutorBase` (23 adapters), KyberSwap, and LI.FI at 0% regular fee; zero-approval Gasless V5 (`AchSponsoredExecutorBaseV5`) for `USDC`, `EURC`, and `cbBTC`; non-custodial Limit Orders on canonical 1inch LOP v4.3.5 + `AchFeeTakerV2`; [Automatic mode & Agent Wallet V2](/ai/automatic-mode) (Base swaps with `WETH9` wrap/unwrap, Arc ↔ Base agent-wallet-only bridging, and signed V2 risk controls); verified `*.base.eth` Basenames; and combined Arc + Base swap XP. (All 40/40 live contracts across Arc and Base are source-verified on ArcScan, BaseScan, and Sourcify.)
- **Developer Portal & API on Base — On hold:** Expanding the [Developer Portal](https://developer.achswap.app) and `/api/v1` to Base Mainnet is a long-running process and is currently **on hold** until AchSwap completes onboarding and gains full access across all Base liquidity pools (including permissioned and private liquidity pools). The Arc Mainnet Developer API and Developer Portal remain live and unaffected.

## Gas currencies (Arc vs. Base)

- **Arc Mainnet (`5042`):** Gas is paid in **USDC** from the same balance you trade (`0x3600…0000` 6-decimal ERC-20 and 18-decimal native currency are two views of one balance). Native USDC swaps through `AchRouteExecutorV3` need no approval.
- **Base Mainnet (`8453`):** Gas is paid in **ETH** (L2 execution + OP-Stack L1 data fee). Native ETH swaps through `AchRouteExecutorBase` wrap/unwrap `WETH9` automatically with no approval.

On either chain, turning on [Gasless swaps](/achswap/gasless) lets you trade eligible EIP-2612 tokens with **zero approval transactions and no native gas token required** (see [gasless fees](/technical/fee-structure#dynamic-gasless-fees)).

## Where to start

1. [Set up your wallet](/getting-started/wallet-setup) and [add Arc or Base](/getting-started/network-setup).
2. Follow the [quick start](/getting-started/quick-start) for your first swap.
3. Read [add liquidity](/achswap/add-liquidity) before depositing into an Arc pool.

Building on AchSwap? Start with the [Developer API](/developers/developer-api). Every verified contract address is in the [contract reference](/technical/contract-addresses).

**For AI agents & offline reading:** Download the complete documentation as a single auto-generated Markdown file ([achswap-docs.md](https://docs.achswap.app/achswap-docs.md)) — regenerated automatically on every deploy — or use the page index at [llms.txt](https://docs.achswap.app/llms.txt).
