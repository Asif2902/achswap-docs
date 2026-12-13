---
sidebar_position: 2
description: "Truly gasless swaps on Arc Mainnet: zero approval transactions, $0.00 gas needed, exact-amount EIP-2612 + Permit2 signatures leaving zero standing allowance."
---

# Gasless swaps

With gasless mode on, you swap on **Arc Mainnet (`5042`)** with **zero approval transactions and $0.00 gas in your wallet**. Instead of sending on-chain transactions, you sign off-chain messages for the exact swap amount, an AchSwap relayer submits the transaction and pays the network fee, and your allowance returns to **zero** when the swap finishes. The relayer cannot alter anything you signed.

> **Arc Mainnet only:** Gasless swaps are available on Arc Mainnet (`5042`) for standard EOA wallets (MetaMask, Rabby, Ledger, WalletConnect) and Circle User-Controlled Wallets. On Base Mainnet (`8453`), swaps run as normal gas-paying transactions.

## What you can swap

- **Pay with:** `USDC`, `EURC`, or `cirBTC` (all three support native EIP-2612 off-chain permits on Arc). You can swap **100% MAX** of your USDC balance — no gas reserve is required.
- **Receive:** any token you can route to, including `USDC`.
- **Routes:** `AchRouteExecutorV3`, KyberSwap, and LI.FI routes, including split and multi-hop routes.
- **Minimum size:** each input token has a minimum USD value shown on the swap screen. Smaller amounts and exact-output quotes fall back to a normal swap where you pay the gas.
- **Recipient:** always your connected wallet. A swap to a custom recipient goes through as a normal swap where you pay the gas.

Turning gasless mode on takes effect immediately with **no wallet transaction**. Each trade is checked against the rules above: qualifying swaps execute gaslessly, while non-qualifying trades run as normal swaps without asking for gasless signatures.

## How a gasless swap works

1. **Exact-amount permit signature (no tx, no gas):** If Permit2 does not already have allowance for the swap amount, your wallet asks for an off-chain EIP-2612 `permit` signature authorizing **only the exact swap amount** to Permit2 (`0x000000000022D473030F116dDEE9F6B43aC78BA3`) with the same deadline as your swap. No unlimited approval is requested and no gas is spent.
2. **Swap order signature (no tx, no gas):** Your wallet asks for a Permit2 witness signature covering the exact input token and amount, `AchSponsoredExecutorV5`, target contract, output token, your minimum output, your address as recipient, and a hash of the exact route calldata. (If you already approved Permit2 previously, only this single signature is prompted.)
3. **Relay:** AchSwap's relayer verifies both signatures off-chain, checks the route and fees, simulates the swap, and broadcasts `executeWithPermit(...)` while paying the network gas.
4. **Atomic settlement:** On chain, `AchSponsoredExecutorV5` applies the exact-amount permit, pulls exactly the signed amount via Permit2 (bringing the Permit2 allowance back to **0**), runs the signed route, and verifies your wallet received at least your signed minimum. If anything fails, the entire transaction reverts and nothing leaves your wallet.

```mermaid
sequenceDiagram
  participant W as Your wallet ($0 gas)
  participant App as AchSwap app
  participant R as Relayer
  participant E as AchSponsoredExecutorV5
  W->>App: Sign exact-amount permit + swap witness (no gas)
  App->>R: Order + off-chain signatures
  R->>R: Verify signatures, calldata & simulate
  R->>E: Submit executeWithPermit (relayer pays gas)
  E->>W: Apply exact permit & pull via Permit2 (allowance -> 0)
  E->>E: Run signed route
  E-->>W: Output >= your signed minimum
```

When a swap will be gasless, a **Gasless** label appears next to the exchange rate, **Network cost** shows `"Free · Gasless"`, and the confirmation details show **$0.00** paid by you.

## Fees

Gasless swaps carry a **0.12% AchSwap fee** on the output (across AchSwap, KyberSwap, and LI.FI routes) to cover relayer gas sponsorship, plus normal pool fees. Regular swaps where you pay your own gas carry **0%** AchSwap fee. See [fees](/technical/fee-structure).

## Cancelling and expiry

Both the exact-amount permit and the swap order share the deadline in your swap settings, and the relayer refuses deadlines more than three hours ahead. Each Permit2 signature has a single-use nonce and can be cancelled before execution via Permit2's `invalidateUnorderedNonces` or by letting it expire.

## If a gasless swap fails

- **Signature rejected or expired:** sign again. Nothing was spent and no allowance was written on chain.
- **Price moved:** the output would be below your signed minimum, so the transaction reverts and nothing leaves your wallet. Refresh the quote and try again, or raise slippage.
- **Below the minimum, unsupported token, or custom recipient:** the swap runs as a normal swap where you pay the gas — you do not need to turn gasless mode off.

Technical details, pinned EIP-712 domains, and security invariants are in [gasless architecture](/technical/gasless#what-your-signature-authorizes). The trust model is summarised under [security](/technical/security#gasless-authorization). Gasless swaps are an app feature; the [Developer API](/developers/developer-api) does not offer them. If something goes wrong, see [troubleshooting](/help/troubleshooting#why-did-a-gasless-swap-fail).
