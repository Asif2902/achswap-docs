---
sidebar_position: 8
description: Definitions of the terms used across the AchSwap documentation, from adapters and allowances to ticks, TVL and XP.
---

# Glossary

**Adapter:** A contract that the route executor calls to trade on one family of pools. Each adapter has an immutable numeric ID (Arc `AchRouteExecutorV3`: `2, 3, 4, 5, 6, 8`; Base `AchRouteExecutorBase`: 23 adapters `2, 3, 4, 6, 8–26`), and its factory/fee configuration is fixed at deployment. See [swap execution](/technical/swap-execution#adapters).

**Basename (`*.base.eth`):** A Base Mainnet human-readable wallet identity resolved via Base's L2Resolver (`0xC6d5…3BCD`) using ENSIP-19 reverse lookup and mandatory forward-address verification. Displayed automatically in AchSwap on Base and across Quests when no custom AchSwap `@username` is set.

**Ask / bid:** On a pool page's depth chart and order book, asks are what the pool sells as the price rises (you buying the base token), and bids are what it buys as the price falls (you selling it). A pool has no real orders; both come from its liquidity curve. See [pools](/achswap/pools#charts).

**Agent wallet:** A smart account owned by your wallet that an AI assistant trades from in Automatic mode, within the permissions you signed. See [Automatic mode](/ai/automatic-mode).

**Allowance:** An ERC-20 holder's permission for a spender to transfer up to an approved amount.

**AMM:** Automated market maker: a pool contract that prices swaps against the liquidity supplied to it.

**Automatic mode:** A way to connect an AI assistant in which it trades from your agent wallet without asking each time, within limits you sign. The other way is Manual mode, where you approve each transaction. See [AI assistants](/ai/ai-assistants).

**Branch:** One independent path from the input token to the output token within a route. A route can split its input across up to eight branches.

**Chain ID:** The network identifier. Arc Mainnet uses `5042`; Base Mainnet uses `8453`.

**DAG route (`v4`):** A topological directed acyclic graph route supported by `AchRouteExecutorV3` and `AchRouteExecutorBase` (up to 16 tokens and 48 steps) that lets split paths merge at shared intermediate tokens without redundant downstream hops.

**Concentrated liquidity:** V3-style liquidity restricted to a chosen price range.

**Depth:** How much of a token a pool can trade before its price moves by a given amount. A deeper pool absorbs larger trades with less price impact.

**Exact input / exact output:** For exact input, you fix the amount you pay. For exact output, you fix the amount you receive, and the input is computed.

**Fee configuration version:** A counter on the route executor that increases with every fee or fee-recipient change. Each swap carries the version it was quoted under and reverts if the version has changed.

**Fee APR:** A pool's trading fees from the last 24 hours, annualised and divided by its TVL. A rough guide to recent earnings, not a forecast.

**Fee tier:** A V3 pool's swap fee rate. Pools for the same pair can have different tiers.

**Gas:** The network fee for executing a transaction — paid in native USDC on Arc Mainnet (`5042`) and native ETH (L2 execution + OP-Stack L1 data fee) on Base Mainnet (`8453`), or covered by AchSwap's relayer in [gasless mode](/achswap/gasless) (see [gasless fees](/technical/fee-structure#dynamic-gasless-fees)).

**GM:** The daily check-in on the Quests page: 1 XP per UTC day, and 20 more on every 30th day in a row. See [how to earn XP](/quests/earning-xp#daily-gm).

**Hook:** A contract attached to a Uniswap V4 pool that runs code during swaps or liquidity changes.

**Impermanent loss:** How much a liquidity position's value changes compared with simply holding its original tokens, caused by price movement.

**LP token:** A fungible token representing a share of an AchSwap V2 pool.

**In range / out of range:** Whether the current price is inside a V3 position's price range. Only an in-range position earns fees.

**MCP:** Model Context Protocol, the standard AI apps use to connect to services like AchSwap at `https://trade.achswap.app/mcp`. See [AI assistants](/ai/ai-assistants).

**Minimum received:** The least output a swap will accept under its slippage setting. The swap reverts below it.

**Net output:** What you receive after every fee: the pool fees and the AchSwap or integrator fee.

**NFT position:** The nonfungible ownership record for an AchSwap V3 liquidity position.

**Partner fee:** An optional fee of up to 1% that an integrator calling the route executor directly can add for themselves.

**Permit2:** The canonical Uniswap contract that verifies signed token permissions. Gasless swaps use it.

**Price impact:** How much less the route pays than market reference prices, before the AchSwap fee: the trade's effect on the price plus pool and hook fees. Negative when the route pays more than the reference. It is distinct from slippage tolerance.

**Relayer:** An allowlisted wallet that submits [gasless swaps](/achswap/gasless) (covering network gas; see [gasless fees](/technical/fee-structure#dynamic-gasless-fees)). In Automatic mode, AchSwap's relayer sends the agent wallet's transactions and takes their gas back from it.

**Route:** The sequence of pools and tokens a swap trades through, including any splits.

**Spread:** The gap between the best price to buy and the best price to sell at a tiny size. For an AMM pool it's about one fee each way.

**Slippage tolerance:** How far below the quote the output may fall before the swap reverts.

**Step:** One swap within a branch: an adapter id, the token it outputs, and the data that identifies the pool.

**TVL:** Total value locked: the value of the tokens a pool holds, at current market prices.

**Tick:** A discrete V3 price boundary used to define a position's range.

**Timelock:** A mandatory delay before a contract change takes effect. On the route executor, adding an adapter, raising the fee and changing the fee recipient each wait two days.

**Virtuals launch curve:** The bonding curve a Virtuals launch token trades on against VIRTUAL before it graduates to a Uniswap V2 pair. AchSwap's router can trade on it.

**Volume:** The value of swaps over a period, in USD at the time of each trade.

**XP:** Points for using AchSwap, shown on the Quests page. They set your level (1 to 20) and your leaderboard rank. See [Quests and XP](/quests/overview).
