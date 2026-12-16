---
sidebar_position: 4
description: "Truly gasless swap architecture on Arc Mainnet (5042) and Base Mainnet (8453): zero approval transactions, exact-amount EIP-2612 + Permit2 witness signatures, AchSponsoredExecutorV5 & AchSponsoredExecutorBaseV5 execution, hardened relay checks, and XP attribution."
---

# Gasless architecture

Gasless swaps on **Arc Mainnet (`5042`)** and **Base Mainnet (`8453`)** require **zero on-chain approval transactions and no native gas token in the user's wallet** for standard EOA wallets (MetaMask, Rabby, Ledger, WalletConnect) and Circle User-Controlled Wallets. Network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee (or the chain's configured flat fee). Every sponsored input on Arc (`USDC 0x3600`, `EURC`, `cirBTC`) and Base (`USDC`, `EURC`, `cbBTC`) supports EIP-2612 `permit()`. **`AchSponsoredExecutorV5`** (Arc) and **`AchSponsoredExecutorBaseV5`** (Base) atomically submit an exact-amount EIP-2612 permit to Permit2 and pull the input via `Permit2.permitWitnessTransferFrom` in the same transaction — leaving **`allowance == 0`** once the swap completes.

> **Why `cbETH` is excluded on Base:** Live on-chain verification confirmed `cbETH` (`0x2Ae3…c22`) does not implement EIP-2612 `permit()` (`DOMAIN_SEPARATOR` and `nonces` absent). Base gasless is therefore strictly limited to zero-approval tokens (`USDC`, `EURC`, `cbBTC`).

## Components

| Component | Role |
| --- | --- |
| Wallet (EOA or Circle) | Signs an exact-amount EIP-2612 `permit` (only when `allowance(user, Permit2) < amountIn`) and a Permit2 `PermitWitnessTransferFrom` binding the exact swap. Off-chain signatures only (no native gas token required). |
| AchSwap app | Validates quotes, fees, and target calldata BEFORE requesting any signature, builds the order, and sends `{ chainId, order, signature, permitSignature? }` to the relay. |
| Relay (`POST /api/relay`) | Chain-aware (`5042` & `8453`), reusing the same relayer EOAs with strict per-chain nonce locking (`${chainId}:${relayer}`), per-chain RPC failover pools, and namespaced durable signed-job ledger keys. Enforces a 64 KB body / 32 KB calldata cap, verifies both signatures off-chain against pinned chain domains, checks live dynamic USD floors (failing closed with `503` if a volatile price is unavailable), validates target calldata/fees (`12 bps` on Arc; `baseGaslessFeeBps` default `5 bps` on Base), checks L2 + OP-Stack `GasPriceOracle` L1 fee caps on Base, simulates with live `feeOverrides`, and broadcasts idempotently. |
| `AchSponsoredExecutorV5` (Arc) / `AchSponsoredExecutorBaseV5` (Base) | Applies the exact-amount EIP-2612 permit inside `try/catch` (front-run DoS immune), pulls `order.amountIn` through Permit2, calls the allowlisted target, resets router approval to 0, and verifies the recipient's real balance increase against `minAmountOut`. |
| Permit2 | Canonical `0x000000000022D473030F116dDEE9F6B43aC78BA3` on both chains. Verifies the witness signature and consumes the exact permit allowance, leaving `allowance == 0`. |
| Targets | Arc: `AchRouteExecutorV3`, KyberSwap `MetaAggregationRouterV2`, LI.FI Diamond (`0xA407…d40b`). Base: `AchRouteExecutorBase`, KyberSwap `MetaAggregationRouterV2`, LI.FI Diamond (`0x1231…4EaE`). |

## Execution modes & flow

Both `AchSponsoredExecutorV5` (Arc) and `AchSponsoredExecutorBaseV5` (Base) support two entry points:

1. **`executeWithPermit(order, signature, permitSignature)`** — **0 approval txs, no native gas token required.** Used whenever `allowance(user, PERMIT2) < order.amountIn`.
2. **`execute(order, signature)`** — **1 signature, backwards compatible.** Used when the user already has `allowance(user, PERMIT2) >= order.amountIn`.

```mermaid
sequenceDiagram
  actor You
  participant App
  participant R as Relay
  participant Ex as Gasless Executor V5 (Arc / Base)
  participant Tok as Input Token (EIP-2612)
  participant P2 as Permit2
  participant T as Target
  Note over You,App: Zero approval txs, no gas token needed
  App->>App: Validate quote, fees & target calldata
  App->>You: Sig 1: exact-amount EIP-2612 permit (if allowance < amountIn)
  You-->>App: Permit signature (off-chain)
  App->>You: Sig 2: Permit2 witness for exact swap
  You-->>App: Swap signature (off-chain)
  App->>R: Order + signatures
  R->>R: Off-chain verify + calldata audit + simulate (with feeOverrides)
  R->>Ex: executeWithPermit (relayer covers gas)
  Ex->>Tok: try permit(user, PERMIT2, exact amountIn, order.deadline)
  Ex->>Tok: require allowance(user, PERMIT2) >= amountIn
  Ex->>P2: permitWitnessTransferFrom (exact amountIn -> allowance back to 0)
  P2-->>Ex: Exactly amountIn
  Ex->>T: Exact approval, signed call
  T-->>You: Output token
  Ex->>Ex: Reset approval, refund dust, check minAmountOut
  Note over Ex: Any check fails: everything reverts atomically
```

Who does what: **you** sign off-chain for the exact trade amount without needing native gas; **AchSwap's relayer** covers the on-chain network gas (recovered through a dynamic execution fee) and can only submit what you signed; **the executor** enforces every invariant on chain and leaves zero standing allowance.

1. The app gets a quote. Gasless applies to exact-input swaps from `USDC`, `EURC`, or `cirBTC` on Arc — or `USDC`, `EURC`, or `cbBTC` on Base — through KyberSwap, LI.FI, `AchRouteExecutorV3` (Arc), or `AchRouteExecutorBase` (Base) above the configured USD minimum.
2. Before asking for any signature, the app validates quote freshness, slippage, fee mode, and decoded target calldata (`assertKyberSwapBuild`, `assertLifiSwapTransaction`, or `validateExecutorPlan` + live `feeConfig()`).
3. The app reads `allowance(wallet, PERMIT2)` fresh on chain.
   - If `allowance < amountIn`: reads `nonces(wallet)` on `tokenIn`, prompts Signature 1 (exact-amount EIP-2612 permit to `PERMIT2` with `value = amountIn`, `deadline = order.deadline`), then Signature 2 (Permit2 witness), and submits `executeWithPermit`.
   - If `allowance >= amountIn`: prompts only Signature 2 (Permit2 witness) and submits `execute`.
4. The relay validates all fields, verifies both signatures off-chain against pinned Arc (`5042`) or Base (`8453`) EIP-712 domains, decodes and validates target calldata (blocking wash-swaps, hidden fees, and unauthorized recipients), simulates with realistic `feeOverrides`, and broadcasts under a per-chain, per-relayer nonce lock and durable idempotency ledger.
5. On chain, `AchSponsoredExecutorV5` (Arc) / `AchSponsoredExecutorBaseV5` (Base):
   - checks `paused`, allowlisted relayer, input token, target, spender, value rules, and deadline;
   - (in `executeWithPermit`) enforces canonical low-`s` ECDSA for EOAs, submits exact-amount `permit` inside `try/catch` (front-run DoS immune), and reverts `PermitFailed()` if `allowance < order.amountIn`;
   - calls `Permit2.permitWitnessTransferFrom` with a witness recomputed from `order` (consuming the exact permit allowance back to `0`);
   - verifies exact input delta (`TaxedInputUnsupported()` if short), approves exact `amountIn` to `spender`, calls `target` with a 512-byte revert cap, and resets approval to `0`;
   - refunds any unused input (emitting exact net `spentIn` in `SponsoredExecuted`), forwards held output (on Arc, using `0x3600.safeTransfer` for whole 6-decimal USDC to neutralize EIP-7702 `receive()` gas bombs; on Base, forwarding ERC-20 outputs or native ETH received via `receive()`), and verifies the recipient's real balance increase `>= minAmountOut`.

## Signatures & pinned domains {#the-signature}

### 1. Exact-amount EIP-2612 permit (when needed)

Pinned live-verified EIP-712 domains (never caller-supplied):

**Arc Mainnet (`5042`):**

| Token | Address | EIP-712 `name` | `version` | `DOMAIN_SEPARATOR` |
| --- | --- | --- | --- | --- |
| USDC | `0x3600000000000000000000000000000000000000` | `USDC` | `2` | `0x940506929bba468048a19b567f4f0d534714bc06604b5c3017e5d16785ccdf84` |
| EURC | `0xbEf5f6d51CB62b58e6A8f77868681825C6fe21c1` | `EURC` | `2` | `0x25fe3beaae16ef5c1cb9757c6efc1bf33f81ecd4c7dae191320372013b7d2175` |
| cirBTC | `0x171A4217b86A807A64eB94757Db6849fb4bDbAA0` | `Circle Wrapped Bitcoin` | `2` | `0xd7260d1211a6e05536a19be04ef3d17bfef5b4d85bcaba7967244f34b6bb627f` |

**Base Mainnet (`8453`):**

| Token | Address | EIP-712 `name` | `version` | `chainId` |
| --- | --- | --- | --- | --- |
| USDC | `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` | `USD Coin` | `2` | `8453` |
| EURC | `0x60a3E35Cc302bFA44Cb288Bc5a4F316Fdb1adb42` | `EURC` | `2` | `8453` |
| cbBTC | `0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf` | `Coinbase Wrapped BTC` | `2` | `8453` |

Fields enforced both off-chain (relay) and on-chain (`AchSponsoredExecutorV5` / `AchSponsoredExecutorBaseV5`):
- `spender` is hardcoded to canonical `PERMIT2` (`0x000000000022D473030F116dDEE9F6B43aC78BA3`).
- `value` is hardcoded to exact `order.amountIn` (signing `MaxUint256` reverts `PermitFailed()`).
- `deadline` is hardcoded to `order.deadline`.

### 2. Permit2 witness (`PermitWitnessTransferFrom`)

Domain: `{ name: "Permit2", chainId: 5042 | 8453, verifyingContract: 0x000000000022D473030F116dDEE9F6B43aC78BA3 }`.

```text
PermitWitnessTransferFrom(TokenPermissions permitted,address spender,uint256 nonce,uint256 deadline,SponsoredSwap witness)
SponsoredSwap(address target,address spender,address tokenOut,uint256 minAmountOut,address recipient,uint256 value,bytes32 callDataHash)
TokenPermissions(address token,uint256 amount)
```

- `spender` is `AchSponsoredExecutorV5` (Arc) or `AchSponsoredExecutorBaseV5` (Base), and `callDataHash` is `keccak256(callData)`.
- The executor recomputes the witness from `order`. Any tampered field causes Permit2 to reject with `InvalidSigner`.
- `executor.signingDigest(order)` returns the exact digest a wallet signs.

### What your signatures authorize {#what-your-signature-authorizes}

```mermaid
flowchart TD
  S["Your off-chain signatures cover:<br/>1) Exact-amount EIP-2612 permit to Permit2 (consumed to 0 in the swap)<br/>2) Permit2 witness: token, exact amountIn, nonce, deadline,<br/>target, spender, tokenOut, minAmountOut, recipient, value,<br/>and keccak256(callData)"]
  S --> V{"Contract, Permit2 & relay<br/>check every field"}
  V -->|"All match"| OK["Swap runs as signed; Permit2 allowance returns to 0"]
  V -->|"Any field changed or MaxUint256 permit"| BAD["InvalidSigner / PermitFailed: rejected"]
  V -->|"Nonce used or deadline passed"| EXP["Rejected: nothing moves"]
```

- **You authorize:** moving exactly `amountIn` of one token from your wallet, once, before the deadline, into one specific swap whose call, output token, minimum, and recipient you signed — leaving **0 standing allowance** afterward.
- **The relayer can:** submit the order unchanged, or not submit it.
- **The relayer cannot:** change any field, pull more than `amountIn`, retain any lingering allowance, send the output elsewhere, lower your minimum, or replay the signature.
- **Mempool front-running:** if an attacker front-runs the EIP-2612 `permit` tx on-chain before the relayer's transaction mines, `executeWithPermit` catches the permit revert, confirms `allowance(user, PERMIT2) >= order.amountIn`, and completes the swap normally.
- **Expiry and replay:** the relay refuses deadlines more than 3 hours ahead. Permit2 nonces are single-use and can be cancelled early via `invalidateUnorderedNonces`.

## Chain-specific native currency rules

### Arc Mainnet (`5042`)

Arc has one USDC balance with two views: the 6-decimal ERC-20 at [`0x3600000000000000000000000000000000000000`](https://arc.etherscan.io/address/0x3600000000000000000000000000000000000000) and the 18-decimal native currency.

- **USDC input** is always signed as `tokenIn = 0x3600…` with a 6-decimal amount (`value = 0` in allowance mode; `spender = 0x0, value = amountIn × 10^12` in native-forward mode). Because no gas is needed for approval or swap execution, users can swap 100% of their USDC balance.
- **USDC output** is signed as `tokenOut = 0x0000000000000000000000000000000000000000`, with `minAmountOut` in 18-decimal wei. Signing `0x3600…` as output reverts `InvalidOutputToken()`.
- Raw native input (`address(0)`) is not accepted, and `execute` / `executeWithPermit` are non-payable.

### Base Mainnet (`8453`)

Base uses standard 18-decimal native ETH and pure ERC-20 inputs (no dual-decimal `0x3600` alias):

- **All inputs are pure ERC-20s** (`USDC`, `EURC`, `cbBTC`), and `order.value` is strictly required to be `0` (`BadValue()` otherwise).
- **Native ETH output** is signed as `tokenOut = 0x0000000000000000000000000000000000000000` with `minAmountOut` in 18-decimal wei. `AchSponsoredExecutorBaseV5` measures `order.recipient.balance` before and after execution (forwarding any ETH received via `receive()`), allowing a $0-ETH wallet to acquire native ETH gaslessly.
- **ERC-20 outputs** (including Base `USDC` `0x8335…` and `WETH` `0x4200…`) use their exact ERC-20 address and native token decimals.
- **Base L1+L2 gas protection:** The relay enforces a 10 gwei L2 `maxFeePerGas` ceiling, `baseGaslessMaxGas`, and a combined L2 + OP-Stack `GasPriceOracle` (`0x420000000000000000000000000000000000000F`) `getL1Fee` USD cap (`baseGaslessMaxCostUsd`, default `$0.05`) using the live dynamic ETH price (failing closed with `503` if ETH pricing is unavailable).

## Dynamic fee engine & relayer gas oracle {#dynamic-fees}

Each chain can run in either **flat** or **dynamic** gasless fee mode (configured live in `/admin` with zero contract redeployment):

- **Server-authoritative pricing:** Every quote route (`/api/quote`, `/api/kyber/route`, `/api/kyber/build`, `/api/lifi/quote`) and `POST /api/relay` computes the required fee in integer basis points directly from `(chainId, tokenIn, amountIn)`, the 4-layer live USD price oracle (`fail-closed` with `503` when unavailable), and a 60-second quantized live gas oracle (`G_c`). Client-supplied fee parameters are never trusted.
- **Arc smart-tip relayer pricing:** On Arc Mainnet, the relayer queries `eth_feeHistory` across recent blocks so uncontested (`< 50%` full) blocks pay `0` priority tip on top of the `20 gwei` base fee (~`$0.007–$0.010` per sponsored swap instead of paying inflated node priority defaults), making `$1` gasless swaps economically sustainable inside the `100 bps` on-chain partner-fee ceiling.
- **Zero-friction signing tolerance:** The gas oracle maintains a rolling 2-window lookback (`min(G_current, G_previous)`) alongside a `+3%` USD drift band for volatile sponsored inputs (`EURC`, `cirBTC`, `cbBTC`; `0%` on `USDC`). Honest users taking 20–45 seconds to sign in their wallet are never spuriously rejected mid-signature, while fee-shaving attacks are blocked.
- **Actual gas overrun guard & silent revert cooldown:** During `estimateGas`, the relayer verifies that actual simulated network gas stays within `expectedFeeUsd + maxGasOverrunUsd` (blocking intentionally bloated routes on tiny trades while letting normal `$1` swaps pass cleanly). Separately, a silent per-wallet circuit breaker pauses gasless for 30 minutes if one wallet triggers 3 on-chain reverted sponsored broadcasts in an hour (blocking front-run revert griefing without affecting normal users).

See the full mathematical specification, monotonicity & subadditivity proof, and reference tables in [Dynamic gasless fee curve](/technical/fee-structure#dynamic-gasless-fees).

## Volume & XP attribution {#xp-attribution}

Both `AchSponsoredExecutorV5` (Arc) and `AchSponsoredExecutorBaseV5` (Base) emit:

```solidity
event SponsoredExecuted(
    address indexed user,
    address indexed tokenIn,
    address indexed tokenOut,
    uint256 amountIn, // exact spentIn, net of any refunded leftover input
    uint256 netOut,
    address recipient,
    address target,
    uint256 nonce
);
```

The volume ledger listens directly to `SponsoredExecuted` on both chains, credits **100% of the USD volume and XP to `user`** (never the relayer), values `spentIn` via the 4-layer dynamic pricing engine, and skips duplicate inner `Executed` / `Swapped` events and executor-sent LI.FI transfers in the same transaction. See [Gasless swaps and XP](/quests/earning-xp#gasless-swaps-and-xp).

## Security properties

- **Zero approval transactions & zero standing allowance.** Exact-amount EIP-2612 permits are consumed immediately by Permit2 in the same transaction.
- **Atomic Safe-owned deployment.** All inputs, targets, spenders, and relayers were wired in the constructor with Safe `0x0dbd…BCf0` as `onlyOwner` from block 0 (zero unsealed bootstrap window).
- **Hardened relayer & calldata verification.** Decodes and enforces recipient binding, exact slippage minimums, fee-mode parity, anti-wash-swap checks (Kyber `srcReceivers`, `_PARTIAL_FILL`, `_BURN_FROM_*`, embedded `permit`), LI.FI allowlisted `FeeForwarder` + third-party fee caps, 32 KB calldata / 64 KB HTTP body caps, `feeOverrides` during `estimateGas`, and per-relayer nonce serialization.
- **Exact amounts & actual receipt checks.** Short or taxed inputs revert (`TaxedInputUnsupported()`), router approvals reset to `0`, and `minAmountOut` is enforced on the recipient's actual balance increase.
- **No `delegatecall`, EIP-1153 transient reentrancy guard, 512-byte revert cap, and emergency `pause()`.**

## Configuration

Additive allowlist changes, `setRelayerEnforcement`, `setOperator`, `unpause()`, and rescues are strictly `onlyOwner` (AchSwap treasury Safe `0x0dbd…BCf0` on both Arc and Base). The containment operator may only call `pause()` and `remove*`.

| List | Arc Mainnet (`AchSponsoredExecutorV5`) | Base Mainnet (`AchSponsoredExecutorBaseV5`) |
| --- | --- | --- |
| Input tokens | USDC [`0x3600…0000`](https://arc.etherscan.io/address/0x3600000000000000000000000000000000000000), EURC [`0xbEf5…21c1`](https://arc.etherscan.io/address/0xbEf5f6d51CB62b58e6A8f77868681825C6fe21c1), cirBTC [`0x171A…bAA0`](https://arc.etherscan.io/address/0x171A4217b86A807A64eB94757Db6849fb4bDbAA0) | USDC [`0x8335…2913`](https://basescan.org/address/0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913), EURC [`0x60a3…db42`](https://basescan.org/address/0x60a3E35Cc302bFA44Cb288Bc5a4F316Fdb1adb42), cbBTC [`0xcbB7…33Bf`](https://basescan.org/address/0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf) |
| Targets & approval spenders | `AchRouteExecutorV3` [`0xC787…c1Cb`](https://arc.etherscan.io/address/0xC78789b1c32DF7Dc2d92CE5795777AC5F3E0c1Cb), KyberSwap [`0x6131…37b5`](https://arc.etherscan.io/address/0x6131B5fae19EA4f9D964eAc0408E4408b66337b5), LI.FI [`0xA407…d40b`](https://arc.etherscan.io/address/0xA4072583658Fae592A3506A42431cb6316a8d40b) | `AchRouteExecutorBase` [`0x57F8…07e1`](https://basescan.org/address/0x57F8C5C1950E70162778EE9643A9455D830407e1), KyberSwap [`0x6131…37b5`](https://basescan.org/address/0x6131B5fae19EA4f9D964eAc0408E4408b66337b5), LI.FI [`0x1231…4EaE`](https://basescan.org/address/0x1231DEB6f5749EF6cE6943a275A1D3E7486F4EaE) |
| Relayers | [`0x8bbB…19cC`](https://arc.etherscan.io/address/0x8bbB0990B9Ba9DeFDb10389e59955886F79B19cC), [`0x6e0d…5584`](https://arc.etherscan.io/address/0x6e0df2d65d309b55B217B5237657302386E75584) | [`0x8bbB…19cC`](https://basescan.org/address/0x8bbB0990B9Ba9DeFDb10389e59955886F79B19cC), [`0x6e0d…5584`](https://basescan.org/address/0x6e0df2d65d309b55B217B5237657302386E75584) |
| Relayer enforcement | On | On |

## Deployments

### Arc Mainnet (`5042`) — `AchSponsoredExecutorV5`

| Item | Value |
| --- | --- |
| Contract | [`0xc71698D0992749315BE73D23F23F1876A3997643`](https://arc.etherscan.io/address/0xc71698D0992749315BE73D23F23F1876A3997643#code) (**ArcScan + Sourcify `exact_match`**) |
| Atomic deployment transaction | [`0x7120…be5d`](https://arc.etherscan.io/tx/0x71200cdb15366c59fd07a6783a6839400aaa552f19bd6d877d92286cf0c1be5d) (block 36202636, 1 tx, zero bootstrap window) |
| Owner (`Ownable2Step`, from block 0) | AchSwap treasury Safe [`0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0`](https://arc.etherscan.io/address/0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0) |
| Operator (containment-only: `pause`, `remove*`) | [`0x5820cdcEE868F395eB26fA9b00123f4b7530DC11`](https://arc.etherscan.io/address/0x5820cdcEE868F395eB26fA9b00123f4b7530DC11) |
| Permit2 | [`0x000000000022D473030F116dDEE9F6B43aC78BA3`](https://arc.etherscan.io/address/0x000000000022D473030F116dDEE9F6B43aC78BA3) |
| LI.FI FeeForwarder | [`0xEDff4051B8286d2333149429F019dC10E23570da`](https://arc.etherscan.io/address/0xEDff4051B8286d2333149429F019dC10E23570da) |
| Compiler | solc 0.8.24, via-IR, optimizer 200 runs, EVM cancun |

### Base Mainnet (`8453`) — `AchSponsoredExecutorBaseV5`

| Item | Value |
| --- | --- |
| Contract | [`0x75DF8C95b31F0Dac9a68720C072f3d5da40Aa784`](https://basescan.org/address/0x75DF8C95b31F0Dac9a68720C072f3d5da40Aa784#code) (**BaseScan + Sourcify `exact_match`**) |
| Atomic deployment transaction | [`0xd6b2…8ad0`](https://basescan.org/tx/0xd6b25407caa83b617e068fbe4f8d2a59569f5567a0b572a6b73bd32412f78ad0) (block 70079234, 1 tx, zero bootstrap window) |
| Owner (`Ownable2Step`, from block 0) | AchSwap treasury Safe [`0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0`](https://basescan.org/address/0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0) |
| Operator (containment-only: `pause`, `remove*`) | [`0x5820cdcEE868F395eB26fA9b00123f4b7530DC11`](https://basescan.org/address/0x5820cdcEE868F395eB26fA9b00123f4b7530DC11) |
| Allowlisted inputs | USDC [`0x8335…2913`](https://basescan.org/address/0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913), EURC [`0x60a3…db42`](https://basescan.org/address/0x60a3E35Cc302bFA44Cb288Bc5a4F316Fdb1adb42), cbBTC [`0xcbB7…33Bf`](https://basescan.org/address/0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf) |
| Allowlisted targets & spenders | `AchRouteExecutorBase` [`0x57F8…07e1`](https://basescan.org/address/0x57F8C5C1950E70162778EE9643A9455D830407e1), KyberSwap [`0x6131…37b5`](https://basescan.org/address/0x6131B5fae19EA4f9D964eAc0408E4408b66337b5), LI.FI Diamond [`0x1231…4EaE`](https://basescan.org/address/0x1231DEB6f5749EF6cE6943a275A1D3E7486F4EaE) |
| LI.FI FeeForwarder | [`0xDe2b920506EE931a6A2ABDF566526220214FBbAE`](https://basescan.org/address/0xDe2b920506EE931a6A2ABDF566526220214FBbAE) |
| Allowlisted relayers | [`0x8bbB…19cC`](https://basescan.org/address/0x8bbB0990B9Ba9DeFDb10389e59955886F79B19cC), [`0x6e0d…5584`](https://basescan.org/address/0x6e0df2d65d309b55B217B5237657302386E75584) |
| Permit2 | [`0x000000000022D473030F116dDEE9F6B43aC78BA3`](https://basescan.org/address/0x000000000022D473030F116dDEE9F6B43aC78BA3) |
| Compiler | solc 0.8.24, via-IR, optimizer 200 runs, EVM cancun |

Superseded gasless executors: `AchSponsoredExecutorV4` [`0xEA51Cc2E31D90A90fcb70FA6f487571E26358d8A`](https://arc.etherscan.io/address/0xEA51Cc2E31D90A90fcb70FA6f487571E26358d8A) (block 35529173), `AchSponsoredExecutorV3` [`0x5D5B486D032Da0B9d02651375CEe1107D40bef0b`](https://arc.etherscan.io/address/0x5D5B486D032Da0B9d02651375CEe1107D40bef0b) (block 23434238), v2 [`0x114FFB915eF00173D1c986c6FF5d445175622442`](https://arc.etherscan.io/address/0x114FFB915eF00173D1c986c6FF5d445175622442), and v1 [`0x1bC5c96ce21bc721e97DcBeABe787B9d83Dc8b1d`](https://arc.etherscan.io/address/0x1bC5c96ce21bc721e97DcBeABe787B9d83Dc8b1d) (v1 and v2 paused 3 October 2026).

See the [user guide](/achswap/gasless) and [contract addresses](/technical/contract-addresses#gasless).
