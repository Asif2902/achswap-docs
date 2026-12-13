---
sidebar_position: 4
title: Batch transactions (EIP-5792)
sidebar_label: Batch transactions
description: "How AchSwap bundles token approvals and execution into one atomic wallet confirmation on EIP-5792-capable wallets on Arc Mainnet, with automatic fallback for standard EOAs."
---

# Batch transactions

Normally, selling an ERC-20 token or adding liquidity takes two separate transactions: first an **Approve** transaction to grant allowance, then the **Swap** or **Liquidity** transaction itself.

On wallets that support **EIP-5792 atomic call batching** (`wallet_sendCalls`) on Arc Mainnet (chain `5042`), AchSwap automatically combines those steps into **one wallet confirmation and one atomic execution** — either every call succeeds together, or the entire batch reverts cleanly.

Wallets that do not advertise atomic batch support on Arc never receive a batch request and continue using the standard sequential flow unchanged.

## How capability detection works

```mermaid
flowchart TD
  A["User confirms multi-step action<br/>(e.g. Approve + Swap)"] --> B["Query wallet_getCapabilities<br/>for connected address on Arc (0x13b2)"]
  B --> C{"atomic.status is<br/>'supported' or 'ready'?"}
  C -->|Yes| D["Submit wallet_sendCalls<br/>(version 2.0.0, atomicRequired: true)"]
  D --> E{"Submitted<br/>successfully?"}
  E -->|"Yes: batchId returned"| F["Poll wallet_getCallsStatus<br/>until confirmed or reverted"]
  E -->|"User rejected (4001)"| G["Cancel immediately<br/>(no second prompt)"]
  E -->|"Unsupported error before submit"| H["Cache unsupported for session<br/>and fall back to sequential flow"]
  C -->|"No / error / timeout"| I["Never call wallet_sendCalls;<br/>run standard sequential flow"]
```

1. **Strict capability gating.** AchSwap queries `wallet_getCapabilities` directly on your connected wallet's provider for Arc Mainnet (`0x13b2`) and caches the result for the session per `(wallet, address, chain)`.
2. **Fail-closed by default.** If the wallet returns `atomic.status: "unsupported"`, omits chain `0x13b2`, times out (1.5 s), or does not implement `wallet_getCapabilities` (such as standard EOA extensions or Circle Wallet), AchSwap treats batching as unavailable and never sends `wallet_sendCalls`.
3. **Atomic guarantee.** Every batch sets `atomicRequired: true` (`version: "2.0.0"`). You will never be left with a confirmed approval followed by a failed swap from a half-applied batch.
4. **No double-prompts or duplicate submits.** Declining the wallet prompt (`4001`) cancels immediately without falling back to sequential signing. Once `wallet_sendCalls` returns a `batchId`, AchSwap polls `wallet_getCallsStatus` (tolerating transient RPC hiccups) and never falls back to a second sequential submission.

## Supported flows

When a connected wallet supports atomic batching on Arc, AchSwap batches the following multi-transaction actions automatically:

| Flow | Calls bundled into one prompt |
| --- | --- |
| **Regular swaps** (AchSwap, KyberSwap, LI.FI, V2, V3, V4) | `ERC20.approve` + swap execution |
| **Add liquidity (V2)** | Up to two `ERC20.approve` calls + `addLiquidity` / `addLiquidityETH` / native USDC adapter |
| **Add liquidity (V3)** | Up to two `ERC20.approve` calls + `mint` / `multicall(createPool, mint)` / native USDC adapter |
| **Remove liquidity (V2)** | `LP.approve` + `removeLiquidity` / `removeLiquidityETH` *(skipped entirely if allowance is already sufficient)* |
| **Migrate V2 → V3** | `LP.approve` + `migrate` (or `multicall(createPool, migrate)`) |
| **Agent Wallet (first withdrawal)** | `SimpleFactory.deploy` + `DelegationManager.redeemDelegations` |

On the **Swap** page, capable wallets see a **1-click batch ready** indicator whenever an approval is needed, and the progress modal collapses the two steps into a single **Approve & Swap (`1-click batch`)** row.

### Flows intentionally unchanged

- **Bridge:** Managed end-to-end by the LI.FI widget; AchSwap never wraps or intercepts bridge execution.
- **Gasless swaps:** [Gasless swaps](/achswap/gasless) use an off-chain Permit2 EIP-712 signature relayed by AchSwap rather than an on-chain user transaction.
- **USDC input on AchSwap routes:** Native USDC on Arc is already funded via `msg.value` in a single transaction with no ERC-20 approval required.

## Wallet compatibility on Arc

At the EVM protocol level, a plain EOA transaction (`eth_sendTransaction`) can only call one contract address per transaction. Atomic batching therefore requires either:

- a **Smart Account wallet** supporting EIP-5792 on Arc Mainnet (`5042`), or
- an **EIP-7702-enabled wallet** that upgrades your EOA on Arc and advertises `atomic.status: "ready"` or `"supported"` for `0x13b2`.

If your wallet does not support EIP-5792 on Arc yet (for example, a standard EOA in Rabby or an extension without EIP-7702 enabled for chain `5042`), AchSwap falls back automatically to the normal sequential flow with no extra prompts or errors. For fewer approval transactions on standard EOAs, you can enable **Unlimited approval** on the Swap page or use [Gasless swaps](/achswap/gasless) when available.

See [Swap tokens](/achswap/swap), [Wallet setup](/getting-started/wallet-setup), and [Swap execution](/technical/swap-execution).
