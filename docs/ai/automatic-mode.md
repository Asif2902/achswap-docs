---
sidebar_position: 2
description: "Automatic mode lets your AI assistant swap on Arc and Base, manage Arc liquidity, and bridge between your Arc and Base agent wallets without asking each time, within signed permissions and V2 risk controls."
---

# Automatic mode and the agent wallet

In Automatic mode your AI assistant trades for you without asking each time: you ask, it executes and reports the result. It trades from your **agent wallet**, a separate smart account owned solely by your own wallet, inside the on-chain permissions and signed V2 risk policies you configure. AchSwap never holds a key to it: you can withdraw, pause, stop an AI app, or revoke everything on chain at any time.

> **Chain availability:** Automatic mode and Agent Wallets support both **Arc Mainnet (`5042`)** and **Base Mainnet (`8453`)** (Base Automatic mode is staged behind an operator rollout switch). Your agent wallet uses the **exact same counterfactual smart-account address** on both chains, with independent chain-isolated permissions.

## The agent wallet

- **Yours.** It is a `HybridDeleGator` smart account (MetaMask Delegation Framework v1.3.0) owned solely by your wallet. Its address is derived deterministically from your wallet's address, so it is identical on Arc and Base.
- **Separate.** The assistant can only touch funds you deposit into the agent wallet. Your main wallet is never exposed.
- **Shown everywhere.** Its address, per-chain balances, active policies, pending approvals, and recent transactions appear on the sign-in page and on **More → Agent wallet** (`/agent`).
- **Deployed on demand.** It deploys automatically on each chain with its first automatic transaction; you can deposit to its address before deployment.

## Turn it on

1. In your AI app, connect AchSwap (see [AI assistants](/ai/ai-assistants#connect)) and choose **Automatic**.
2. Set the session limits for this AI app:

   | Limit | Default |
   | --- | --- |
   | Per trade | `$500` |
   | Per day, all your AI apps together (Arc + Base combined) | `$2,000` |
   | Slippage | **1% default** (presets `0.5%`, `2%`, `3%`, or custom from `0.05%` up to AchSwap's hard **3% max ceiling**) |
   | Tokens | AchSwap's verified tokens only (or your signed custom allowlist) |
   | Session duration | **30 days default** (`7`, `30`, or `90` days max per AI app session; separate from the 1-year on-chain agent-wallet permissions below) |

   - **Slippage default vs. cap:** `1%` is the pre-selected starting default for new AI app sessions. You can configure anywhere from `0.05%` up to AchSwap's hard **3%** upper cap.
   - **Session duration vs. on-chain permission expiry:** Your AI app's **7 / 30 / 90-day session** is enforced by AchSwap's API for that app, while the **on-chain agent-wallet permissions** expire after **1 year** (`TimestampEnforcer`) so you do not need to re-sign wallet delegations every time you renew an app session. You can revoke permissions on chain at any time.

3. Sign in with your wallet. The page shows your agent wallet on Arc and (when enabled) Base.
4. **First-time setup per chain:** press **Set up agent wallet** and sign the chain's free EIP-712 permissions:
   - **Arc (`5042`):** 4 permissions (`trade`, `liquidity`, `bridge`, `gas`).
   - **Base (`8453`):** 3 permissions (`trade` including native `ETH ↔ WETH` wrap/unwrap, `bridge`, `gas`).
   - If AchSwap updates permission terms (for example, refreshed bridge caveats or a higher gas allowance), only the outdated permission is offered as a single signature update — unaffected permissions stay untouched.
5. Sign your limits (a short text message). You return to your AI app in Automatic mode.

Every setup and policy signature is free (nothing is broadcast). Smart-contract wallets cannot own an agent wallet — use Manual mode instead. EIP-7702 EOA wallets work.

## Fund it

On **More → Agent wallet**, switch between **Arc** and **Base**, press **Deposit**, pick a token with the token picker (search, or paste an address to import one), and send from your wallet. Keep a small amount of **USDC** on each chain you trade on (`0x3600…` on Arc, `0x8335…` on Base): automatic transaction gas is repaid from it (see [gas](#gas)).

**Withdraw** works the same way on either chain: pick a token and amount (or **MAX**). Your wallet signs and sends the withdrawal itself directly back to your wallet; AchSwap is not involved.

## What it can do

- **Swaps on Arc (`5042`):** Routes through `AchRouteExecutorV3` across all indexed Arc DEXs. Output always stays in your agent wallet.
- **Swaps on Base (`8453`):** Routes through `AchRouteExecutorBase` across 88 verified Base DEX sources, including automatic native `ETH ↔ WETH` wrapping (`WETH9`). Output always stays in your agent wallet.
- **Liquidity on Arc (`5042`):** AchSwap V2 (add, remove) and V3 (mint range position, decrease liquidity, collect fees). Positions and payouts belong strictly to the agent wallet.
- **Bridges between your Arc and Base agent wallets (`5042 ↔ 8453`):** Both directions (**Arc → Base** and **Base → Arc**) through LI.FI's **Across, Polymer, and LayerSwap** bridges, pinned on chain so funds and refunds can **only** settle to your **agent wallet's address** on the paired chain (`5042 ↔ 8453`). Set up the agent wallet on both chains first: a bridge to a chain that isn't set up is refused before anything is sent. Bridges to or from other chains stay in Manual mode.

Before anything is sent, AchSwap verifies the live quote against your limits, V2 risk policies, and slippage: a swap whose price impact exceeds your slippage, or a bridge whose guaranteed output falls short of fees and slippage, is refused with the exact reason. When a smaller swap would fit your limit, on Arc or Base, the assistant is told the size to try. You can also ask it for a price first: nothing is sent.

The **History** card on `/agent` lists the latest automatic transactions of the chain you are viewing, with their status, slippage, price impact, gas and explorer link.

## V2 risk policies and execution reports

On `/agent`, you can configure additional signed risk controls (applied across Arc and Base; each change is signed by your wallet with zero gas):

- **Custom token allowlists:** Restrict automatic trading to an exact list of tokens you choose with AchSwap's token picker (search, or paste an address). Use the Arc and Base switch at the top of the page to add tokens from either chain. Account-level and session-level allowlists combine under a strictest-wins intersection (disjoint lists fail closed rather than opening access) and apply to both swap tokens and bridge destination tokens.
- **Per-token spending limits:** Pick a token and set independent per-trade and rolling 24-hour USD caps for it (on Base, native `ETH` and `WETH` share one symmetric limit across swaps and cross-chain bridges).
- **Maximum daily loss limit:** Halts trading if rolling 24-hour realized loss plus gas costs (across swaps and bridges) would exceed your cap.
- **Portfolio allocation limit:** Caps the post-trade share of any non-stablecoin asset in your agent wallet (pure stablecoins such as `USDC`, `EURC`, `USDT`, and `DAI` are exempt so de-risking into stables is never blocked).
- **Approval requests above thresholds:** Any trade above your `autoApproveMaxUsd` threshold pauses as a pending approval request on `/agent` (10-minute expiry). Approving requires a fresh owner EIP-712 signature and re-runs every live risk and price-drift check before execution.
- **Emergency pause (zero gas):** Freeze all automatic trading across Arc and Base immediately with one EIP-712 signature on `/agent` (or ask your AI assistant to trigger a one-way pause via `trading_mode`). Any running multi-step job halts before its next step. Only the owner can resume on `/agent`.
- **Execution-quality reports:** View fill rate, slippage, price impact, volume, gas and realized loss over 7, 30 or 90 days on `/agent`, export its latest trades with their quoted and actual output (CSV/JSON), or ask your AI assistant (`execution_report`).

## Gas

AchSwap's relayer pays each transaction's network gas (USDC on Arc; ETH including OP-Stack L1 data fees on Base), then takes back **exactly that cost** from your agent wallet's USDC on that chain (`0x3600…` on Arc; `0x8335…` on Base). Nothing is added. Collections batch once about `$0.05` is owed (or a smaller leftover after a week idle).

| Network & Transaction | Typical Gas | Repaid In |
| --- | --- | --- |
| **Arc** — Approval (when needed) | ~418,000 | Arc USDC (~0.008 USDC) |
| **Arc** — Swap | ~658,000 | Arc USDC (~0.013 USDC) |
| **Arc** — Liquidity (V2 / V3) | ~530,000–842,000 | Arc USDC (~0.011–0.017 USDC) |
| **Arc** — Bridge (Arc → Base) | ~1,410,000 | Arc USDC (~0.028 USDC) |
| **Base** — Approval / WETH wrap or unwrap | ~520,000–550,000 | Base USDC (actual L2 + L1 cost) |
| **Base** — Swap | ~850,000 | Base USDC (actual L2 + L1 cost) |
| **Base** — Bridge (Base → Arc) | ~1,750,000–1,800,000 | Base USDC (actual L2 + L1 cost) |

Each chain's gas permission caps reimbursement at **1 USDC per day** (default). If used up, automatic transactions on that chain wait for the next 24-hour window.

## Fees

Automatic mode adds no extra fee. Trades pay the route's standard fees: **0%** AchSwap fee on swaps (Arc and Base) and **0.25%** on bridges alongside LI.FI's and the bridge's fees. See [fees](/technical/fee-structure#automatic-mode).

## Stop it

- **Emergency pause (instant, zero gas):** Press **Pause** on `/agent` (one EIP-712 signature) or tell your AI assistant to pause Automatic mode. Freezes both Arc and Base immediately while keeping sessions intact until you resume.
- **Change limits:** Press **Edit limits** next to an app on `/agent` (one free signature, active from the next transaction).
- **Stop one AI app, or all:** Press **Stop** or **Stop all** on `/agent` (one free signature; switches the app back to Manual).
- **From the chat:** Ask the assistant to switch back to Manual (it can switch to Manual or pause, never resume or switch to Automatic).
- **Revoke everything on chain:** Press **Revoke on chain** on `/agent` to raise `NonceEnforcer.incrementNonce` in O(1) (invalidating all nonce-bearing permissions in one transaction per chain) and disable any legacy delegations. No AchSwap server can undo it. Your funds stay in the agent wallet for you to withdraw whenever you like.
- **Expiry:** Each AI app session ends after `7`, `30`, or `90` days (API-enforced). On-chain permissions expire after **1 year** unless revoked earlier.

## What protects your funds

AchSwap clearly separates **on-chain contract enforcement** from **backend policy enforcement**:

- **Enforced on chain (survives any AchSwap server or relayer compromise):**
  - Only your wallet owns the agent wallet; AchSwap holds no owner key and cannot withdraw.
  - Swap outputs, liquidity positions, and Arc ↔ Base bridges (including refunds) are pinned to **your agent wallet's address**; bridges are pinned strictly to `5042 ↔ 8453` with no destination calls and only allowlisted fee forwarders.
  - Only allowlisted contracts and methods can be called, with `value == 0` enforced on every non-deposit call (on Base, `value > 0` is restricted exclusively to wrapping the wallet's own ETH into canonical `WETH9`).
  - Only AchSwap's listed relayers can redeem permissions, up to the 1-year expiry and daily gas cap (1 USDC/day per chain), and nothing works after on-chain revocation.
- **Enforced by AchSwap's backend (your signed policies):**
  - Per-trade and rolling 24h USD caps, slippage & price-impact guards, verified-only & custom token allowlists, per-token limits, max daily loss, portfolio allocation limits, step-up approval thresholds, and emergency pause.
  - If AchSwap's relayer key or servers were compromised, trades inside the on-chain fences could be sent at bad prices up to what the agent wallet holds — funds still could not be sent to an attacker.

An assistant in Automatic mode acts without asking you first, so untrusted text it reads could attempt prompt injection. Your limits, verified/allowlisted tokens, approval thresholds, and price checks bound that risk. **Deposit only what you are willing to let the assistant trade.**

Every on-chain caveat, enforcer address, and security update is detailed in [agent wallet permissions](/technical/agent-wallet).

## If something goes wrong

- **"Your agent wallet is not set up yet" / outdated permission:** Sign in again or open `/agent` and sign the missing or updated permission (unaffected permissions stay active).
- **"Automatic mode is paused":** Resume from `/agent` with an owner signature.
- **"Approval required":** Open `/agent` → **Pending approvals** to review and approve or reject the trade within 10 minutes.
- **"Keep at least … USDC in the agent wallet for this transaction's gas":** Deposit a small amount of USDC on the chain you are trading on (Arc `0x3600…` or Base `0x8335…`).
- **"Today's gas allowance of the agent wallet is used":** Automatic transactions on that chain resume within 24 hours.
- **"Over the $… per-trade limit" / daily / token / loss / allocation limit:** The assistant reports which limit blocked the trade. Reduce size, adjust policies on `/agent`, or switch to Manual.
- **"Automatic mode needs a wallet with its own key":** Smart-contract wallets cannot own an agent wallet; use Manual mode.
