---
sidebar_position: 1
title: Swap tokens on Arc & Base
sidebar_label: Swap tokens
description: "How swaps work on AchSwap across Arc Mainnet (5042) and Base Mainnet (8453): three-provider quotes, approvals, settings, slippage, price impact warnings, and swap execution."
---

# Swap tokens

1. Open [trade.achswap.app](https://trade.achswap.app) and connect your wallet on **Arc Mainnet (`5042`)** or **Base Mainnet (`8453`)** ([network setup](/getting-started/network-setup)).
2. Choose your input and output tokens, and enter an amount.
3. Review the estimated output, minimum received, price impact, AchSwap fee (`0%` on regular swaps), and route before confirming.

Your wallet may ask for an ERC-20 approval for the route's spender on regular swaps. Keep a little **USDC on Arc** or **ETH on Base** for gas — or enable [gasless mode](/achswap/gasless) to trade eligible tokens with zero approval transactions (network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee).

Every quote compares three providers in parallel: AchSwap's indexed router, **KyberSwap**, and **LI.FI**. The app displays the route expected to deliver the most tokens after fees and network gas: see [how the best route is chosen](/achswap/smart-routing#how-the-best-route-is-chosen). The DEXs AchSwap's routers cover on Arc and Base are listed under [liquidity sources](/achswap/smart-routing#liquidity-sources).

Only pools with usable liquidity contribute. KyberSwap and LI.FI are independent, third-party routing providers. Because pool states update every block, the winning provider can change on refresh.

## What happens when you swap

```mermaid
sequenceDiagram
  actor You
  participant App as App
  participant API as AchSwap API
  participant W as Wallet
  participant Chain as Arc / Base
  You->>App: Tokens and amount
  App->>API: Get quotes
  Note over API: AchSwap router, KyberSwap, LI.FI
  API-->>App: Quotes
  App->>App: Rank by delivery after gas
  App-->>You: Best route, minimum, cost
  You->>App: Confirm
  App->>Chain: Read allowance
  opt Allowance too low (regular swap)
    App->>W: Approval request
    W->>Chain: approve
  end
  App->>API: Build transaction
  API-->>App: Transaction
  App->>W: Sign request
  W->>Chain: Send
  Note over Chain: Execute route, enforce minimum
  Chain-->>App: Receipt
  App-->>You: Done
```

Two things are worth knowing about this flow:

- **Nothing is sent until you confirm in your wallet.** Quotes and transaction building happen off chain. The approval (if needed) and the swap are the only transactions, and you sign both.
- **The contract depends on the winning provider and chain.** An AchSwap route executes on `AchRouteExecutorV3` (Arc) or `AchRouteExecutorBase` (Base); a KyberSwap or LI.FI route executes on that provider's contract. Each spender requires its own ERC-20 approval. See [architecture](/technical/architecture).

With [gasless mode](/achswap/gasless) enabled on Arc or Base, you sign off chain (zero approval transactions, no native gas token required) and an allowlisted relayer submits the swap — network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee. On EIP-5792-capable wallets, regular approvals and swaps bundle into one confirmation automatically — see [batch transactions](/achswap/batch-transactions).

## Native currencies (USDC on Arc, ETH on Base)

- **Arc Mainnet (`5042`):** USDC is both the gas currency and an ERC-20 token (`0x3600…0000`). Native USDC swaps through `AchRouteExecutorV3` take USDC directly from your balance with no approval transaction.
- **Base Mainnet (`8453`):** ETH is the gas currency. Native ETH swaps through `AchRouteExecutorBase` wrap/unwrap `WETH9` automatically with no approval transaction, and you can also wrap or unwrap `ETH ↔ WETH` directly in the swap UI at 1:1 with 0% fee.

## Exact output

Enter an amount in the **To** field to set how much you want to receive. Only AchSwap's routers quote exact output; KyberSwap and LI.FI only quote exact input. The swap spends the quoted input plus your slippage tolerance and guarantees at least your target amount on chain. If the price holds, you receive slightly more. See [exact output](/technical/routing-engine#exact-output).

## Route details

Next to the exchange rate, logos show the winning provider and every DEX protocol the route uses. Open **Trade details** for the exchange rate, price impact, minimum received, slippage, AchSwap fee, and network cost. Turn on **Detailed route** in your account menu to inspect the route as text or as an interactive map, alongside each provider's net delivery after gas. These display settings never affect your quote. See [route details](/achswap/smart-routing#route-details).

When you confirm a swap, **Show more** repeats the route and estimated gas cost.

## Settings

Open the gear icon to change:

| Setting | Default | What it does |
| --- | --- | --- |
| Slippage tolerance | 0.5% | How far the price may move against you before the swap reverts. Presets 0.1%, 0.5%, and 1%, or custom. |
| Transaction deadline | 20 minutes | A swap still pending after this window reverts instead of settling at a stale price. |
| Auto-refresh | 30 seconds | How often quotes reprice while you review. Click the timer to refresh immediately. |
| Recipient | Your wallet | Send output to another address. Custom-recipient swaps execute normally (not gasless). |

**Choosing slippage.** With 0.5% slippage on a 100 EURC quote, `minNetAmountOut` is 99.5 EURC: you receive at least 99.5 EURC or the swap reverts and you keep your input. Stable pairs rarely need over 0.5%; volatile or thinly traded pairs may need 1% or more. Higher slippage never improves your execution price.

## Warnings you may see

| Warning | What it means |
| --- | --- |
| **Price impact** in amber (above 2%) or orange (above 5%) | Your trade is large relative to available liquidity. Consider a smaller size. |
| **High price impact** (15% or more) | Output is far below market reference prices. The app requires explicit confirmation before swapping. |
| **Price impact unknown** | No reliable market reference price is available (usually very thin liquidity). Treated like high impact: confirmation required. |
| **Unverified token** | Not on AchSwap's curated token list. Verify the contract address before trading. |
| **No provider can sell this back** | Neither AchSwap nor KyberSwap found a sell route back. You may not be able to sell after buying. |
| **V4 pool with custom hooks** | The route touches a Uniswap V4 pool whose hook can adjust fees dynamically. `minNetAmountOut` still protects you, though you may need to retry. |

## Price impact

Price impact compares the route's output (before any AchSwap fee) against market reference prices, computed identically across AchSwap, KyberSwap, and LI.FI. High price impact reflects trade size relative to pool depth or high pool/hook fees; raising slippage does not improve execution.

See [smart routing](/achswap/smart-routing), [gasless swaps](/achswap/gasless), [fees](/technical/fee-structure), and [contract addresses](/technical/contract-addresses).
