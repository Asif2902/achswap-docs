---
sidebar_position: 4
title: Limit orders
description: "Non-custodial, zero-lockup limit orders on Arc Mainnet (5042) and Base Mainnet (8453): keep tokens in your wallet, pay $0 gas to place, 0.01% fee on fill, partial fills, and 0-second permissionless keeper execution."
---

# Limit orders

AchSwap Limit Orders let you set an exact target price on **Arc Mainnet (`5042`)** and **Base Mainnet (`8453`)** without depositing or locking your tokens in a vault. Your tokens stay in your own wallet until the market reaches your target price, at which point any public keeper (or AchSwap's fallback keeper) executes the trade atomically on chain and delivers the output token straight to your wallet.

## Key properties

| Property | Behavior |
| --- | --- |
| **Custody** | **100% non-custodial.** Funds never leave your wallet until a fill settles atomically on chain. |
| **Placing an order** | Sign a single off-chain EIP-712 message (**$0 gas**; one standard ERC-20 approval to the audited Limit Order Protocol if not already approved). |
| **Execution gas** | **Gas covered on fill** — keepers pay the on-chain fill gas; AchSwap's fallback keeper recovers only execution gas (`1.0x`) with zero extra profit markup. |
| **Protocol fee** | **0.01% (1 bp)** on filled output (governed `0%`–`0.50%` cap; instant decreases, Safe-approved 48h timelocked increases), enforced on chain via `AchFeeTakerV2` and paid directly to the AchSwap Safe. |
| **Minimum order size** | **$1.00** default on both Arc and Base (configurable live in `/admin` if network conditions change). |
| **Partial fills** | **Enabled** — large orders can fill incrementally across multiple transactions at or better than your signed price. |
| **Supported wallets** | Standard EOAs (MetaMask, Rabby, Ledger, WalletConnect) and EIP-1271 smart wallets (Coinbase Smart Wallet, Safe, Circle Smart Wallets). |
| **Expiry presets** | `1h`, `24h`, `7d`, or `30d` (custom up to 90 days via SDK/API). Expired orders become permanently unfillable on chain with no cancel transaction required. |
| **Keeper access** | **Permissionless (`0s` head-start)** — public MEV bots, AI agents, solvers, and third-party routers can fill immediately; AchSwap's fallback keeper fills after a 2-second yield delay. |

## How non-custodial settlement works

```mermaid
flowchart TD
  W["Your Wallet (funds stay here)"] -->|"1. Sign EIP-712 order ($0 gas)"| OB["Public Orderbook (/api/limit-orders)"]
  OB -->|"2. Market hits target price"| K["Public Bot / Agent (0s) or Fallback Keeper (2s)"]
  K -->|"3. fillOrderArgs()"| LOP["Audited Limit Order Protocol v4"]
  LOP -->|"4. Pulls exact makerAsset"| W
  LOP -->|"5. Routes swap via AMMs"| DEX["Arc / Base Liquidity"]
  DEX -->|"6. Delivers >= signed net output"| W
  LOP -->|"7. 0.01% fee on fill"| SAFE["AchSwap Treasury Safe"]
```

Because nothing is escrowed:
- You can continue holding, transferring, or using your tokens while an order is open (note: if your wallet balance drops below the order's remaining amount, keepers skip the order until sufficient balance is present).
- You **never approve a keeper or filler contract** — your ERC-20 approval goes strictly to the audited Limit Order Protocol contract (`AchLimitOrderProtocol` on Arc, canonical 1inch Limit Order Protocol v4 on Base).

## Placing a limit order

### Simple Swap & Mobile
1. Open the **Trade** screen and switch the mode tab from **Swap** to **Limit**.
2. Choose the token you want to sell (**Pay**) and the token you want to receive (**Receive**).
3. Enter the sell amount (minimum **$1** default).
4. Set your target **Limit price** manually or with the quick market offset presets (`Market`, `-1%`, `-2%`, `-5%` for buys; `+1%`, `+2%`, `+5%` for sells).
5. Select an **Expiry** (`1h`, `24h`, `7d`, or `30d`).
6. If this is your first time using that token for limit orders, approve the Limit Order Protocol once, then sign the off-chain EIP-712 order message.

### AchSwap Pro
In **AchSwap Pro** (`/pro`), switching the right-hand Order Ticket to **Limit** overlays a live **target price line** directly on the candlestick chart. Click any price level on the chart to move your limit trigger immediately, and track open, partially filled, filled, and cancelled orders in the **Open Orders** tab of the bottom dock.

## Native assets (`ETH` on Base & `USDC` on Arc)

Limit Order Protocol v4 settles ERC-20 `transferFrom` calls:

- **Base Mainnet (`8453`) — Selling native `ETH`:** ERC-20 limit orders pull `WETH`. When you pick native `ETH` on the Pay side, the UI offers a one-click **Wrap ETH to WETH** step before signing.
- **Base Mainnet (`8453`) — Buying native `ETH`:** Orders automatically set the protocol's `UNWRAP_WETH` flag (`1 << 247`), so when filled, the protocol unwraps `WETH` atomically and delivers native **ETH** directly to your wallet.
- **Arc Mainnet (`5042`) — `USDC`:** Arc's `0x3600000000000000000000000000000000000000` ERC-20 shares the exact same balance as native 18-decimal Arc gas USDC. Limit orders pull and pay `0x3600` directly with no wrapping step.

## Fat-finger price protection

To protect you from typing a decimal mistake (for example, selling ETH at `$260` instead of `$2,600`):
- Orders priced **more than 0.25% (25 bps) worse** than live market trigger a clear warning that the order may fill immediately.
- Orders priced **more than 5.00% (500 bps) worse** than live market are **hard-blocked** both in the interface and by the server's live pricing check.

## Changing an order

Press **Edit** on an open order to change how much you sell, the price, or when it ends. It works in Simple, on phones and in AchSwap Pro.

A signed order can't be changed on chain, so AchSwap replaces it safely:

1. AchSwap checks that the new order would be accepted. Nothing has changed yet.
2. You sign the new order (**$0 gas**). Your old order stays open.
3. You confirm the cancellation of the old order (a small gas fee).
4. AchSwap reads the chain to see whether any of the old order filled in the meantime, then places the new one.

If you say no in your wallet at step 2 or 3, your order stays exactly as it was. If part of it filled while you were editing, the new amount is lowered by that much and you are asked to sign again, so nothing sells twice.

You may be asked to approve the token first when the new order sells more than you approved before. On Arc, gas is paid in USDC, so when you sell USDC an edit keeps **0.05 USDC** in your wallet for the cancellation.

## Cancelling orders

Because orders live off chain until filled, stopping an unexpired order requires invalidating it on chain so no keeper can execute it:

- **Cancel a single order:** Calls `cancelOrder(makerTraits, orderHash)` on the Limit Order Protocol, marking that exact order hash permanently invalidated.
- **Cancel all open orders in one transaction:** Calls `increaseEpoch(0)` on the Limit Order Protocol, advancing your wallet's series-0 epoch and invalidating **every** open order signed under the previous epoch in one transaction.

> **Tip:** Letting a short-expiry order expire naturally costs **$0 gas** — once `block.timestamp` passes the order's signed expiry, the contract rejects all fill attempts automatically.

## Orders from an AI assistant

In [Automatic mode](/ai/automatic-mode#limit-orders), your AI assistant can prepare a limit order from your agent wallet. You still check and sign each one yourself.

## Deep dive & integrator docs

For contract source audits, reused vs custom code boundaries, exact fee and partial-fill math, `MakerTraits` bit layouts, and working code to create or fill orders directly against the contracts, see the **[Limit orders technical reference & integrator guide](/technical/limit-orders)**.
