---
sidebar_position: 9
title: Security
description: Trust assumptions, approvals, gasless authorization, verification status and known limitations.
---

# Security

This page sets out what AchSwap's contracts enforce, what you are trusting when you use AchSwap, and what is outside AchSwap's control. It covers **Arc Mainnet** (chain ID `5042`) and **Base Mainnet** (chain ID `8453`, swaps + zero-approval gasless + non-custodial limit orders + Agent Wallets). Addresses are in the [contract reference](/technical/contract-addresses).

## Audit and verification status

| | Status |
| --- | --- |
| Independent third-party audit | **None published yet** for AchSwap's custom executors, adapters, `AchFeeTakerV2`, `AchStopPrice`, or `AchLimitFiller`. All internal multi-pass security audit fixes (Batches 1–14 across Arc/Base routing, pricing, indexing, RPC, MCP/Agent Wallet, Gasless V5 contract/relayer hardening, and Limit Orders settlement/keeper invariants) have been completed and verified via Foundry unit/fuzz/fork suites and live mainnet checks. Limit order core settlement runs on **verbatim audited 1inch Limit Order Protocol v4.3.5** bytecode. An internal review is not an independent third-party audit. |
| Source verification | **40 / 40 live contracts verified.** Every live contract across Arc Mainnet (`AchRouteExecutorV3`, 6 V3 adapters, `AchSponsoredExecutorV5`, `AchLimitOrderProtocol`, `AchFeeTakerV2`, `AchStopPrice`, `AchLimitFiller` — 12 contracts) and Base Mainnet (`AchRouteExecutorBase`, 23 adapters, `AchSponsoredExecutorBaseV5` `0x75DF…a784`, `AchFeeTakerV2`, `AchStopPrice`, `AchLimitFiller` — 28 contracts), plus earlier Arc contracts (`AchSwap` V2/V3, `AchRouteExecutorV2`, `AchRouteExecutor`, `AchSponsoredExecutorV3`, `AchFeeTaker` v1), is source-verified on [ArcScan](https://arc.etherscan.io) / [BaseScan](https://basescan.org) (Etherscan V2) and **Sourcify**. |

Source verification shows you what the code is. It says nothing about whether the code is safe. Decide for yourself how much to trust any smart contract.

## What the swap contracts enforce

For an AchSwap route, the [route executor](/technical/swap-execution) guarantees, in code:

- **It only spends your input.** It pulls tokens from the address that calls it, and only the input amount of that call.
- **Your minimum is enforced on what you actually receive.** The executor measures the recipient's balance before and after, after all fees. Below your minimum, the whole transaction reverts.
- **One fee, capped.** Currently **0% (0 bps)** on regular swaps and a [dynamic gasless execution fee](/technical/fee-structure#dynamic-gasless-fees) (or configured flat rate) on gasless swaps, paid straight to the AchSwap treasury Safe in the same transaction when non-zero. Both the protocol fee and the partner fee slot are hard-capped at **1% (100 bps)** in contract bytecode. Any protocol fee increase waits 48 hours, and a transaction built under an older `feeConfigVersion` reverts instead of paying a higher fee.
- **Nothing is held.** There is no vault and no balance between transactions; leftovers of a call are refunded in that call.
- **Changes are delayed.** New adapters and fee increases take effect two days after they are scheduled, so they are visible on chain before they apply. The owner can pause execution or disable an adapter immediately. Live fee settings, active adapters, and any pending 48-hour timelocks are tracked on [status.achswap.app](https://status.achswap.app) ([System status](/help/status)).

KyberSwap and LI.FI routes execute on those providers' own contracts. Their minimums are enforced by their contracts, not AchSwap's.

## Approvals

An approval lets a contract move a token from your wallet, up to an amount. On AchSwap:

| Action | Spender you approve | Amount the app asks for |
| --- | --- | --- |
| Swap on an AchSwap route (Arc) | `AchRouteExecutorV3` `0xC787…c1Cb` | The swap's input |
| Swap on an AchSwap route (Base) | `AchRouteExecutorBase` `0x57F8…07e1` | The swap's input |
| Swap on a KyberSwap route | KyberSwap's router | The swap's input |
| Swap on a LI.FI route | LI.FI's contract | The swap's input |
| Gasless swap (Arc & Base) | None (on-chain) — exact-amount EIP-2612 permit to Permit2 `0x0000…8BA3` | Exact swap amount only; consumed atomically in the same transaction (`allowance == 0` afterward) |
| Limit order (Arc) | `AchLimitOrderProtocol` `0x00000000889E…2aeB` (verbatim audited 1inch LOP v4.3.5) | Order input (or unlimited if enabled). Makers **never** approve `AchFeeTakerV2`, `AchStopPrice`, `AchLimitFiller`, or keepers. |
| Limit order (Base) | Canonical 1inch LOP v4 `0x1111…2A65` | Order input (or unlimited if enabled). Makers **never** approve `AchFeeTakerV2`, `AchStopPrice`, `AchLimitFiller`, or keepers. |
| Add liquidity | AchSwap's V2 router or V3 position manager | The deposit |

The swap page has an **Enable unlimited approval** switch, off by default. With it on, swap approvals are for an unlimited amount, so later swaps of that token skip the approval step; the trade-off is that the spender can move any amount of that token while the approval stands.

On **Arc**, USDC needs no approval on AchSwap routes because it can be paid directly from your native balance. On **Base**, USDC (`0x8335…2913`) is a normal ERC-20 and requires an approval on regular swaps (no approval transaction is needed when using [gasless mode](/achswap/gasless)); native ETH needs no approval on Base AchSwap routes.

An approval stays in place after the swap. Review and revoke approvals you no longer need from your wallet or an explorer's approval tool. Approving Permit2 lets anyone with a valid **signature from you** move that token through Permit2, so only sign Permit2 messages on sites you trust, and read what they authorize.

## Gasless authorization

Gasless swaps on **`AchSponsoredExecutorV5`** (Arc, `0xc716…7643`) and **`AchSponsoredExecutorBaseV5`** (Base, `0x75DF…a784`) use off-chain signatures with **zero approval transactions** and **zero standing allowance**:

- **Exact-amount EIP-2612 permit (when needed):** Hardcoded on chain to `spender = Permit2`, `value = order.amountIn` (never `MaxUint256`), and `deadline = order.deadline`. Consumed immediately in the same transaction by `Permit2.permitWitnessTransferFrom`, returning `allowance(user, Permit2)` to `0`. Wrapped in `try/catch` for mempool front-run DoS immunity, with canonical low-`s` ECDSA enforcement.
- **Permit2 witness signature:** Covers token, exact `amountIn`, the chain's gasless executor as spender, single-use nonce, deadline, target contract, output token, minimum output, recipient, value (`0` strictly on Base), and `keccak256(callData)`. See [gasless architecture](/technical/gasless#the-signature).
- **The relayer cannot change the trade.** The executor recomputes the witness on chain; any changed field causes Permit2 to reject with `InvalidSigner`.
- **Hardened multi-chain relay boundary.** `POST /api/relay` enforces a 64 KB HTTP body / 32 KB calldata cap, verifies both signatures off-chain against pinned Arc (`5042`) or Base (`8453`) EIP-712 domains before any RPC call, checks dynamic live USD floors (failing closed with `503` if a volatile asset's price is unavailable), blocks KyberSwap wash-swaps / extra fees and LI.FI hidden fees (pinned to each chain's verified `FeeForwarder`), enforces OP-Stack L1+L2 gas caps on Base, simulates with live `feeOverrides`, and isolates nonces and durable signed-job ledger rows per `${chainId}:${relayer}`.
- **Restricted reach & actual receipt.** Only allowlisted zero-approval input tokens (`USDC`, `EURC`, `cirBTC` on Arc; `USDC`, `EURC`, `cbBTC` on Base — `cbETH` excluded because it lacks EIP-2612), allowlisted targets, and allowlisted relayers are permitted, and `minAmountOut` is enforced against the recipient's real balance delta.

The relayer can choose **not** to submit a signed order. Until the deadline passes, an unexecuted order could still be submitted on those exact terms. To cancel one early, invalidate its nonce on Permit2 (`invalidateUnorderedNonces`) or wait for its deadline to pass.

## Automatic mode

In Automatic mode an AI app trades from the user's agent wallet through AchSwap's relayer on **Arc Mainnet (`5042`)** and **Base Mainnet (`8453`)**, without a confirmation each time. The agent wallet is a MetaMask Delegation Framework v1.3.0 `HybridDeleGator` smart account owned solely by the user's wallet (identical counterfactual address on Arc and Base, chain-isolated EIP-712 domains), and the chain enforces the permissions the user signed:

- **Where funds go:** only to AchSwap's allowlisted contracts, back to the user's agent wallet on Arc or Base (including `5042 ↔ 8453` bridges and refunds — never to arbitrary external addresses or other chains), to a LI.FI bridge's two fee wallets, and at most `1 USDC`/day per chain of gas reimbursement to AchSwap's signed gas wallet.
- **What can be called:** `AchRouteExecutorV3` + V2 router + V3 position manager (Arc), `AchRouteExecutorBase` + canonical `WETH9` wrap/unwrap (Base, with `value == 0` enforced for every call but the deposit and the Gas.zip bridge), and four LI.FI bridge facets whose verified source was read (`AcrossFacetV4`, `PolymerCCTPFacet`, `LayerSwapFacet`, `GasZipFacet`) strictly pinned to `5042 ↔ 8453` with `hasDestinationCall == 0`; approvals only to those targets.
- **Who & revocation:** only AchSwap's listed relayers, until the 1-year expiry or instant O(1) owner revocation via `NonceEnforcer.incrementNonce` (and batched `disableDelegation` for legacy permissions).

All V2 risk policies — per-trade & rolling 24h limits, slippage & price checks, verified-only & custom token allowlists (failing closed on disjoint account/session sets and enforced on bridge destinations), per-token caps (with symmetric Base `ETH ↔ WETH` accounting), max daily loss, portfolio allocation caps, step-up approval requests (atomic claim + live price-drift guard), and zero-gas emergency pause (halting multi-step jobs mid-flight, using canonical replay-proof EIP-712 digests) — are enforced by AchSwap's backend, not the chain. A compromised relayer key or server could still trade badly inside the on-chain fences up to what the agent wallet holds, though it could not steal funds to itself. Users should deposit only what they want the assistant to trade. See [agent wallet permissions](/technical/agent-wallet).

## What the owners and operator can and cannot do

`AchRouteExecutorV3` (Arc), `AchSponsoredExecutorV5` (Arc), `AchRouteExecutorBase` (Base), and `AchSponsoredExecutorBaseV5` (Base) use two-step ownership (`Ownable2Step`) held by the **AchSwap treasury Safe multisig** (`0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0`), paired with a restricted **Operator EOA** (`0x5820cdcEE868F395eB26fA9b00123f4b7530DC11`). `AchRouteExecutorV3` and `AchRouteExecutorBase` have permanently sealed one-shot bootstraps (`initialized = true`); both Gasless V5 executors wired all allowlists atomically in their constructors with zero bootstrap window.

| Contract | Safe (`Owner`) can | Operator (EOA) can | Neither can |
| --- | --- | --- | --- |
| `AchRouteExecutorV3` & `AchRouteExecutorBase` | Unpause after a pause. Activate a scheduled adapter after the 48-hour timelock. Disable an adapter. Lower the fee immediately, or raise it after a 48-hour delay (max 1%). Change the fee recipient after a 48-hour delay with acceptance. Rotate `operator`. | Schedule a new adapter (48-hour timelock). Cancel a pending adapter. Pause immediately. | Move user funds. Apply a new fee to a transaction built under an older `feeConfigVersion`. Point an existing adapter ID at different code. Renounce ownership. |
| Execution adapters | Clear a denied Uniswap V4 hook (adapter 4). | Deny a Uniswap V4 hook (adapter 4, deny-only). | Change factories, fees or callback settings. Call an adapter directly (only the executor can). |
| `AchSponsoredExecutorV5` & `AchSponsoredExecutorBaseV5` | Curate input tokens, targets, spenders and relayers. Unpause. Rescue tokens or native currency left in the contract (sent to `owner()`). Rotate `operator`. | Emergency `pause()` and containment `remove*` (cannot add entries or unpause). | Change a signed swap, pull more than the signed amount, or leave a standing Permit2 allowance. |
| `AchLimitOrderProtocol` (Arc), `AchFeeTakerV2` & `AchLimitFiller` | `pause()` / `unpause()` Arc LOP and `AchLimitFiller`; `addKeeper` / `removeKeeper` / `setOperator` / `rescueTokens` on `AchLimitFiller`; `approveFeeIncrease` (48h cooldown, max `0.50%`), `releaseFeeIncrease`, `decreaseFee`, `cancelFeeIncrease`, `setFeeProposer` on `AchFeeTakerV2`. | Emergency `pause()` and `removeKeeper()` on `AchLimitFiller`; immediate `decreaseFee`, submit/cancel fee increase request, or release Safe-approved increase after 48h on `AchFeeTakerV2`. | Move maker funds, raise limit fee above `0.50%` or skip the 48h Safe-approved delay, block maker cancellations (`cancelOrder` / `increaseEpoch`), alter signed prices, add swap targets to `AchLimitFiller`, or renounce ownership. |
| `AchStopPrice` | Add a pair of a coin and its Chainlink price. | Nothing. | Change or remove a pair, change a signed order, pause it, hold or move funds, or renounce ownership. |

The executors hold nothing between transactions, so the gasless executor's rescue functions only reach tokens sent to it by mistake. Earlier Arc contracts (`AchRouteExecutorV2` and AchSwap V2/V3) remain documented under [contract addresses](/technical/contract-addresses).

## Simulation and its limits

AchSwap simulates transactions before showing them: the router executes each AchSwap route as an `eth_call`, the Developer API simulates `/swap` transactions from the sender, and the gasless relay simulates every order before submitting it.

Simulation reflects the chain at one block. It cannot promise the result of a transaction mined later: if the pools move, the transaction pays a different amount, or reverts if that is below your minimum. A simulation can also fail to run (the API then says `simulated: false`). Your on-chain minimum is the protection that always applies.

## External dependencies

AchSwap relies on services it does not control:

| Dependency | What it affects |
| --- | --- |
| Arc Mainnet, Base Mainnet, and their RPC endpoints | Every quote, simulation, and transaction. |
| KyberSwap and LI.FI | Their quotes, routes and contracts. Their routes can fill through DEXs AchSwap does not index. |
| LI.FI's bridges | Bridge transfers, timing and refunds. |
| DEX pools and Uniswap V4 hooks | Liquidity and prices. A hook can change fees during a swap; AchSwap can deny a hook from its own routes. |
| Token contracts | A token can pause, block or tax transfers. AchSwap's router refuses tokens it can't settle exactly. |
| DEX Screener & GeckoTerminal | Market data and token logo enrichment on the Explore page and for AI assistants (decimals are verified on chain via Multicall3). |
| MetaMask's Delegation Framework | Agent wallets and their permissions in Automatic mode. |
| The AI app you connect | What it asks AchSwap to do; in Automatic mode it acts without asking you first. |

## Reporting a vulnerability

Email **[support@achswap.app](mailto:support@achswap.app)** with the subject "Security". Please report privately and give the team time to respond before disclosing. Don't include private keys or seed phrases.
