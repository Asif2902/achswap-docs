---
sidebar_position: 7
title: Limit orders architecture & audit deep dive
sidebar_label: Limit orders
description: "Complete technical specification, audit boundary breakdown (reused 1inch LOP v4.3.5 vs custom AchFeeTakerV2, AchStopPrice & AchLimitFiller), exact mathematical proofs, Mermaid architecture diagrams, and permissionless ERC integrator guide for AchSwap Limit Orders on Arc (5042) and Base (8453)."
---

# Limit orders architecture, audit deep dive & integrator guide

AchSwap Limit Orders provide **non-custodial, zero-lockup, partial-fill-enabled** limit order settlement on **Arc Mainnet (`5042`)** and **Base Mainnet (`8453`)**. The design deliberately minimizes custom Solidity code: core order verification, replay protection, epoch invalidation, and atomic ERC-20 settlement run on **verbatim audited 1inch Limit Order Protocol v4.3.5** bytecode, while custom code is confined to a governed fee-taking extension (`AchFeeTakerV2`, `0.01%` initial fee with a hard `0.50%` ceiling) and a stateless fallback keeper helper (`AchLimitFiller`) that makers **never approve**.

---

## 1. Visual architecture & hierarchy

### Contract inheritance, governance & custody hierarchy

```mermaid
flowchart TD
  subgraph GOV["Governance (Zero User Custody)"]
    direction LR
    SAFE["AchSwap Treasury Safe<br/>Ownable2Step Owner<br/>0x0dbd...BCf0"]
    OP["Deployer / Operator EOA<br/>0x5820...DC11<br/>pause / removeKeeper / instant fee cut / request increase"]
  end

  subgraph FILLER["Custom Fallback Helper (Zero User Approvals)"]
    FILL["AchLimitFiller (~472 LOC)<br/>Stateless flash-callback keeper helper<br/>Immutable 2-target swap allowlist"]
  end

  subgraph REUSED["Reused Audited Settlement (Users Approve ONLY This)"]
    direction LR
    LOP_ARC["Arc (5042): AchLimitOrderProtocol<br/>0x00000000889E...2aeB<br/>verbatim OrderMixin v4.3.5"]
    LOP_BASE["Base (8453): Canonical 1inch LOP v4<br/>0x1111...2A65 (100% unchanged)"]
  end

  subgraph EXT["Custom Fee Extension (Zero User Approvals)"]
    FEE["AchFeeTakerV2 (0x00000000c937...2407)<br/>1inch FeeTaker v4.3.5 subclass (same address on Arc & Base)<br/>0.01% fee to Safe (0%-0.50% cap, 48h Safe-approved increase) · 0s open fills"]
  end

  subgraph ROUTERS["Immutable Allowlisted Swap Targets (Filler Only)"]
    direction LR
    ACH["AchRouteExecutorV3 (Arc)<br/>AchRouteExecutorBase (Base)"]
    KYB["KyberSwap<br/>MetaAggregation Router V2"]
  end

  SAFE -->|"Owner"| FILL
  SAFE -->|"Owner"| LOP_ARC
  SAFE -->|"Owner"| FEE
  OP -.->|"1-tx pause / removeKeeper"| FILL

  FILL -->|"fillOrderArgs"| LOP_ARC
  FILL -->|"fillOrderArgs"| LOP_BASE
  FILL -->|"exact swap"| ACH
  FILL -->|"exact swap"| KYB

  LOP_ARC -->|"postInteraction"| FEE
  LOP_BASE -->|"postInteraction"| FEE
```

### Atomic fill settlement sequence

```mermaid
sequenceDiagram
  participant Maker
  participant Book as Orderbook
  participant Keeper as Keeper / Bot
  participant Filler as Filler
  participant LOP as LOP v4
  participant DEX as DEX Router
  participant Fee as AchFeeTakerV2
  participant Safe as Safe

  Note over Maker,Book: Off-chain ($0 gas) — Funds stay in Maker's wallet
  Maker->>Book: Sign EIP-712 Order + Extension
  Book->>Book: Verify sig, live fee, balance, allowance, $1 min & fat-finger

  Note over Keeper,Safe: Atomic on-chain fill (single tx — reverts on any violation)
  Keeper->>Filler: fillOrder / fillContractOrder
  Filler->>LOP: fillOrderArgs(order, sig, amount, args)
  LOP->>LOP: Check paused, expiry, epoch & sig
  LOP->>Maker: transferFrom(maker, Filler, makingAmount)
  LOP->>Filler: takerInteraction(...)
  Filler->>Filler: Assert received delta >= makingAmount
  Filler->>DEX: Exact approve + swap -> takerAsset
  DEX-->>Filler: Return >= gross payment + 1.0x gas recovery
  Filler->>Filler: Reset DEX approval to 0 and approve LOP
  LOP->>Filler: transferFrom(Filler, Fee, gross payment)
  LOP->>Fee: postInteraction(...)
  Fee->>Safe: 0.01% governed protocol fee (0%–0.50% cap)
  Fee->>Maker: Net output (or unwrap WETH -> ETH)
  Filler->>Filler: Reset LOP approval and reimburse keeper gas
```

### Public keeper vs fallback keeper competition timeline

```mermaid
flowchart TD
  T0["t = 0.0s: Order hits target price"] --> PUB["Public MEV Bots, Agents & Solvers (0s head-start)<br/>extraData[6] == 0x00 open whitelist"]
  PUB -->|"Bot fills directly via LOP v4"| DONE1["Filled on chain · 0.01% fee to Safe"]
  PUB -->|"Still unfilled after 2.0s"| FB["t = 2.0s: achswap-limit-keeper wakes<br/>Quotes AchSwap + KyberSwap (full or partial)"]
  FB -->|"Calls AchLimitFiller (1.0x L2+L1 gas recovery only)"| DONE2["Filled on chain · 0.01% fee to Safe"]
```

---

## 2. Reused vs custom contracts (Audit deep dive)

One of the core security decisions in AchSwap Limit Orders is **not inventing a new order settlement protocol**. Every dollar of maker ERC-20 allowance sits strictly on audited 1inch Limit Order Protocol v4.3.5 code.

### Audit boundary inventory

| Contract | Arc Mainnet (`5042`) | Base Mainnet (`8453`) | Code provenance | Maker approves? | Holds user funds? |
| --- | --- | --- | --- | --- | --- |
| **Settlement Protocol** | `AchLimitOrderProtocol` [`0x00000000889E…2aeB`](https://arc.etherscan.io/address/0x00000000889E547Cee4774354dF428D4eD9C2aeB) (block `36523413`) | Canonical 1inch LOP v4 [`0x1111…2A65`](https://basescan.org/address/0x111111125421cA6dc452d289314280a0f8842A65) | **Base:** 100% reused canonical live deployment. **Arc:** Verbatim MIT fork of 1inch `OrderMixin` v4.3.5 (63-line wrapper changing only EIP-712 domain name to `"AchSwap Limit Orders"` v`"4"` and constructor `Ownable2Step` Safe ownership). | **Yes** (only contract makers approve) | **No** (atomic pull/push) |
| **`AchFeeTakerV2`** | [`0x00000000c937…2407`](https://arc.etherscan.io/address/0x00000000c937a3d8ae5260F563C043f336612407) (block `37549655`) | [`0x00000000c937…2407`](https://basescan.org/address/0x00000000c937a3d8ae5260F563C043f336612407) (block `73388175`) | **Governed subclass** of verbatim 1inch `FeeTaker` v4.3.5 + `Ownable2Step`, deployed at the **same 8-leading-zero cross-chain address** via CreateX `deployCreate3`. Starts at `0.01%` (`10 / 1e5`), hard-capped at `0.50%` (`500 / 1e5`), with immediate deployer/Safe decreases and Safe-approved 48h timelocked increases. Preserves `0s` open public fills (`extraData[6] == 0x00`). Supersedes V1 (`0xA197…2259` Arc, `0xD009…551d` Base) with zero maker re-approvals. | **No** | **No** (forwards 100% inside `postInteraction`) |
| **`AchLimitFiller`** | [`0x9FD2…7596`](https://arc.etherscan.io/address/0x9FD2abd409d4972E059a252f3d5B54F129B77596) (block `36523420`) | [`0x6E9F…458A`](https://basescan.org/address/0x6E9FC8d50f6630DC037d2ab737BBBD9bca41458A) (block `70823333`) | **Custom (~472 LOC)** stateless flash-callback helper used exclusively by AchSwap's fallback keeper EOAs. Public bots never need to call it. | **No** | **No** (resting balance = `0`, approvals reset to `0`) |
| **`AchStopPrice`** | [`0x000000000db0…9a6a`](https://arc.etherscan.io/address/0x000000000db0F062aC0C35c13FFE7556D84a9a6a) (block `38615355`) | [`0x000000000db0…9a6a`](https://basescan.org/address/0x000000000db0F062aC0C35c13FFE7556D84a9a6a) (block `76051732`) | **Custom.** Prices orders with a stop loss from Chainlink at the moment they fill. Same address on both chains via CreateX `deployCreate3`. See [take profit and stop loss](#6-take-profit-and-stop-loss). | **No** | **No** (it only answers a price) |

All seven newly deployed contracts (4 on Arc, 3 on Base) were compiled with `solc 0.8.30` (`viaIR: true`, `optimizerRuns: 1_000_000`, `evmVersion: cancun`) and are **source-verified on Etherscan V2 (ArcScan & BaseScan) and Sourcify**.

### Arc LOP diff vs upstream 1inch v4.3.5 {#exact-diff-of-achlimitorderprotocol-vs-upstream-1inch-lop-v435-arc-only}

On Base Mainnet, AchSwap reuses 1inch's existing canonical deployment `0x111111125421cA6dc452d289314280a0f8842A65` directly — **zero bytes deployed**.

On Arc Mainnet (where 1inch has no deployment), `AchLimitOrderProtocol` inherits verbatim `OrderMixin` (`vendor/1inch/OrderMixin.sol` v4.3.5) with exactly three constructor/governance adjustments and **zero edits to order matching, EIP-712 hashing, signature verification, invalidators, or transfers**:
1. **EIP-712 domain:** `EIP712("AchSwap Limit Orders", "4")` so Arc signatures can never collide with any other protocol or chain.
2. **CreateX vanity deployment with Safe owner from block 0:** Deployed via CreateX (`0xba5Ed099633D3B313e4D5F7bdc1305d3c28ba5Ed`) guarded salt to an 8-leading-zero vanity address (`0x00000000889E547Cee4774354dF428D4eD9C2aeB`). Explicit `initialOwner_` passes ownership straight to the AchSwap Safe (`0x0dbd…BCf0`) in the constructor via `Ownable2Step` (with `renounceOwnership()` permanently disabled).
3. **Unstoppable cancellations:** `cancelOrder`, `cancelOrders`, `bitsInvalidateForOrder`, and `increaseEpoch` remain callable even if `pause()` is active so makers can always cancel open orders on chain.

### Exact security invariants of `AchFeeTakerV2`

- **Identical quote vs settlement math:** `_getMakingAmount`, `_getTakingAmount`, and `_getFeeAmounts` all evaluate the same live governed `protocolFee1e5` (calling `AmountGetterBase` directly to avoid double fee application), so getter estimates and `postInteraction` splits never diverge.
- **Governed `0%`–`0.50%` fee with 48h Safe-approved timelock on increases:** Initialized at **`0.01%`** (`10 / 100,000`) with an immutable **`MAX_FEE_1E5 = 500`** (`0.50%`) ceiling. Deployer (`feeProposer = 0x5820…DC11`) or Safe (`owner`) can lower the fee immediately (down to `0%`, cancelling any pending increase). Raising the fee requires a request (`requestFeeChange`), an explicit Safe multisig approval matching the exact requested rate (`approveFeeIncrease(expectedNewFee1e5)`), a mandatory **48-hour** cooldown, and a final `releaseFeeIncrease()` call.
- **Permissionless toggle locked in signature:** When an order encodes `extraData[6] == 0x00` (0 whitelist entries), any `taker` on Earth can fill immediately (`0s` head-start) without holding an access token, while the `AchFeeTakerV2` address, fee parameter, Safe recipient, and open-whitelist byte remain cryptographically pinned inside `order.salt` (low 160 bits = `keccak256(extension)`). When `extraData[6] > 0`, upstream 1inch whitelist + access-token checks run unchanged.
- **No resting balances:** 100% of `takingAmount` received from LOP v4 is split and transferred out inside `postInteraction` in the same transaction (`0%` skips the Safe transfer cleanly).

### Exact security invariants of `AchLimitFiller` (Threat model for compromised keeper keys)

Even in the worst-case scenario where a keeper private key (`LIMIT_KEEPER_PRIVATE_KEY`) is completely compromised:

1. **$0 of user funds are at risk:** Makers never approve `AchLimitFiller` or any keeper EOA. The keeper can only submit valid EIP-712 orders that makers already signed, at or better than each maker's signed limit price, and LOP v4 enforces exact `makingAmount` / `takingAmount`, expiry, epoch, and remaining fill balance on chain.
2. **Immutable 2-target swap allowlist:** `ACH_ROUTE_EXECUTOR` and `KYBER_ROUTER` are `immutable` constructor constants — there is no setter, no LI.FI target, and no arbitrary external call target. Even the Safe owner cannot add a third router to `AchLimitFiller`.
3. **Transient callback pinning (EIP-1153):** `ReentrancyGuardTransient` + `transient` slots (`_inFill`, `_expectedOrderHash`, `_expectedSwapTarget`, `_expectedSwapCalldataHash`, `_preMakerBal`) guarantee `takerInteraction` can only be invoked by `LIMIT_ORDER_PROTOCOL` during an active `fillOrder`/`fillContractOrder` call for that exact `orderHash` and `keccak256(swapCalldata)`.
4. **Fee-on-transfer & pre-existing dust immunity:** Inside `takerInteraction`, the contract checks `actualReceived >= makingAmount` (`FeeOnTransferUnsupported()` if short), resets router approval to `0` after the swap, checks `postMakerBal >= preMakerBal` and `postTakerBal >= preTakerBal` (`BalanceDecreased()`), and enforces `surplus >= minSurplus` (`InsufficientSurplus()`).
5. **1-tx containment:** The `operator` EOA (`0x5820…DC11`) can immediately `pause()` or `removeKeeper()` in 1 transaction without waiting for Safe multisig quorum, but can never `addKeeper()`, `unpause()`, or call `rescueTokens`/`rescueEth` (Safe owner only).
6. **No `receive()` / `fallback()`:** Keeper routes always output ERC-20 (`WETH` on Base, `0x3600` USDC on Arc) — never raw native ETH — eliminating unexpected ETH stuck-fund vectors.

### Key auditing subtleties verified in production

- **`rawRemainingInvalidatorForOrder` vs `remainingInvalidatorForOrder`:** On 1inch LOP v4.3.5, calling `remainingInvalidatorForOrder(maker, orderHash)` **reverts** with `RemainingInvalidatedOrder()` for every brand-new untouched order (whose storage slot is `0`). All off-chain indexers, API validators, and keepers must read **`rawRemainingInvalidatorForOrder(maker, orderHash)`** and decode `0 -> makingAmount` (untouched), `1 -> 0` (filled/cancelled), otherwise `remaining = (2^256 - 1) ^ raw`.
- **EIP-1271 smart wallets & `skipMakerPermit`:** Base canonical 1inch LOP v4 (`0x1111…2A65`) lacks ERC-7597 contract-wallet permit handling. Both the orderbook API and `AchLimitFiller` reject `makerPermit` extensions and set `_SKIP_ORDER_PERMIT_FLAG` (`1 << 253`) on smart-wallet fills (`fillContractOrderArgs`), requiring standard ERC-20 `allowance(maker, LOP)` instead.
- **Cancel vs fill event disambiguation:** On LOP v4, `OrderCancelled(orderHash)` marks an order cancelled, whereas `OrderFilled(orderHash, remainingAmount)` emits `remainingAmount == 0` when fully filled. The orderbook sync and keeper listener track both topics distinctly so cancelled orders are never mislabeled as filled.
- **Cumulative maker balance & allowance validation:** When a maker submits multiple open orders selling the same `makerAsset`, the orderbook verifies both `balanceOf(maker) >= sum(openRemaining + newMaking)` and `allowance(maker, LOP) >= sum(openRemaining + newMaking)` so a single wallet cannot flood the orderbook with unbacked ghost orders.

---

## 3. Exact mathematical specification

### Maker target and settlement fee

Sign the maker's **net target** as `order.takingAmount`. Set `order.receiver` to `AchFeeTakerV2` (`0x00000000c937a3d8ae5260F563C043f336612407` on both Arc and Base). The orderbook rejects a zero receiver. During settlement the protocol transfers the gross payment to the fee taker, which pays the Safe and forwards the remainder to the maker.

For public orders with the default **0.01%** (`10 / 100,000`) fee (governed range `0%`–`0.50%`), a 100% integrator share and no resolver fee, a maker-amount fill uses the following calculations in token base units (with live on-chain `f = protocolFee1e5`, currently `10`):

1. For a fill of `m` maker units, the base amount is `ceil(m * order.takingAmount / order.makingAmount)`.
2. The amount getter charges the taker `gross = ceil(base * (100000 + f) / 100000)` (`100010 / 100000` at `0.01%`). Do not apply this multiplier before signing.
3. The post-interaction sends `floor(gross * f / (100000 + f))` to the Safe. The maker receives the rest. Rounding applies separately to each fill.

Selling 1 USDC for a target of 0.93 EURC at `0.01%` means signing `makingAmount = 1000000` and `takingAmount = 930000`. On a full fill, the taker pays 930093 EURC units. The Safe receives 93 and the maker receives 930000.

### Partial fills and remaining amounts

For these multiple-fill orders, `rawRemainingInvalidatorForOrder(maker, orderHash)` returns zero before the first fill. Otherwise take its 256-bit bitwise complement. An exhausted or cancelled order has all bits set and decodes to zero.

### 256-bit `MakerTraits` layout & Extension salt binding

Every order packs all execution rules into a single `uint256 makerTraits` word:

$$
\text{makerTraits} = \text{flags}_{[255..247]} \;\lor\; (\text{series} \ll 160) \;\lor\; (\text{epoch} \ll 120) \;\lor\; (\text{expiry} \ll 80) \;\lor\; (\text{allowedSender} \bmod 2^{80})
$$

| Bits | Width | Field | AchSwap default |
| --- | ---: | --- | --- |
| `255` | 1 | `NO_PARTIAL_FILLS_FLAG` | `0` (partial fills enabled) |
| `254` | 1 | `ALLOW_MULTIPLE_FILLS_FLAG` | `1` (multiple partial fills allowed) |
| `252` | 1 | `PRE_INTERACTION_CALL_FLAG` | `0` |
| `251` | 1 | `POST_INTERACTION_CALL_FLAG` | `1` (invokes `AchFeeTakerV2`) |
| `250` | 1 | `NEED_CHECK_EPOCH_MANAGER_FLAG` | `1` (enables 1-tx `increaseEpoch(0)` cancel-all) |
| `249` | 1 | `HAS_EXTENSION_FLAG` | `1` (binds `extension` hash into `salt`) |
| `248` | 1 | `USE_PERMIT2_FLAG` | `0` (standard ERC-20 allowance on LOP v4) |
| `247` | 1 | `UNWRAP_WETH_FLAG` | `1` when Base `takerAsset == WETH` & user wants native ETH; `0` otherwise |
| `199..160` | 40 | `series` | `0` |
| `159..120` | 40 | `nonceOrEpoch` | Maker's current `epoch(maker, 0)` |
| `119..80` | 40 | `expiry` | Unix timestamp (`now + ttl`, max 90 days) |
| `79..0` | 80 | `allowedSender` | `0` (any taker / public keeper) |

Because `HAS_EXTENSION_FLAG` is `1`, LOP v4 strictly requires the low 160 bits of `order.salt` to equal the `keccak256` hash of `extension`:

$$
\text{order.salt} = (\text{random}_{96} \ll 160) \;\lor\; \left(\operatorname{uint256}(\operatorname{keccak256}(\text{extension})) \bmod 2^{160}\right)
$$

This cryptographically locks the `AchFeeTakerV2` contract address, the live fee parameter (default `0.01%`), the AchSwap Safe recipient, and the `0x00` open-whitelist byte into the maker's EIP-712 signature — **no intermediary can strip or alter the fee or whitelist**.

### Fat-finger guard & keeper profitability inequalities

For a live market price `P_mkt` (quoted in quote per 1 base) and a user's limit price `P_lim`, the signed worse-than-market deviation in basis points is:

$$
\text{worseBps} = \begin{cases} \dfrac{P_{\text{lim}} - P_{\text{mkt}}}{P_{\text{mkt}}} \cdot 10{,}000 & \text{for Buy orders} \\[10pt] \dfrac{P_{\text{mkt}} - P_{\text{lim}}}{P_{\text{mkt}}} \cdot 10{,}000 & \text{for Sell orders} \end{cases}
$$

- Warning threshold: `worseBps > 25 bp` (`0.25%`).
- Hard rejection threshold: `worseBps > fatFingerMaxBps` (default `500 bp` = `5.00%`, configurable in `/admin`).

An execution route producing `RouterOut(m)` taker tokens is submitted by a keeper if and only if:

$$
\text{surplus} = \text{RouterOut}(m) - t_{\text{fill}} \ge \text{minSurplus} > 0, \qquad \text{USD}(\text{surplus}) \ge G_{\text{L2+L1}} \cdot \gamma
$$

where `G_L2+L1` includes Base's OP-Stack `GasPriceOracle` L1 data fee and `γ = 1.0` for AchSwap's fallback keeper (gas recovery only, zero extra keeper profit margin).

---

## 4. How external developers, wallets & bots can integrate

AchSwap's Limit Order Protocol is **completely permissionless on chain**. Any wallet, dApp, aggregator, solver, or MEV searcher can create orders, read the public orderbook, or fill orders directly on chain with **0-second head-start**.

### Contract addresses & EIP-712 domains

| Network | `chainId` | Verifying contract (LOP v4) | EIP-712 `name` | EIP-712 `version` | `AchFeeTakerV2` |
| --- | ---: | --- | --- | --- | --- |
| **Arc Mainnet** | `5042` | `0x00000000889E547Cee4774354dF428D4eD9C2aeB` | `AchSwap Limit Orders` | `4` | `0x00000000c937a3d8ae5260F563C043f336612407` |
| **Base Mainnet** | `8453` | `0x111111125421cA6dc452d289314280a0f8842A65` | `1inch Aggregation Router` | `6` | `0x00000000c937a3d8ae5260F563C043f336612407` |

> **Important:** You do **not** need `AchLimitFiller` to fill orders as an external searcher or integrator. `AchLimitFiller` is allowlisted to AchSwap's fallback keeper EOAs only; external bots call `fillOrderArgs` / `fillContractOrderArgs` directly on the Limit Order Protocol contract using their own filler contract or inventory.

### A. Creating & signing a limit order (TypeScript / `ethers` v6)

This example signs an Arc order using ethers v6. Approve the Arc limit order protocol for the maker asset before settlement. The fee taker needs no maker approval. The example uses the six-decimal ERC-20 representation of USDC.

The 32-byte header stores eight cumulative byte offsets from the start of the payload. Each offset occupies 32 bits, starting with slot zero in the least significant bits. For an open order without a permit, the seven fee bytes encode the integrator fee, share, resolver fee, discount and zero whitelist count.

| Slots | Payload in order | Bytes per slot |
| --- | --- | --- |
| 2 and 3 (amount getters) | Fee taker address, fee data | 27 |
| 7 (post-interaction) | Fee taker address, zero custom-receiver flag, integrator recipient, protocol recipient, fee data | 68 |
| 0, 1, 4, 5 and 6 | Empty | 0 |

Both recipients are the Safe. Bind the entire 154-byte extension to the order salt. Put both code blocks below in the same TypeScript module.

```ts
import {
  Contract,
  type Signer,
  concat,
  getAddress,
  hexlify,
  keccak256,
  randomBytes,
  toBeHex,
  zeroPadValue,
} from "ethers";

const ARC_LOP = "0x00000000889E547Cee4774354dF428D4eD9C2aeB";
const ARC_FEE_TAKER = "0x00000000c937a3d8ae5260F563C043f336612407";
const ACHSWAP_SAFE = "0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0";

function packExtension(fee1e5: bigint): string {
  const feeData = concat([
    toBeHex(fee1e5, 2), // live protocolFee1e5 in units of 1/100000 (10 = 0.01%)
    toBeHex(100, 1),    // 100% to the integrator
    toBeHex(0, 2),      // resolver fee
    toBeHex(0, 1),      // whitelist discount
    toBeHex(0, 1),      // empty whitelist
  ]);
  const getter = concat([ARC_FEE_TAKER, feeData]);
  const post = concat([ARC_FEE_TAKER, "0x00", ACHSWAP_SAFE, ACHSWAP_SAFE, feeData]);
  const fields = ["0x", "0x", getter, getter, "0x", "0x", "0x", post];
  let cumulative = 0n;
  let offsets = 0n;
  for (let i = 0; i < 8; i++) {
    cumulative += BigInt((fields[i].length - 2) / 2);
    offsets |= cumulative << BigInt(32 * i);
  }
  return concat([zeroPadValue(toBeHex(offsets), 32), ...fields]);
}

export async function signArcOrder(signer: Signer, currentEpoch: bigint, fee1e5: bigint) {
  const makerAddress = getAddress(await signer.getAddress());
  if (fee1e5 < 0n || fee1e5 > 500n) throw new Error("Unexpected governed fee");
  const extension = packExtension(fee1e5);
  const extHash160 = BigInt(keccak256(extension)) & ((1n << 160n) - 1n);
  const rand96 = BigInt(hexlify(randomBytes(12)));
  const salt = (rand96 << 160n) | extHash160;

  const expiry = BigInt(Math.floor(Date.now() / 1000) + 86400); // 24h
  const makerTraits =
    (1n << 254n) | // ALLOW_MULTIPLE_FILLS
    (1n << 251n) | // POST_INTERACTION_CALL
    (1n << 250n) | // NEED_CHECK_EPOCH_MANAGER
    (1n << 249n) | // HAS_EXTENSION
    (currentEpoch << 120n) |
    (expiry << 80n);

  const takingAmount = 930_000n; // Net EURC target. The amount getter adds the fee.

  const order = {
    salt: salt.toString(),
    maker: makerAddress,
    receiver: ARC_FEE_TAKER,
    makerAsset: "0x3600000000000000000000000000000000000000", // Arc USDC
    takerAsset: "0xbEf5f6d51CB62b58e6A8f77868681825C6fe21c1", // Arc EURC
    makingAmount: "1000000", // 1.00 USDC
    takingAmount: takingAmount.toString(),
    makerTraits: makerTraits.toString(),
  };

  const domain = {
    name: "AchSwap Limit Orders",
    version: "4",
    chainId: 5042,
    verifyingContract: ARC_LOP,
  };

  const types = {
    Order: [
      { name: "salt", type: "uint256" },
      { name: "maker", type: "address" },
      { name: "receiver", type: "address" },
      { name: "makerAsset", type: "address" },
      { name: "takerAsset", type: "address" },
      { name: "makingAmount", type: "uint256" },
      { name: "takingAmount", type: "uint256" },
      { name: "makerTraits", type: "uint256" },
    ],
  };

  const signature = await signer.signTypedData(domain, types, order);
  return { chainId: domain.chainId, order, extension, signature };
}
```

Call `publishArcOrder` only when you intend to place the order. If the fee changes before submission, review the new fee and sign a fresh order. Never reuse a signature with a different extension. The example reads the live fee and current epoch for series zero, requests a signature and submits the payload.

```ts
export async function publishArcOrder(signer: Signer) {
  const provider = signer.provider;
  if (!provider || (await provider.getNetwork()).chainId !== 5042n) {
    throw new Error("Connect the signer to Arc mainnet");
  }
  const lop = new Contract(ARC_LOP, ["function epoch(address,uint96) view returns (uint256)"], provider);
  const taker = new Contract(ARC_FEE_TAKER, ["function protocolFee1e5() view returns (uint16)"], provider);
  const [epoch, fee1e5] = await Promise.all([
    lop.epoch(await signer.getAddress(), 0),
    taker.protocolFee1e5(),
  ]);
  const payload = await signArcOrder(signer, epoch, fee1e5);
  const response = await fetch("https://trade.achswap.app/api/limit-orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error("Order rejected with HTTP " + response.status);
  return response.json();
}
```

### B. Filling orders permissionlessly as a public keeper / MEV bot

Any external searcher or solver can poll AchSwap's public orderbook and fill orders directly on chain with **0-second delay**:

1. **Poll active orders:**
   ```http
   GET https://trade.achswap.app/api/limit-orders/book?chainId=5042&limit=100
   GET https://trade.achswap.app/api/limit-orders/book?chainId=8453&limit=100
   ```
   Optional filters: `&makerAsset=0x...&takerAsset=0x...&cursor=...`.

2. **Check live remaining amount on chain** (always use `rawRemainingInvalidatorForOrder`):
   ```solidity
   uint256 raw = ILimitOrderProtocol(lop).rawRemainingInvalidatorForOrder(maker, orderHash);
   uint256 remaining = raw == 0 ? order.makingAmount : ~raw;
   ```

3. **Fill atomically via `fillOrderArgs` (EOA maker) or `fillContractOrderArgs` (EIP-1271 maker):**
   - Pack `takerTraits` with:
     - bit `255` (`_MAKER_AMOUNT_FLAG`) = `1` to specify `makingAmount` to fill,
     - bit `253` (`_SKIP_ORDER_PERMIT_FLAG`) = `1` for EIP-1271 contract orders,
     - bits `[247..224]` = `extension.length`,
     - bits `[223..200]` = `interaction.length` (if your filler contract implements `ITakerInteraction.takerInteraction` to flash-swap `makerAsset -> takerAsset` with zero upfront capital!).
   - Pass `args = abi.encodePacked(extension, interaction)`.
   - Inside `takerInteraction(...)`, use the callback's `takingAmount` for the exact protocol approval. It includes the fee for this fill and differs from the maker's signed net target.

### C. Public Orderbook REST API summary

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/limit-orders` | `POST` | Validate and publish a signed EOA or EIP-1271 limit order (`{ chainId, order, extension, signature }`). A buy can bring the order that sells it again in `attached: { order, extension, signature }`. |
| `/api/limit-orders` | `GET` | Fetch a maker wallet's open, partial, filled, cancelled, and expired orders + fills (`?maker=0x...&chainId=&status=`). Orders with a stop loss only with `&include=stop`. |
| `/api/limit-orders/book` | `GET` | Public active orderbook for keepers/bots (`?chainId=5042\|8453&makerAsset=&takerAsset=&limit=&cursor=`). Remains readable even if new order creation is paused. Orders with a stop loss only with `&include=stop`. |
| `/api/limit-orders/:orderHash/sync` | `POST` | Request an immediate on-chain state refresh after a fill or cancellation transaction. |
| `/api/limit-orders/cancel-calldata` | `GET` | Build ready-to-sign `cancelOrder`, `cancelOrders` (a buy and what waits for it) or `increaseEpoch(0)` calldata for the chain's Limit Order Protocol. |
| `/api/limit-orders/status` | `GET` | Active feature status, live on-chain `AchFeeTakerV2` fees, configured minimums (`$1` default), fat-finger cap, and deployed contract addresses. `tpSl` lists, per chain, the coins with a stop loss, their discount and Chainlink's price now. |

---

## 5. Governance & emergency controls

| Role | Address | Capabilities | Cannot do |
| --- | --- | --- | --- |
| **Safe Owner (`Ownable2Step`)** | `0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0` | `pause()` / `unpause()` on `AchLimitOrderProtocol` (Arc) and `AchLimitFiller`; `addKeeper` / `removeKeeper` / `setOperator` / `rescueTokens` on `AchLimitFiller`; `approveFeeIncrease` (starts 48h cooldown, max `0.50%`), `releaseFeeIncrease`, `decreaseFee`, `cancelFeeIncrease`, and `setFeeProposer` on `AchFeeTakerV2`. | Move maker funds, alter signed prices, raise fee above `0.50%` or bypass the 48h increase cooldown, block maker cancellations, add new swap targets to `AchLimitFiller`, or `renounceOwnership()`. |
| **Safe Owner on `AchStopPrice`** | `0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0` | Add a pair (`addPair`). | Change or remove a pair, change a signed order, pause the contract, move funds, or renounce ownership. |
| **Deployer / Operator (EOA)** | `0x5820cdcEE868F395eB26fA9b00123f4b7530DC11` | 1-tx emergency `pause()` or `removeKeeper()` on `AchLimitFiller`; lower `AchFeeTakerV2` fee immediately (`decreaseFee` / `requestFeeChange`, down to `0%`), submit a fee increase request (`requestFeeChange`), cancel a pending request, or release an already Safe-approved increase after 48h. | Approve a fee increase unlock (Safe-only), raise fee above `0.50%`, `addKeeper()`, `unpause()`, `rescueTokens()`, or touch `AchLimitOrderProtocol`. |
| **Admin Panel (`/admin`)** | Live runtime settings | Toggle `arcLimitOrders`, `baseLimitOrders`, `limitReferenceKeeper`; tune `limitOrderMinUsdArc` / `limitOrderMinUsdBase` (`$1` default), `limitOrderFatFingerMaxBps` (`500 bp`), `limitOrderMaxOpenPerWallet` (`20`), `limitOrderFallbackDelayMs` (`2000 ms`), and `limitKeeperMaxDailyFailedGasUsd` (`$10`). | Stop public keepers from filling already-signed valid orders on chain (decentralized settlement remains open). |

---

## 6. Take profit and stop loss

`AchStopPrice` (`0x000000000db0F062aC0C35c13FFE7556D84a9a6a` on both chains) is an amount getter behind `AchFeeTakerV2`. One signed order holds both prices and one remaining balance, so only one of them can sell any part of it. Makers approve nothing new. Orders without a stop loss do not use it.

At every fill it compares Chainlink's price of the coin, divided by Chainlink's price of USDC, with the signed trigger:

| Chainlink's price | The maker receives, after the protocol fee |
| --- | --- |
| At or below the trigger | That price less the signed discount (0–3%), and never less than the signed floor |
| Above the trigger, or no usable price | The signed take-profit amount. Without a take profit the fill reverts with `NotActive` |

- **`order.takingAmount` is the floor, not the price.** It is the least the order may ever bring. The trigger and the take profit are in the extension.
- **The floor has a lower limit.** The contract refuses an order whose floor is under half of its worth at the trigger, whatever a price feed answers.
- **All rounding is in the maker's favour,** so splitting a fill never pays less.
- **Nothing records that a price was crossed.** If the price recovers before a fill, the stop loss is off again.
- **No usable price** means: a failed or short answer, a price that is zero, negative, too old or from the future, a USDC price of $1.05 or more, or on Base the first hour after the sequencer came back.

### Terms in the extension

Both amount slots (2 and 3) hold `AchFeeTakerV2 (20 bytes) ‖ fee data (7) ‖ AchStopPrice (20) ‖ terms (33)`:

| Bytes | Field |
| --- | --- |
| 1 | Version, `0x01` |
| 2 | Pair id, see the tables below |
| 14 | Trigger: USDC for one coin × 10^18 |
| 14 | Take profit: net USDC base units for the whole order, `0` for none |
| 2 | Discount in basis points, `300` at most |

### Filling one

1. Read the book with `include=stop`. Orders with a stop loss carry `kind` (`tp_sl` or `stop`) and a `stop` object with `trigger`, `takeProfit`, `discountBps` and `floor`.
2. Ask the contract for the price of your fill: `preview(order, amount, terms)` on `AchStopPrice` gives what the maker must receive and which price applies. `AchFeeTakerV2.getTakingAmount(...)` gives what you pay, fee included.
3. Name the amount you **sell for the maker** (bit `255` of `takerTraits` = `1`). Naming the amount to pay reverts with `SellAmountOnly`.
4. Set the threshold in `takerTraits`: the price can move between your quote and your transaction.

### An order that waits for a buy

The sale attached to a buy carries the protocol's own condition `eq(2^256 - 1, rawRemainingInvalidatorForOrder(maker, buyOrderHash))`, so it cannot fill before the buy has filled completely. On chain a cancelled buy leaves the same mark as a filled one. Two rules follow:

- Cancel both in one transaction, with `cancelOrders` or `increaseEpoch(0)`. AchSwap always does.
- AchSwap keeps the signature of a waiting order to itself, and lists the order only once the buy has really filled.

### Pairs

The list is part of the contract. The Safe can add a pair, and nobody can change or remove one, so an order that is signed keeps its price source. New orders may use the pairs that are switched on: read `tpSl` from `/api/limit-orders/status`. Every pair sells for USDC.

**Base Mainnet (`8453`)**

| Id | Coin | Token | Chainlink feed | Oldest price accepted | Usual discount |
| ---: | --- | --- | --- | ---: | ---: |
| 1 | WETH | [`0x4200000000000000000000000000000000000006`](https://basescan.org/address/0x4200000000000000000000000000000000000006) | ETH/USD [`0x50015f8b17fb2C290Dde41fDc246ed0dcEE93a8b`](https://basescan.org/address/0x50015f8b17fb2C290Dde41fDc246ed0dcEE93a8b) | 1,800 s | 50 bps |
| 2 | cbBTC | [`0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf`](https://basescan.org/address/0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf) | cbBTC/USD [`0x07DA0E54543a844a80ABE69c8A12F22B3aA59f9D`](https://basescan.org/address/0x07DA0E54543a844a80ABE69c8A12F22B3aA59f9D) | 1,800 s | 75 bps |
| 3 | WBTC | [`0x0555E30da8f98308EdB960aa94C0Db47230d2B9c`](https://basescan.org/address/0x0555E30da8f98308EdB960aa94C0Db47230d2B9c) | WBTC/USD [`0xCCADC697c55bbB68dc5bCdf8d3CBe83CdD4E071E`](https://basescan.org/address/0xCCADC697c55bbB68dc5bCdf8d3CBe83CdD4E071E) | 1,800 s | 50 bps |
| 4 | cbETH | [`0x2Ae3F1Ec7F1F5012CFEab0185bfc7aa3cf0DEc22`](https://basescan.org/address/0x2Ae3F1Ec7F1F5012CFEab0185bfc7aa3cf0DEc22) | cbETH/USD [`0xd7818272B9e248357d13057AAb0B417aF31E817d`](https://basescan.org/address/0xd7818272B9e248357d13057AAb0B417aF31E817d) | 1,800 s | 50 bps |
| 5 | tBTC | [`0x236aa50979D5f3De3Bd1Eeb40E81137F22ab794b`](https://basescan.org/address/0x236aa50979D5f3De3Bd1Eeb40E81137F22ab794b) | tBTC/USD [`0x6D75BFB5A5885f841b132198C9f0bE8c872057BF`](https://basescan.org/address/0x6D75BFB5A5885f841b132198C9f0bE8c872057BF) | 90,000 s | 100 bps |
| 6 | AERO | [`0x3f5bF3EdAc59d650D8fDf9657a71F2f904A3a4Ee`](https://basescan.org/address/0x3f5bF3EdAc59d650D8fDf9657a71F2f904A3a4Ee) | AERO/USD [`0x4EC5970fC728C5f65ba413992CD5fF6FD70fcfF0`](https://basescan.org/address/0x4EC5970fC728C5f65ba413992CD5fF6FD70fcfF0) | 90,000 s | 100 bps |
| 7 | MORPHO | [`0xBAa5CC21fd487B8Fcc2F632f3F4E8D37262a0842`](https://basescan.org/address/0xBAa5CC21fd487B8Fcc2F632f3F4E8D37262a0842) | MORPHO/USD [`0xe95e258bb6615d47515Fc849f8542dA651f12bF6`](https://basescan.org/address/0xe95e258bb6615d47515Fc849f8542dA651f12bF6) | 90,000 s | 100 bps |
| 8 | VIRTUAL | [`0x0b3e328455c4059EEb9e3f84b5543F74E24e7E1b`](https://basescan.org/address/0x0b3e328455c4059EEb9e3f84b5543F74E24e7E1b) | VIRTUAL/USD [`0xEaf310161c9eF7c813A14f8FEF6Fb271434019F7`](https://basescan.org/address/0xEaf310161c9eF7c813A14f8FEF6Fb271434019F7) | 90,000 s | 100 bps |
| 9 | AAVE | [`0x63706e401c06ac8513145b7687A14804d17f814b`](https://basescan.org/address/0x63706e401c06ac8513145b7687A14804d17f814b) | AAVE/USD [`0x3d6774EF702A10b20FCa8Ed40FC022f7E4938e07`](https://basescan.org/address/0x3d6774EF702A10b20FCa8Ed40FC022f7E4938e07) | 90,000 s | 100 bps |
| 10 | LINK | [`0x88Fb150BDc53A65fe94Dea0c9BA0a6dAf8C6e196`](https://basescan.org/address/0x88Fb150BDc53A65fe94Dea0c9BA0a6dAf8C6e196) | LINK/USD [`0x17CAb8FE31E32f08326e5E27412894e49B0f9D65`](https://basescan.org/address/0x17CAb8FE31E32f08326e5E27412894e49B0f9D65) | 90,000 s | 100 bps |
| 11 | PAXG | [`0xe904AEA5E1b110c9174728fA2efFc8aeD19E98Ef`](https://basescan.org/address/0xe904AEA5E1b110c9174728fA2efFc8aeD19E98Ef) | PAXG/USD [`0xd49c546D32D5472a7F7704EC183128512a1B2fcb`](https://basescan.org/address/0xd49c546D32D5472a7F7704EC183128512a1B2fcb) | 90,000 s | 100 bps |

**Arc Mainnet (`5042`)**

| Id | Coin | Token | Chainlink feed | Oldest price accepted | Usual discount |
| ---: | --- | --- | --- | ---: | ---: |
| 1 | cirBTC | [`0x171A4217b86A807A64eB94757Db6849fb4bDbAA0`](https://arc.etherscan.io/address/0x171A4217b86A807A64eB94757Db6849fb4bDbAA0) | BTC/USD [`0xa109B535C70C8Be9995be64Bb6751AcDB27e03De`](https://arc.etherscan.io/address/0xa109B535C70C8Be9995be64Bb6751AcDB27e03De) | 90,000 s | 50 bps |
| 2 | WETH | [`0x128cC466B61f542da60c70e3aA11c10e19B84EDB`](https://arc.etherscan.io/address/0x128cC466B61f542da60c70e3aA11c10e19B84EDB) | ETH/USD [`0x50FCDD99D6762D1C170DC6A9111db944AEE6D364`](https://arc.etherscan.io/address/0x50FCDD99D6762D1C170DC6A9111db944AEE6D364) | 90,000 s | 100 bps |

See also [Limit orders user guide](/achswap/limit-orders), [Contract addresses](/technical/contract-addresses), [Fees](/technical/fee-structure), and [Security](/technical/security).
