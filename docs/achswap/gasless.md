---
sidebar_position: 2
description: "Zero-approval gasless swaps on Arc Mainnet and Base Mainnet: no native gas token required, exact-amount EIP-2612 + Permit2 signatures leaving zero standing allowance — network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee."
---

# Gasless swaps

With gasless mode on, you swap on **Arc Mainnet (`5042`)** and **Base Mainnet (`8453`)** with **zero approval transactions and no native gas token needed in your wallet**. Instead of sending on-chain transactions, you sign off-chain messages for the exact swap amount, **network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee**, and your allowance returns to **zero** when the swap finishes. The relayer cannot alter anything you signed.

## Supported networks & inputs

| Network | Gasless executor | Pay with (zero-approval EIP-2612) | Default minimum | Execution fee | Native output? |
| --- | --- | --- | --- | --- | --- |
| **Arc Mainnet (`5042`)** | `AchSponsoredExecutorV5` (`0xc716…7643`) | `USDC`, `EURC`, `cirBTC` | **$1.00** (dynamic) / **$5.00** (flat) | Dynamic curve (**1.00% → 0.02%**) or **0.12%** flat | Yes (native USDC) |
| **Base Mainnet (`8453`)** | `AchSponsoredExecutorBaseV5` (`0x75DF…a784`) | `USDC`, `EURC`, `cbBTC` | **$1.00** | Dynamic curve (**0.38% → 0.02%**) or **0.05%** flat | Yes (native ETH) |

- **Pay with (strictly zero-approval tokens):**
  - On **Arc**: `USDC`, `EURC`, or `cirBTC`. You can swap **100% MAX** of your USDC balance — no gas reserve is required.
  - On **Base**: `USDC`, `EURC`, or `cbBTC`. Because Base gas is far lower than L1/Arc, Base supports smaller minimums (**$1.00** default) and a lower gasless fee (**0.05%** default). You can even swap directly into **native ETH** from a $0-ETH wallet. (`ETH`, `WETH`, and `cbETH` do not implement EIP-2612 `permit()` on Base and therefore run as normal user-paid swaps.)
- **Receive:** any token you can route to, including native `USDC` on Arc and native `ETH` on Base.
- **Routes:** `AchRouteExecutorV3` (Arc) / `AchRouteExecutorBase` (Base), KyberSwap, and LI.FI routes, including split and multi-hop routes.
- **Minimum size:** each input token has a live minimum USD value shown on the swap screen (valued via AchSwap's live dynamic pricing engine — never hardcoded stale prices). Smaller amounts and exact-output quotes fall back to a normal swap where you pay the gas.
- **Recipient:** always your connected wallet. A swap to a custom recipient goes through as a normal swap where you pay the gas.

Turning gasless mode on takes effect immediately with **no wallet transaction**. Each trade is checked against the rules above: qualifying swaps execute gaslessly, while non-qualifying trades run as normal swaps without asking for gasless signatures.

## How a gasless swap works

1. **Exact-amount permit signature (no tx, no gas):** If Permit2 does not already have allowance for the swap amount, your wallet asks for an off-chain EIP-2612 `permit` signature authorizing **only the exact swap amount** to Permit2 (`0x000000000022D473030F116dDEE9F6B43aC78BA3`) with the same deadline as your swap. No unlimited approval is requested and no gas is spent.
2. **Swap order signature (no tx, no gas):** Your wallet asks for a Permit2 witness signature covering the exact input token and amount, the chain's gasless executor (`AchSponsoredExecutorV5` on Arc or `AchSponsoredExecutorBaseV5` on Base), target contract, output token, your minimum output, your address as recipient, and a hash of the exact route calldata. (If you already approved Permit2 previously, only this single signature is prompted.)
3. **Relay:** AchSwap's relayer verifies both signatures off-chain, checks the route, live minimum, gas ceiling, and fees, simulates the swap, and broadcasts `executeWithPermit(...)`. Network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee.
4. **Atomic settlement:** On chain, the executor applies the exact-amount permit, pulls exactly the signed amount via Permit2 (bringing the Permit2 allowance back to **0**), runs the signed route, and verifies your wallet received at least your signed minimum. If anything fails, the entire transaction reverts and nothing leaves your wallet.

```mermaid
sequenceDiagram
  participant W as Your wallet (no gas token needed)
  participant App as AchSwap app
  participant R as Relayer
  participant E as Gasless Executor V5
  W->>App: Sign exact-amount permit + swap witness (off-chain)
  App->>R: Order + off-chain signatures
  R->>R: Verify signatures, calldata & simulate
  R->>E: Submit executeWithPermit (relayer covers gas)
  E->>W: Apply exact permit & pull via Permit2 (allowance -> 0)
  E->>E: Run signed route
  E-->>W: Output >= your signed minimum
```

When a swap will be gasless, a **Gasless** label appears next to the exchange rate and **Network cost** / **Est. gas** shows **"Gas covered"**. Network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee shown transparently in **Trade details** before you sign.

## Fees

- **Regular swaps (user-paid gas):** **0%** AchSwap fee on both Arc and Base.
- **Gasless swaps:** Network gas is covered by AchSwap's relayer and recovered through a **dynamic execution fee** that accounts for live network gas on small swaps (enabling minimums as low as **$1.00**) and smoothly tapers down to **0.02%** (`~$20` on a `$100,000` trade) for large swaps (or a flat rate when flat mode is configured: **0.12%** default on Arc, **0.05%** default on Base).
- The exact percentage and estimated USD fee for your trade size are always shown in **Trade details** before you sign. See the full formula and schedule in [Dynamic gasless fee curve](/technical/fee-structure#dynamic-gasless-fees).

## Do gasless swaps earn XP?

**Yes.** Gasless swaps on both Arc and Base earn XP on the exact same daily swap doubling ladder as regular swaps:

- 100% of the volume and XP is credited to **your signing wallet (`order.user`)**, never to the relayer.
- Volume is valued from the exact `spentIn` emitted by `SponsoredExecuted` (net of any refunded leftover input) using AchSwap's live dynamic market prices.
- Inner router calls in the same transaction are automatically deduplicated so each gasless swap is counted **once**.

See [Gasless swaps and XP](/quests/earning-xp#gasless-swaps-and-xp) for the full breakdown.

## Cancelling and expiry

Both the exact-amount permit and the swap order share the deadline in your swap settings, and the relayer refuses deadlines more than three hours ahead. Each Permit2 signature has a single-use nonce and can be cancelled before execution via Permit2's `invalidateUnorderedNonces` or by letting it expire.

## If a gasless swap fails

- **Signature rejected or expired:** sign again. Nothing was spent and no allowance was written on chain.
- **Price moved:** the output would be below your signed minimum, so the transaction reverts and nothing leaves your wallet. Refresh the quote and try again, or raise slippage.
- **Below the minimum, unsupported token, or custom recipient:** the swap runs as a normal swap where you pay the gas — you do not need to turn gasless mode off.

Technical details, pinned EIP-712 domains, and security invariants are in [gasless architecture](/technical/gasless#what-your-signature-authorizes). The trust model is summarised under [security](/technical/security#gasless-authorization). Gasless swaps are an app feature; the [Developer API](/developers/developer-api) does not offer them. If something goes wrong, see [troubleshooting](/help/troubleshooting#why-did-a-gasless-swap-fail).
