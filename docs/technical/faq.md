---
sidebar_position: 7
description: "Answers to common questions about AchSwap on Arc (5042) and Base (8453): routing, quotes, fees, zero-approval gasless swaps, Basenames, verified contracts, bridging, liquidity, and XP."
---

# Frequently asked questions

For step-by-step help with a failed swap, approval, gasless swap, bridge, liquidity position or missing XP, see [troubleshooting](/help/troubleshooting).

### Which networks does this documentation cover?

**Arc Mainnet** (chain ID **5042**) and **Base Mainnet** (chain ID **8453**). Regular swaps, zero-approval Gasless V5 swaps, non-custodial Limit Orders, Agent Wallet V2 (Automatic mode + Arc ↔ Base agent-wallet bridging), Explore, Analytics, Bridging, and swap XP are supported on both chains; V2/V3 liquidity pools, Daily GM, and the Developer API (`/api/v1`) are live on Arc (Base Developer API is on hold pending full Base pool onboarding). See [network setup](/getting-started/network-setup).

### Why does USDC appear as both native and ERC-20?

Arc exposes the same balance in two forms: an 18-decimal gas currency, and a 6-decimal ERC-20 at `0x3600000000000000000000000000000000000000`. Pools and ordinary router calls use the ERC-20 form. AchSwap routes accept either, so you can pay USDC straight from your balance without an approval. See [network setup](/getting-started/network-setup).

### Which DEXs does AchSwap route through?

- **Arc Mainnet (`AchRouteExecutorV3`, 6 consolidated adapters):** Uniswap V2/V3/V4 (including hooked pools), AchSwap V2/V3, Synthra V3 (two factories), UnitFlow V3, Slipstream (Aero CL all 3 factories, Archery, Topaz), PancakeSwap Infinity CL, Lunya, DyorSwap, Architex, SushiSwap V3, Bugle, FlutchPad, and Virtuals launch curves.
- **Base Mainnet (`AchRouteExecutorBase`, 23 adapters, 88 verified sources):** Aerodrome Slipstream & V2, Uniswap V2/V3/V4, PancakeSwap V2/V3/Infinity CL & Bin, Curve (5 factories), Fluid DEX T1, Balancer V2/V3 & Frontier, WOOFi V2.2, DODO V2, Maverick V2, Sky/Spark PSM3, Algebra Integral/V1.9, 12 ERC-4626 vaults, Virtuals Bonding, Metric Prop-AMM, Oracle Prop-AMMs, iZiSwap, EulerSwap V2, Liquidity Book, `MantaAMMV2`, `Syntropia`, and more.

A pool still needs usable liquidity for your pair. See [smart routing](/achswap/smart-routing) and the [contract reference](/technical/contract-addresses).

### Why did my quote change?

Pool reserves, active liquidity and the routes that providers return all change over time. A refresh can find a better path or lose an earlier one. Review the current output and route before signing.

### Can I trust the quoted amount?

An AchSwap quote is shown only after its exact transaction has been simulated against the live contracts and produced the quoted amount to the unit. If pools move before your transaction is mined, you receive the new amount, or the transaction reverts if that falls below your minimum. See [routing engine](/technical/routing-engine#verification).

### Why is AchSwap's route best when another provider quotes more?

The app compares what each route is expected to deliver, not the headline numbers. Each route's network cost is taken off its quote: gas on Arc is paid in USDC from your wallet, so a route that needs more gas leaves you with less. KyberSwap's quote also loses the 0.12 bp its transactions were measured to deliver below it. On small trades the gas difference often decides. The percentage next to each other provider shows how far behind it is after these adjustments. See [how the best route is chosen](/achswap/smart-routing#how-the-best-route-is-chosen).

### What does Fee APR on a pool page mean?

Fee APR is the pool's trading fees from the last 24 hours, multiplied by 365 and divided by the pool's current TVL. It shows what liquidity has earned recently, not what it will earn: one busy day makes it high, a quiet day low. It also leaves out price movement between the two tokens, which can outweigh fees. See [pools](/achswap/pools#stats).

### My V3 position doesn't show up. How do I find it?

Make sure the wallet that created it is connected. If it still doesn't appear, open **My Positions** and use **Import Position by Token ID** with the position's NFT ID, which you can find in the transaction that created it. See [remove liquidity](/achswap/remove-liquidity#find-your-positions).

### Why don't the Analytics figures match a pool's volume?

They count different things. A pool page counts every swap through that pool, including trades routed into it from other apps. The Analytics page counts trades made through AchSwap, across every pool and provider they used. See [analytics](/achswap/analytics#how-this-differs-from-pool-figures).

### Why does AchSwap not route my token?

The route executor requires every transfer to move exactly the requested amount. Tokens with transfer taxes, rebasing balances or transfer restrictions cannot meet that rule, so AchSwap does not route them. KyberSwap or LI.FI may still offer a quote.

### What is the AchSwap fee, and where does it go?

Regular swaps charge **0%** AchSwap fee on both Arc and Base (across AchSwap, KyberSwap, LI.FI, and the Arc Developer API). Gasless swaps use a [dynamic execution fee](/technical/fee-structure#dynamic-gasless-fees) (supporting minimums down to **$1.00** and tapering down to **0.02%** / `~$20` on `$100,000` for large trades, or a configured flat rate: **0.12%** default on Arc, **0.05%** default on Base). Limit orders carry **0.01%** on fill (`AchFeeTakerV2`, governed `0%`–`0.50%` cap), and bridges carry **0.25%**. When a fee applies on an AchSwap route, it is collected once from final output and sent directly to the AchSwap treasury Safe in the same transaction. See [fees](/technical/fee-structure).

### How does exact output work?

When you enter the amount to receive, AchSwap's router finds the smallest input that reaches it. The swap then spends that input plus your slippage tolerance and guarantees at least the requested amount. If the price holds, you receive slightly more. Only AchSwap's router offers exact output. See [exact output](/technical/routing-engine#exact-output).

### Does AchSwap have gasless swaps on Arc and Base?

Yes — on both **Arc Mainnet** (`AchSponsoredExecutorV5`, inputs: `USDC`, `EURC`, `cirBTC`) and **Base Mainnet** (`AchSponsoredExecutorBaseV5`, inputs: `USDC`, `EURC`, `cbBTC`, including gasless swaps straight into native ETH). Gasless V5 requires **zero approval transactions**, **no native gas token** in your wallet, and leaves **zero standing Permit2 allowance** after the swap: you sign an exact-amount EIP-2612 permit and a Permit2 witness off chain, and an allowlisted relayer submits the swap. See [gasless swaps](/achswap/gasless) and [gasless fees](/technical/fee-structure#dynamic-gasless-fees).

### Are the contracts verified?

Yes. All **40 / 40 live contracts** across Arc Mainnet (`AchRouteExecutorV3`, 6 adapters, `AchSponsoredExecutorV5`, `AchLimitOrderProtocol`, `AchFeeTakerV2`, `AchStopPrice`, `AchLimitFiller` — 12 contracts) and Base Mainnet (`AchRouteExecutorBase`, 23 adapters, `AchSponsoredExecutorBaseV5`, `AchFeeTakerV2`, `AchStopPrice`, `AchLimitFiller` — 28 contracts) — plus earlier Arc contracts — are source-verified on Etherscan V2 ([ArcScan](https://arc.etherscan.io) & [BaseScan](https://basescan.org)) and **Sourcify**. Source verification is not an audit: see [security](/technical/security#audit-and-verification-status) and [contract addresses](/technical/contract-addresses).

### Can I set a take profit or a stop loss?

Yes, on limit orders that buy or sell a coin for USDC, on Arc and Base. It is being rolled out coin by coin. A stop loss follows Chainlink's price and works for the [supported coins](/achswap/limit-orders#supported-coins). It is not a guaranteed price: in a very fast fall it can sell lower, and below your lowest price it waits. See [take profit and stop loss](/achswap/limit-orders#take-profit-and-stop-loss).

### Does AchSwap have V4 liquidity on Arc Mainnet?

AchSwap's own V4 liquidity contracts are not deployed on Arc Mainnet. AchSwap routes through Uniswap V4 pools, which belong to Uniswap.

### Can I bridge to and from Arc?

Yes. The Bridge uses LI.FI, which routes to and from Arc through several bridges. A route has to exist for the exact chains, tokens and amount: if none appears, try another amount or token. Same-chain Arc swaps are separate.

### Why did my transaction revert?

Common causes:

- the price moved below your minimum output;
- the deadline expired;
- the balance or allowance was too low;
- liquidity was insufficient.

Refresh the quote and inspect the wallet transaction before you raise slippage.

### How do I earn XP?

Swap on Arc or Base (both regular and gasless swaps count automatically on the same daily doubling ladder), bridge via the LI.FI widget, provide liquidity in eligible Arc pools (`USDC/EURC`, `USDC/Circle BTC`, `USDC/Gold`, `USDC/WETH`), say GM daily on Arc, complete tasks, and invite friends. Task and GM XP is added at once; swaps, bridges, and liquidity settle daily after 00:00 UTC. There is nothing to claim, and XP is not a token. See [Quests and XP](/quests/overview) and [how to earn XP](/quests/earning-xp).

### Is there an API for developers?

Yes: the [Developer API](/developers/developer-api) returns AchSwap quotes and ready-to-sign swap transactions on Arc, with an optional partner fee for your application. Create a free API key (`60 calls/min`) in the [AchSwap Developer Portal](https://developer.achswap.app), or email [support@achswap.app](mailto:support@achswap.app) for higher rate limits.

### Can I use AchSwap from an AI assistant?

Yes. Add `https://trade.achswap.app/mcp` as a custom connector in Claude, ChatGPT, Cursor or another AI app that supports MCP, and sign in with your wallet. In Manual mode you approve every transaction in your wallet; in Automatic mode it trades from your agent wallet within limits you sign. See [AI assistants](/ai/ai-assistants).

### Can an AI assistant in Automatic mode take my funds?

It can only trade from your agent wallet, which holds only what you deposit. On both Arc and Base, the chain restricts funds strictly to AchSwap's allowlisted contracts, back to your own agent wallet (including Arc ↔ Base bridges and refunds), LI.FI bridge fee wallets, and at most 1 USDC a day per chain of gas. Prices, session limits, and V2 risk policies (custom allowlists, per-token caps, daily loss, portfolio allocation, step-up approvals, and emergency pause) are checked by AchSwap's servers, not the chain, so deposit only what you want the assistant to trade. You can pause with zero gas, withdraw, stop an AI app, or revoke everything on chain at any time. See [Automatic mode](/ai/automatic-mode#what-protects-your-funds).

### How do I contact AchSwap?

Email [support@achswap.app](mailto:support@achswap.app), or reach us on [X](https://x.com/AchProtocol) and [Telegram](https://t.me/AchProtocol).
