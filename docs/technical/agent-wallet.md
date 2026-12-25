---
sidebar_position: 8
description: "How Automatic mode's agent wallet works on Arc (5042) and Base (8453): MetaMask Delegation Framework v1.3.0 permissions and caveats, Arc↔Base agent-only bridge fencing, V2 signed risk policies, and security hardening."
---

# Agent wallet permissions

[Automatic mode](/ai/automatic-mode) trades from an **agent wallet**: a deterministic smart account owned solely by the user's wallet, built on MetaMask's Delegation Framework v1.3.0 on **Arc Mainnet (`5042`)** and **Base Mainnet (`8453`)**. The user signs chain-isolated EIP-712 permissions (delegations) from the agent wallet to AchSwap's relayer; MetaMask's `DelegationManager` checks every caveat on chain on every redemption.

## The contracts

The agent wallet is a `HybridDeleGator` proxy created by MetaMask's `SimpleFactory` at a CREATE2 address derived from the owner's address — producing the **exact same agent wallet address on both Arc (`5042`) and Base (`8453`)**. These contracts are MetaMask's deployments, not AchSwap's; AchSwap deploys no custody contract for agent wallets.

| Contract | Deterministic Address (Arc `5042` & Base `8453`) |
| --- | --- |
| DelegationManager | [`0xdb9B1e94B5b69Df7e401DDbedE43491141047dB3`](https://basescan.org/address/0xdb9B1e94B5b69Df7e401DDbedE43491141047dB3) |
| SimpleFactory | [`0x69Aa2f9fe1572F1B640E1bbc512f5c3a734fc77c`](https://basescan.org/address/0x69Aa2f9fe1572F1B640E1bbc512f5c3a734fc77c) |
| HybridDeleGator (implementation) | [`0x48dBe696A4D990079e039489bA2053B36E8FFEC4`](https://basescan.org/address/0x48dBe696A4D990079e039489bA2053B36E8FFEC4) |
| LogicalOrWrapperEnforcer | [`0xE1302607a3251AF54c3a6e69318d6aa07F5eB46c`](https://basescan.org/address/0xE1302607a3251AF54c3a6e69318d6aa07F5eB46c) |
| AllowedTargetsEnforcer | [`0x7F20f61b1f09b08D970938F6fa563634d65c4EeB`](https://basescan.org/address/0x7F20f61b1f09b08D970938F6fa563634d65c4EeB) |
| AllowedMethodsEnforcer | [`0x2c21fD0Cb9DC8445CB3fb0DC5E7Bb0Aca01842B5`](https://basescan.org/address/0x2c21fD0Cb9DC8445CB3fb0DC5E7Bb0Aca01842B5) |
| AllowedCalldataEnforcer | [`0xc2b0d624c1c4319760C96503BA27C347F3260f55`](https://basescan.org/address/0xc2b0d624c1c4319760C96503BA27C347F3260f55) |
| ValueLteEnforcer | [`0x92Bf12322527cAA612fd31a0e810472BBB106A8F`](https://basescan.org/address/0x92Bf12322527cAA612fd31a0e810472BBB106A8F) |
| ERC20PeriodTransferEnforcer | [`0x474e3Ae7E169e940607cC624Da8A15Eb120139aB`](https://basescan.org/address/0x474e3Ae7E169e940607cC624Da8A15Eb120139aB) |
| TimestampEnforcer | [`0x1046bb45C8d673d4ea75321280DB34899413c069`](https://basescan.org/address/0x1046bb45C8d673d4ea75321280DB34899413c069) |
| RedeemerEnforcer | [`0xE144b0b2618071B4E56f746313528a669c7E65c5`](https://basescan.org/address/0xE144b0b2618071B4E56f746313528a669c7E65c5) |
| NonceEnforcer | [`0xDE4f2FAC4B3D87A1d9953Ca5FC09FCa7F366254f`](https://basescan.org/address/0xDE4f2FAC4B3D87A1d9953Ca5FC09FCa7F366254f) |

Bytecode parity across Arc, Base, and Ethereum was verified on chain: identical for the factory and every enforcer, and identical for `DelegationManager` and `HybridDeleGator` except each chain's embedded `chainId` and EIP-712 domain separator (so a signature from Arc can never be replayed on Base, and vice versa).

## The permissions

Every on-chain permission can be redeemed only by AchSwap's listed relayers (`RedeemerEnforcer`), carries a current O(1) revocation counter (`NonceEnforcer`), and expires after **1 year** (`TimestampEnforcer`). On Arc, every action enforces `valueLte(0)` at the outer level. On Base, because `weth:deposit` wraps the agent wallet's own native ETH into canonical `WETH9` (crediting `msg.sender == agentWallet` only), `valueLte(0)` is placed inside every non-deposit group (`swap`, `approve:executor`, `approve:lifi`, `weth:withdraw`, and every `bridge:*` action) inside `LogicalOrWrapperEnforcer`.

| Chain & Permission | Actions | Allowed on chain, and nothing else |
| --- | --- | --- |
| **Arc (`5042`) — Trading** | `swap`, `approve:*` | `AchRouteExecutorV3.execute` paying `agentWallet` with `partner == 0x0`, `value == 0`; ERC-20 `approve(spender, amount)` strictly to `AchRouteExecutorV3`, AchSwap V2 router, V3 position manager, or LI.FI Arc Diamond (`value == 0`). |
| **Arc (`5042`) — Liquidity** | `v2:add`, `v2:remove`, `v3:mint`, `v3:decrease`, `v3:collect` | AchSwap V2 router `addLiquidity` / `removeLiquidity` (`to == agentWallet`); V3 position manager `mint` / `collect` (`recipient == agentWallet`) and `decreaseLiquidity` (position manager restricts to owner's positions; `increaseLiquidity` is excluded). `value == 0`. |
| **Arc (`5042`) — Bridges** | `bridge:across`, `bridge:polymer`, `bridge:layerswap` | LI.FI `swapAndStartBridgeTokensVia{AcrossV4,PolymerCCTP,LayerSwap}` strictly **Arc (`5042`) → Base (`8453`)**: `receiver == agentWallet`, `destinationChainId == 8453`, `hasDestinationCall == 0`, 1 source step to Arc's LI.FI `FeeForwarder` (`0x906A…830b`) paying only LI.FI's and AchSwap's fee wallets, refunds to `agentWallet`, `value == 0`. |
| **Arc (`5042`) — Gas.zip bridge** | `bridge:gaszip` | LI.FI `swapAndStartBridgeTokensViaGasZip` strictly **Arc (`5042`) → Base (`8453`)**, native money only and carried as the transaction's value: both copies of the receiver `== agentWallet`, `destinationChainId` and Gas.zip's own chain number (`54`), no destination call, no other token, and both fee wallets are pinned. |
| **Arc (`5042`) — Gas** | `transfer` | Arc USDC (`0x3600…0000`) `transfer` to AchSwap's signed gas wallet only, capped at `agentGasPerDayUsdc` (default `1 USDC`/day) via `ERC20PeriodTransferEnforcer`. |
| **Base (`8453`) — Trading** | `swap`, `approve:executor`, `approve:lifi`, `weth:deposit`, `weth:withdraw` | `AchRouteExecutorBase.execute` (`0x57F8…07e1`) paying `agentWallet` with `partner == 0x0`, `value == 0`; ERC-20 `approve` strictly to `AchRouteExecutorBase` or Base LI.FI Diamond (`value == 0`); canonical Base `WETH9` (`0x4200…0006`) `deposit()` and `withdraw(uint256)` (`value == 0` on withdraw). |
| **Base (`8453`) — Bridges** | `bridge:across`, `bridge:polymer`, `bridge:layerswap` | LI.FI `swapAndStartBridgeTokensVia{AcrossV4,PolymerCCTP,LayerSwap}` strictly **Base (`8453`) → Arc (`5042`)**: `receiver == agentWallet`, `destinationChainId == 5042`, `hasDestinationCall == 0`, 1 source step to Base's LI.FI `FeeForwarder` (`0xDe2b…BbAE`) paying only LI.FI's and AchSwap's fee wallets, refunds to `agentWallet`, `value == 0`. |
| **Base (`8453`) — Gas.zip bridge** | `bridge:gaszip` | LI.FI `swapAndStartBridgeTokensViaGasZip` strictly **Base (`8453`) → Arc (`5042`)**, native money only and carried as the transaction's value: both copies of the receiver `== agentWallet`, `destinationChainId` and Gas.zip's own chain number (`525`), no destination call, no other token, and both fee wallets are pinned. |
| **Base (`8453`) — Gas** | `transfer` | Base USDC (`0x8335…2913`) `transfer` to AchSwap's signed gas wallet only, capped at `agentBaseGasPerDayUsdc` (default `1 USDC`/day) via `ERC20PeriodTransferEnforcer`. |
| **Arc and Base — Limit orders** | `approve:limitOrders`, `orders:cancel`, `orders:cancelAll`, `orders:wrap` (Base) | ERC-20 `approve` with that chain's limit order contract as the only spender; `cancelOrder` and `increaseEpoch(0)` on it; on Base, wrapping the wallet's own ETH. There is no action that creates an order. Signed only with your first limit order on a chain. |

### Live on-chain verification & facet audit

- **Live mainnet `eth_simulateV1` proofs (nothing broadcast):**
  - **Arc Mainnet (`5042`):** `60/60` checks passed (real `AchRouteExecutorV3` swaps, V2/V3 liquidity, Arc→Base bridges, gas repayment, and negative tests proving attacker recipients, partner fees, wrong chain IDs, unapproved targets, and post-revocation redemptions all revert).
  - **Base Mainnet (`8453`):** `53/53` checks passed (real `WETH9` wrap/unwrap, `AchRouteExecutorBase` swaps to ERC-20 and native ETH, Base→Arc bridges, Base USDC gas repayment, `value > 0` blocked on every call but the deposit and the Gas.zip bridge, and post-revocation reverts).
- **Verified LI.FI facet source audit (Sourcify on Base):**
  - `AcrossFacetV4` (`0xAd3f…BCd`): enforces `_acrossData.message.length > 0 == _bridgeData.hasDestinationCall` (guaranteed empty when our caveat pins `hasDestinationCall == 0`), `_bridgeData.receiver == _acrossData.receiverAddress`, and pinned `refundAddress == agentWallet`.
  - `PolymerCCTPFacet` (`0x5E79…B6b5`): enforces empty `hookData` for EVM destinations (`5042`/`8453`), burns USDC directly to pinned `BridgeData.receiver`, pays fees only to immutable `POLYMER_FEE_RECEIVER`, and refunds only to pinned `refundRecipient == agentWallet`.
  - `LayerSwapFacet` (`0x04E0…737A`): verifies immutable `BACKEND_SIGNER` EIP-712 signature over all transfer fields (`receiver`, `depositoryReceiver`, `refundRecipient`, `destinationChainId`, `minAmount`, `requestId`, `deadline`) and marks `usedRequestIds[requestId]` against replay.
  - `GasZipFacet` (`0x65d6…B8F9`): requires its own receiver to equal `_bridgeData.receiver`, sends to Gas.zip's router with that receiver and the pinned chain number, and returns unused value to the caller, the agent wallet.
- **Bridges that cannot be pinned are left out.** Relay's call carries only an order number, so the chain cannot check who it pays. It is available in Manual mode, where you sign each transaction.
- **Upgrading outdated permissions:** AchSwap checks stored delegations against current terms (`matchesAgentPermissionTerms`). Outdated permissions are refused before execution (`409 NEEDS_SETUP`) and surfaced on `/agent` and MCP sign-in as a single-signature update without resetting unaffected permissions. A bridge permission signed before Gas.zip was added keeps working for the other three bridges, and the update is optional.

## Contract-enforced vs. backend-enforced controls

Every safeguard in `/agent` and MCP responses is explicitly classified by enforcement layer:

| Control | Layer | Survives Backend / Relayer Compromise? | Details |
| --- | --- | --- | --- |
| User-owned smart account | **Contract (on chain)** | Yes | `HybridDeleGator` owned solely by user's EOA; AchSwap cannot withdraw. |
| Router, `WETH9` & Arc↔Base bridge fencing | **Contract (on chain)** | Yes | `DelegationManager` caveats pin allowed targets, `recipient == agentWallet`, `partner == 0`, `destinationChainId` (`5042 ↔ 8453`), `hasDestinationCall == 0`, fee forwarders, refunds, and `value == 0` on every non-deposit call. |
| Permission expiry & O(1) revocation | **Contract (on chain)** | Yes | `TimestampEnforcer` (1 year) + `NonceEnforcer.incrementNonce` (1 tx invalidates all nonce-bearing permissions per chain) + batched `disableDelegation` for any legacy rows. |
| Daily USDC gas repayment cap | **Contract (on chain)** | Yes | `ERC20PeriodTransferEnforcer` bounds daily USDC transfer strictly to the signed gas wallet (`1 USDC`/day per chain default). |
| Per-trade & rolling 24h USD limits | **Backend policy** | No | Enforced across all active sessions (Arc + Base combined) before simulation/broadcast. |
| Slippage, price impact & min-out floor | **Backend policy** | No | Rejects routes above signed slippage (`0.05%`–`3%` hard ceiling) and enforces executor `minNetAmountOut`. |
| Verified-only & custom token allowlists | **Backend policy** | No | Strictest-wins intersection of account + session allowlists (disjoint sets fail closed), enforced on both swap tokens and cross-chain bridge destination tokens. |
| Per-token spending limits | **Backend policy** | No | Per-trade and rolling 24h USD limits per token, with Base `ETH ↔ WETH` aliasing applied symmetrically across Base swaps and Arc↔Base bridges. |
| Maximum daily loss limit | **Backend policy** | No | Tracks rolling 24h realized loss (`max(0, inputUsd - actualOutUsd) + gasPaidUsd`) across swaps and bridges and halts new trades above `maxDailyLossUsd`. |
| Portfolio allocation limit | **Backend policy** | No | Caps any non-stablecoin's post-trade share of wallet value; pure stablecoins are exempt so de-risking is never blocked. |
| Step-up approval requests | **Backend policy** | No | Trades above `autoApproveMaxUsd` pause (`409 APPROVAL_REQUIRED`, 10-min TTL). Owner signs EIP-712 `DecideAgentApproval`; atomic claim prevents race conditions, and live policy + price-drift checks re-run before execution. |
| Emergency pause | **Backend policy** | No | Zero-gas owner EIP-712 `PauseAgentWallet` (or one-way MCP pause) halts new trades and stops multi-step jobs mid-flight across both chains. Only owner can resume. |
| Execution-quality telemetry | **Backend telemetry** | N/A | Records quoted vs. actual output, slippage bps, price impact, gas USD (incl. Base `l1Fee`), realized loss, and latency per job (CSV/JSON export + MCP `execution_report`). |

## Security hardening updates (V2 & Base release)

Across three independent review-and-fix passes, the following security protections were added and verified by unit, integration, and live mainnet simulation suites:

- **Replay & ECDSA malleability protection:** Pause, revoke, and approval EIP-712 digests are hashed canonically (`TypedDataEncoder.hash`) and persisted as consumed once used — blocking signature replay as well as compact-64 and `v = 0/1` ECDSA encoding malleability.
- **Atomic approval execution & price-drift guard:** Approval requests cannot be bypassed by caller-supplied IDs, use atomic SQLite claim transitions to block concurrent double-approve or reject-vs-approve races, and re-verify live market drift (`PRICE_MOVED`) plus every risk policy before executing.
- **Fail-closed policy merges & cross-chain symmetry:** Disjoint account/session `customAllowlist` sets fail closed (never collapsing to unrestricted), `customAllowlist` is enforced on bridge destination tokens as well as source tokens, Base `baseHiddenTokens` are rejected, and Base native `ETH ↔ WETH` limits apply symmetrically across both Base swaps and Arc→Base bridges.
- **Mid-job pause enforcement & durable receipt reconciliation:** Emergency pause checks run between every step of a multi-step job (e.g., between `approve`/`wrap` and `swap`); unknown/timed-out transactions (including first-time Base account deployments) reconcile deterministically on restart and record accurate execution metrics and OP-Stack `l1Fee`.
- **Measured Base gas & non-compressible L1 fee estimation:** Base gas screening uses live-measured gas units and non-FastLZ-compressible calldata samples against OP-Stack `GasPriceOracle.getL1Fee`, preventing under-estimated L1 data fees on large bridge payloads.
- **O(1) revocation & sync safety:** `NonceEnforcer.incrementNonce` invalidates all nonce-bearing delegations in 1 transaction; `POST /permissions/sync` uses Multicall3 batching with rate limiting and waits for `txHash`/`minBlock` without poisoning cooldowns during RPC lag.
- **Safe custom-token resolution on Base MCP:** `resolveBaseToken` reads real on-chain `decimals()` via `multicallUntrusted`, preserves `BusyError`, and fails closed instead of defaulting to 18 decimals.

## Limit orders

A limit order from the agent wallet is an order on the same [limit order contracts](/technical/limit-orders) the swap page uses, with the agent wallet as maker. The contract asks the agent wallet to validate the signature (EIP-1271), and the wallet accepts only its owner's. The tokens, amounts, expiry and receiver are all inside what you sign.

- The contract checks the signature on an order's first fill only, so revoking permissions alone would not end a partly filled order. Pausing and revoking therefore cancel orders on chain as well.
- A compromised relayer could cancel orders, or approve the limit order contract. It could not create, reprice or redirect one.
- The list of open orders that fillers read is AchSwap's. If AchSwap is offline an order may not fill; your funds stay in the agent wallet, and you can cancel from your own wallet.

## Gas

The relayer pays each transaction's gas (USDC on Arc; ETH including OP-Stack `l1Fee` on Base) and records its **exact cost** on one gas tab per agent wallet, in USDC, for both chains (Base's ETH at its price when the transaction settles). The tab is paid:

- by the **owner's own withdrawal**, as one more call in the same transaction (USDC, or ETH on Base);
- from a **USDC deposit**, once 0.05 USDC or more is owed, through the gas permission;
- by the **trade that reaches the tab's limit** (0.50 USDC by default), inside its own transaction, through the gas permission.

The gas permission caps the last two at `1 USDC`/day per chain (default). See [Gas](/ai/automatic-mode#gas).

## One transaction per trade

An approval and the swap or bridge it is for (and wrapping ETH on Base) are sent as a list to one `DelegationManager.redeemDelegations` call. Each call runs under its own permission with the same on-chain checks as before, and they all succeed or all revert, so a failed trade leaves no approval behind. This needs no extra permission or signature.

## Trust model

- **Whatever AchSwap's servers do,** funds cannot leave your agent wallet except to AchSwap's allowlisted contracts, your own agent wallet on Arc or Base (swaps, liquidity, and `5042 ↔ 8453` bridges), the two LI.FI bridge fee wallets, and the signed gas wallet (capped daily) — and nothing works after on-chain revocation.
- **A compromised relayer key or API server** could submit transactions inside those on-chain fences at unfavorable prices up to what the agent wallet holds, because limits, V2 risk policies, and price checks live on AchSwap's backend. Deposit only what you want the assistant to trade.
- **The AI app** acts without per-trade confirmations in Automatic mode, so prompt injection from untrusted text is a real risk bounded by your signed limits, allowlists, approval thresholds, and emergency pause.
- **The owner** remains solely in control: withdraw directly, pause with zero gas, stop any AI app, or revoke every permission on chain at any time.

See [security](/technical/security#automatic-mode) for the rest of AchSwap's security model.
