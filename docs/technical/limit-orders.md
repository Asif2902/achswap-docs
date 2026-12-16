---
sidebar_position: 7
title: Limit orders architecture & audit deep dive
sidebar_label: Limit orders
description: "Complete technical specification, audit boundary breakdown (reused 1inch LOP v4.3.5 vs custom AchFeeTaker & AchLimitFiller), exact mathematical proofs, Mermaid architecture diagrams, and permissionless ERC integrator guide for AchSwap Limit Orders on Arc (5042) and Base (8453)."
---

# Limit orders architecture, audit deep dive & integrator guide

AchSwap Limit Orders provide **non-custodial, zero-lockup, partial-fill-enabled** limit order settlement on **Arc Mainnet (`5042`)** and **Base Mainnet (`8453`)**. The design deliberately minimizes custom Solidity code: core order verification, replay protection, epoch invalidation, and atomic ERC-20 settlement run on **verbatim audited 1inch Limit Order Protocol v4.3.5** bytecode, while custom code is confined to a ~98-line fee-taking extension (`AchFeeTaker`) and a stateless fallback keeper helper (`AchLimitFiller`) that makers **never approve**.

---

## 1. Visual architecture & hierarchy

### Contract inheritance, governance & custody hierarchy

```mermaid
flowchart TD
  SAFE["AchSwap Treasury Safe (Ownable2Step Owner)<br/>0x0dbd...BCf0"]
  OP["Containment Operator EOA<br/>0x5820...DC11 (pause / removeKeeper only)"]

  subgraph REUSED["Reused Audited Settlement Layer (Users Approve ONLY This)"]
    LOP_BASE["Base (8453): Canonical 1inch LOP v4<br/>0x1111...2A65 (100% unchanged upstream)"]
    LOP_ARC["Arc (5042): AchLimitOrderProtocol<br/>0x00000000889E...2aeB (verbatim OrderMixin v4.3.5)"]
  end

  subgraph CUSTOM["Minimal Custom Contracts (Zero User Custody / Zero User Approvals)"]
    FEE["AchFeeTaker (~98 LOC)<br/>Inherits verbatim 1inch FeeTaker v4.3.5<br/>0.05% fee to Safe + 0s open fills"]
    FILL["AchLimitFiller (~472 LOC)<br/>Stateless flash-callback keeper helper<br/>Immutable 2-target swap allowlist"]
  end

  subgraph ROUTERS["Immutable Allowlisted Swap Targets (Filler Only)"]
    ACH["AchRouteExecutorV3 (Arc) /<br/>AchRouteExecutorBase (Base)"]
    KYB["KyberSwap MetaAggregationRouterV2"]
  end

  SAFE -->|"Owner (pause/unpause, addKeeper, rescue)"| LOP_ARC
  SAFE -->|"Owner (2-step)"| FEE
  SAFE -->|"Owner (2-step)"| FILL
  OP -.->|"1-tx emergency pause / removeKeeper"| FILL

  LOP_ARC -->|"postInteraction callback"| FEE
  LOP_BASE -->|"postInteraction callback"| FEE
  FILL -->|"fillOrderArgs / fillContractOrderArgs"| LOP_ARC
  FILL -->|"fillOrderArgs / fillContractOrderArgs"| LOP_BASE
  FILL -->|"exact makingAmount swap"| ACH
  FILL -->|"exact makingAmount swap"| KYB
```

### Atomic fill settlement sequence

```mermaid
sequenceDiagram
  actor Maker
  participant Book as Public Orderbook (/api/limit-orders)
  participant Keeper as Public Bot (0s) or Fallback Keeper (2.5s)
  participant Filler as AchLimitFiller (or Bot's Own Contract)
  participant LOP as Limit Order Protocol v4
  participant DEX as Allowlisted DEX Router
  participant Fee as AchFeeTaker
  participant Safe as AchSwap Safe

  Note over Maker,Book: Off-chain ($0 gas) — Funds stay in Maker's wallet
  Maker->>Book: Submit EIP-712 signed Order + AchFeeTaker Extension
  Book->>Book: Verify sig (EOA / EIP-1271), balance, allowance, epoch, $1 min, fat-finger guard

  Note over Keeper,Safe: On-chain atomic fill (single tx — reverts completely if any invariant fails)
  Keeper->>Filler: fillOrder(params) / fillContractOrder(params)
  Filler->>LOP: fillOrderArgs(order, r, vs, amount, takerTraits, args)
  LOP->>LOP: Check paused, expiry, epoch, RemainingInvalidator, EIP-712 / EIP-1271 sig
  LOP->>Maker: transferFrom(maker, Filler, makingAmount)
  LOP->>Filler: takerInteraction(order, extension, orderHash, taker, makingAmount, takingAmount)
  Filler->>Filler: Assert received makerAsset delta >= makingAmount (blocks FoT dust drain)
  Filler->>DEX: Exact approve + swap(makingAmount) -> takerAsset
  DEX-->>Filler: Return swapped takerAsset (>= takingAmount + minSurplus)
  Filler->>Filler: Reset DEX approval to 0; approve LOP for exact takingAmount
  LOP->>Filler: transferFrom(Filler, Fee, takingAmount)
  LOP->>Fee: postInteraction(order, extension, orderHash, taker, makingAmount, takingAmount)
  Fee->>Safe: Transfer 0.05% protocol fee (integratorFeeAmount)
  Fee->>Maker: Transfer net output (or unwrap WETH -> native ETH on Base)
  Filler->>Filler: Reset LOP approval to 0; assert postBal >= preBal; send surplus to keeper
```

### Public keeper vs fallback keeper competition timeline

```mermaid
flowchart LR
  T0["t = 0.0s<br/>Order hits target price"] --> PUB["Public MEV Bots & Solvers<br/>0-second head-start<br/>(extraData[6] == 0x00 open whitelist)"]
  PUB -->|"Bot fills directly via LOP v4"| DONE1["Filled on chain<br/>0.05% fee to Safe"]
  PUB -->|"Still unfilled after 2.5s"| FB["t = 2.5s<br/>achswap-limit-keeper wakes"]
  FB -->|"Quotes AchSwap + KyberSwap<br/>(full or partial fallback)"| FILL["Calls AchLimitFiller<br/>Reverts if surplus < L2+L1 gas"]
  FILL --> DONE2["Filled on chain<br/>0.05% fee to Safe"]
```

---

## 2. Reused vs custom contracts (Audit deep dive)

One of the core security decisions in AchSwap Limit Orders is **not inventing a new order settlement protocol**. Every dollar of maker ERC-20 allowance sits strictly on audited 1inch Limit Order Protocol v4.3.5 code.

### Audit boundary inventory

| Contract | Arc Mainnet (`5042`) | Base Mainnet (`8453`) | Code provenance | Maker approves? | Holds user funds? |
| --- | --- | --- | --- | --- | --- |
| **Settlement Protocol** | `AchLimitOrderProtocol` [`0x00000000889E…2aeB`](https://arc.etherscan.io/address/0x00000000889E547Cee4774354dF428D4eD9C2aeB) (block `36523413`) | Canonical 1inch LOP v4 [`0x1111…2A65`](https://basescan.org/address/0x111111125421cA6dc452d289314280a0f8842A65) | **Base:** 100% reused canonical live deployment. **Arc:** Verbatim MIT fork of 1inch `OrderMixin` v4.3.5 (63-line wrapper changing only EIP-712 domain name to `"AchSwap Limit Orders"` v`"4"` and constructor `Ownable2Step` Safe ownership). | **Yes** (only contract makers approve) | **No** (atomic pull/push) |
| **`AchFeeTaker`** | [`0xA197…2259`](https://arc.etherscan.io/address/0xA197E93A67A33ADcB071B83f574c736Cd3752259) (block `36523415`) | [`0xD009…551d`](https://basescan.org/address/0xD009e9b285833f74A84A4068FA006755bf83551d) (block `70823327`) | **Custom thin subclass (~98 LOC)** inheriting verbatim 1inch `FeeTaker` v4.3.5. Overrides only `_getFeeAmounts` (12 lines) to treat an empty whitelist (`extraData[6] == 0x00`) as open to all public fillers (`0s` head-start) while preserving exact upstream fee math and `Ownable2Step`. | **No** | **No** (forwards 100% inside `postInteraction`) |
| **`AchLimitFiller`** | [`0x9FD2…7596`](https://arc.etherscan.io/address/0x9FD2abd409d4972E059a252f3d5B54F129B77596) (block `36523420`) | [`0x6E9F…458A`](https://basescan.org/address/0x6E9FC8d50f6630DC037d2ab737BBBD9bca41458A) (block `70823333`) | **Custom (~472 LOC)** stateless flash-callback helper used exclusively by AchSwap's fallback keeper EOAs. Public bots never need to call it. | **No** | **No** (resting balance = `0`, approvals reset to `0`) |

All five newly deployed contracts (3 on Arc, 2 on Base) were compiled with `solc 0.8.30` (`viaIR: true`, `optimizerRuns: 1_000_000`, `evmVersion: cancun`) and are **source-verified on Etherscan V2 (ArcScan & BaseScan) and Sourcify (`exact_match`)**.

### Exact diff of `AchLimitOrderProtocol` vs upstream 1inch LOP v4.3.5 (Arc only)

On Base Mainnet, AchSwap reuses 1inch's existing canonical deployment `0x111111125421cA6dc452d289314280a0f8842A65` directly — **zero bytes deployed**.

On Arc Mainnet (where 1inch has no deployment), `AchLimitOrderProtocol` inherits verbatim `OrderMixin` (`vendor/1inch/OrderMixin.sol` v4.3.5) with exactly three constructor/governance adjustments and **zero edits to order matching, EIP-712 hashing, signature verification, invalidators, or transfers**:
1. **EIP-712 domain:** `EIP712("AchSwap Limit Orders", "4")` so Arc signatures can never collide with any other protocol or chain.
2. **CreateX vanity deployment with Safe owner from block 0:** Deployed via CreateX (`0xba5Ed099633D3B313e4D5F7bdc1305d3c28ba5Ed`) guarded salt to an 8-leading-zero vanity address (`0x00000000889E547Cee4774354dF428D4eD9C2aeB`). Explicit `initialOwner_` passes ownership straight to the AchSwap Safe (`0x0dbd…BCf0`) in the constructor via `Ownable2Step` (with `renounceOwnership()` permanently disabled).
3. **Unstoppable cancellations:** `cancelOrder`, `cancelOrders`, `bitsInvalidateForOrder`, and `increaseEpoch` remain callable even if `pause()` is active so makers can always cancel open orders on chain.

### Exact security invariants of `AchFeeTaker`

- **Identical quote vs settlement math:** `_parseFeeData` uses `_isWhitelistedPostInteractionImpl`, matching upstream `AmountGetterWithFee` so getter estimates and actual `postInteraction` fee splits never diverge.
- **Permissionless toggle locked in signature:** When an order encodes `extraData[6] == 0x00` (0 whitelist entries), any `taker` on Earth can fill immediately (`0s` head-start) without holding an access token, while the `50 / 100,000` (`0.05%`) fee to the AchSwap Safe remains cryptographically pinned inside `order.salt` (low 160 bits = `keccak256(extension)`). When `extraData[6] > 0`, upstream 1inch whitelist + access-token checks run unchanged.
- **No resting balances:** 100% of `takingAmount` received from LOP v4 is split and transferred out inside `postInteraction` in the same transaction.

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

### Protocol fee & gross-up arithmetic (`AchFeeTaker`)

`AchFeeTaker` uses 1inch's `1e5` fee denominator (`BASE_1E5 = 100,000`) with `integratorFee = 50` (`0.05%`), `integratorShare = 100` (`100%` to the AchSwap Safe), and `resolverFee = 0`.

When a maker wants to receive at least a net amount of taker tokens after the `0.05%` protocol fee, the signed `order.takingAmount` is the **gross** taking amount entering `AchFeeTaker`. During `postInteraction`, `AchFeeTaker` computes:

$$
\text{denominator} = 100{,}000 + f_{\text{int}} + f_{\text{res}} = 100{,}050
$$

$$
\text{fee}_{\text{Safe}} = \left\lfloor \frac{T_{\text{gross}} \cdot 50}{100{,}050} \right\rfloor, \qquad T_{\text{maker,net}} = T_{\text{gross}} - \text{fee}_{\text{Safe}}
$$

To guarantee the maker receives **at least** their target net output `T_target,net` for every possible rounding case, AchSwap's SDK encodes the signed `order.takingAmount` using exact ceiling gross-up:

$$
T_{\text{gross}} = \left\lceil \frac{T_{\text{target,net}} \cdot 100{,}050}{100{,}000} \right\rceil = \left\lfloor \frac{T_{\text{target,net}} \cdot 100{,}050 + 99{,}999}{100{,}000} \right\rfloor
$$

**Proof of maker floor guarantee:**

$$
T_{\text{gross}} - \left\lfloor \frac{50 \cdot T_{\text{gross}}}{100{,}050} \right\rfloor \;\ge\; T_{\text{gross}} \cdot \frac{100{,}000}{100{,}050} \;\ge\; T_{\text{target,net}}
$$

Because integer floor on `fee_Safe` rounds **down** and ceiling on `T_gross` rounds **up**, the maker can **never receive even 1 wei less** than their requested limit price.

### Partial fill pro-rata scaling & `RemainingInvalidator` decoding

For an order with total signed `(M, T) = (makingAmount, takingAmount)` and a partial fill of `m_fill` maker tokens (`0 < m_fill <= r`), LOP v4 enforces ceiling rounding in the maker's favor on every partial fill:

$$
t_{\text{fill}} = \left\lceil \frac{m_{\text{fill}} \cdot T}{M} \right\rceil
$$

The on-chain `RemainingInvalidator` slot `r_raw = rawRemainingInvalidatorForOrder(maker, orderHash)` stores bit-inverted remaining maker amounts so a single `SSTORE` distinguishes untouched (`0`) from exhausted (`1`):

$$
r_{\text{remaining}} = \begin{cases} M & \text{if } r_{\text{raw}} = 0 \quad (\text{untouched}) \\ 0 & \text{if } r_{\text{raw}} = 1 \quad (\text{fully filled or cancelled}) \\ (2^{256} - 1) \oplus r_{\text{raw}} & \text{otherwise } (\text{partially filled}) \end{cases}
$$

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
| `251` | 1 | `POST_INTERACTION_CALL_FLAG` | `1` (invokes `AchFeeTaker`) |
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

This cryptographically locks the `AchFeeTaker` contract address, the `0.05%` fee rate, the AchSwap Safe recipient, and the `0x00` open-whitelist byte into the maker's EIP-712 signature — **no intermediary can strip or alter the fee or whitelist**.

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

where `G_L2+L1` includes Base's OP-Stack `GasPriceOracle` L1 data fee and `γ` is the keeper's gas safety margin.

---

## 4. How external developers, wallets & bots can integrate

AchSwap's Limit Order Protocol is **completely permissionless on chain**. Any wallet, dApp, aggregator, solver, or MEV searcher can create orders, read the public orderbook, or fill orders directly on chain with **0-second head-start**.

### Contract addresses & EIP-712 domains

| Network | `chainId` | Verifying contract (LOP v4) | EIP-712 `name` | EIP-712 `version` | `AchFeeTaker` |
| --- | ---: | --- | --- | --- | --- |
| **Arc Mainnet** | `5042` | `0x00000000889E547Cee4774354dF428D4eD9C2aeB` | `AchSwap Limit Orders` | `4` | `0xA197E93A67A33ADcB071B83f574c736Cd3752259` |
| **Base Mainnet** | `8453` | `0x111111125421cA6dc452d289314280a0f8842A65` | `1inch Aggregation Router` | `6` | `0xD009e9b285833f74A84A4068FA006755bf83551d` |

> **Important:** You do **not** need `AchLimitFiller` to fill orders as an external searcher or integrator. `AchLimitFiller` is allowlisted to AchSwap's fallback keeper EOAs only; external bots call `fillOrderArgs` / `fillContractOrderArgs` directly on the Limit Order Protocol contract using their own filler contract or inventory.

### A. Creating & signing a limit order (TypeScript / `ethers` v6)

An order compatible with AchSwap's public orderbook and `AchFeeTaker` encodes `makingAmountData`, `takingAmountData`, and `postInteraction` inside the 8-slot 1inch `Extension` byte array:

```ts
import {
  Contract,
  TypedDataEncoder,
  Wallet,
  concat,
  getAddress,
  hexlify,
  keccak256,
  randomBytes,
  toBeHex,
  zeroPadValue,
} from "ethers";

const ARC_LOP = "0x00000000889E547Cee4774354dF428D4eD9C2aeB";
const ARC_FEE_TAKER = "0xA197E93A67A33ADcB071B83f574c736Cd3752259";
const ACHSWAP_SAFE = "0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0";

// 1. Encode AchFeeTaker extraData:
//    [2B integratorFee=50][1B integratorShare=100][2B resolverFee=0][1B whitelistDiscount=0]
//    [1B whitelistCount=0 (0s permissionless!)][20B integratorRecipient=Safe][20B protocolRecipient=Safe]
function encodeFeeTakerExtraData(recipient: string): string {
  return concat([
    toBeHex(50, 2),      // 0.05% (50 / 100,000)
    toBeHex(100, 1),     // 100% share to integratorRecipient
    toBeHex(0, 2),       // 0 resolver fee
    toBeHex(0, 1),       // 0 discount
    toBeHex(0, 1),       // 0 whitelist entries => open to ALL public fillers at t = 0s
    getAddress(recipient),
    getAddress(recipient),
  ]);
}

// 2. Pack 8-slot 1inch Extension:
//    Slot 2 (makingAmountData) = AchFeeTaker || extraData
//    Slot 3 (takingAmountData) = AchFeeTaker || extraData
//    Slot 7 (postInteraction)  = AchFeeTaker || extraData
function packExtension(feeTaker: string, extraData: string): string {
  const getterAndPost = concat([getAddress(feeTaker), extraData]);
  const fields = ["0x", "0x", getterAndPost, getterAndPost, "0x", "0x", "0x", getterAndPost];
  let cumulative = 0n;
  let offsets = 0n;
  for (let i = 0; i < 8; i++) {
    cumulative += BigInt((fields[i].length - 2) / 2);
    offsets |= cumulative << BigInt(32 * i);
  }
  return concat([zeroPadValue(toBeHex(offsets), 32), ...fields]);
}

// 3. Build MakerTraits & bind extension hash into salt
const extension = packExtension(ARC_FEE_TAKER, encodeFeeTakerExtraData(ACHSWAP_SAFE));
const extHash160 = BigInt(keccak256(extension)) & ((1n << 160n) - 1n);
const rand96 = BigInt(hexlify(randomBytes(12)));
const salt = (rand96 << 160n) | extHash160;

const expiry = BigInt(Math.floor(Date.now() / 1000) + 86400); // 24h
const currentEpoch = 0n; // read protocol.epoch(maker, 0) on chain!

const makerTraits =
  (1n << 254n) | // ALLOW_MULTIPLE_FILLS
  (1n << 251n) | // POST_INTERACTION_CALL
  (1n << 250n) | // NEED_CHECK_EPOCH_MANAGER
  (1n << 249n) | // HAS_EXTENSION
  (currentEpoch << 120n) |
  (expiry << 80n);

// 4. Gross up net target output by 100,050 / 100,000 (ceil) so maker nets >= targetNetOut
const targetNetOut = 930_000n; // e.g., 0.93 EURC (6 decimals)
const takingAmount = (targetNetOut * 100_050n + 99_999n) / 100_000n;

const order = {
  salt: salt.toString(),
  maker: makerAddress,
  receiver: "0x0000000000000000000000000000000000000000", // 0x0 => maker receives output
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

// Sign off-chain ($0 gas) and submit to AchSwap's public orderbook
const signature = await signer.signTypedData(domain, types, order);
await fetch("https://trade.achswap.app/api/limit-orders", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ chainId: 5042, order, extension, signature }),
});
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
   uint256 remaining = raw == 0 ? order.makingAmount : (raw == 1 ? 0 : ~raw);
   ```

3. **Fill atomically via `fillOrderArgs` (EOA maker) or `fillContractOrderArgs` (EIP-1271 maker):**
   - Pack `takerTraits` with:
     - bit `255` (`_MAKER_AMOUNT_FLAG`) = `1` to specify `makingAmount` to fill,
     - bit `253` (`_SKIP_ORDER_PERMIT_FLAG`) = `1` for EIP-1271 contract orders,
     - bits `[247..224]` = `extension.length`,
     - bits `[223..200]` = `interaction.length` (if your filler contract implements `ITakerInteraction.takerInteraction` to flash-swap `makerAsset -> takerAsset` with zero upfront capital!).
   - Pass `args = abi.encodePacked(extension, interaction)`.
   - Inside `takerInteraction(...)`, swap `makingAmount` on any DEX or use your own inventory, approve `LOP` for exact `takingAmount`, and keep 100% of the surplus above `takingAmount`!

### C. Public Orderbook REST API summary

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/limit-orders` | `POST` | Validate and publish a signed EOA or EIP-1271 limit order (`{ chainId, order, extension, signature }`). |
| `/api/limit-orders` | `GET` | Fetch a maker wallet's open, partial, filled, cancelled, and expired orders + fills (`?maker=0x...&chainId=&status=`). |
| `/api/limit-orders/book` | `GET` | Public active orderbook for keepers/bots (`?chainId=5042\|8453&makerAsset=&takerAsset=&limit=&cursor=`). Remains readable even if new order creation is paused. |
| `/api/limit-orders/:orderHash/sync` | `POST` | Request an immediate on-chain state refresh after a fill or cancellation transaction. |
| `/api/limit-orders/cancel-calldata` | `GET` | Build ready-to-sign `cancelOrder` or `increaseEpoch(0)` calldata for the chain's Limit Order Protocol. |
| `/api/limit-orders/status` | `GET` | Active feature status, configured minimums (`$1` default), fat-finger cap, keeper heartbeat, and deployed contract addresses. |

---

## 5. Governance & emergency controls

| Role | Address | Capabilities | Cannot do |
| --- | --- | --- | --- |
| **Safe Owner (`Ownable2Step`)** | `0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0` | `pause()` / `unpause()` on `AchLimitOrderProtocol` (Arc) and `AchLimitFiller`; `addKeeper` / `removeKeeper` / `setOperator` / `rescueTokens` on `AchLimitFiller`. | Move maker funds, alter signed prices, block maker cancellations, add new swap targets to `AchLimitFiller`, or `renounceOwnership()`. |
| **Containment Operator (EOA)** | `0x5820cdcEE868F395eB26fA9b00123f4b7530DC11` | 1-tx emergency `pause()` or `removeKeeper()` on `AchLimitFiller`. | `addKeeper()`, `unpause()`, `rescueTokens()`, or touch `AchLimitOrderProtocol` / `AchFeeTaker`. |
| **Admin Panel (`/admin`)** | Live runtime settings | Toggle `arcLimitOrders`, `baseLimitOrders`, `limitReferenceKeeper`; tune `limitOrderMinUsdArc` / `limitOrderMinUsdBase` (`$1` default), `limitOrderFatFingerMaxBps` (`500 bp`), `limitOrderMaxOpenPerWallet` (`20`), `limitOrderFallbackDelayMs` (`2500 ms`), and `limitKeeperMaxDailyFailedGasUsd` (`$10`). | Stop public keepers from filling already-signed valid orders on chain (decentralized settlement remains open). |

See also [Limit orders user guide](/achswap/limit-orders), [Contract addresses](/technical/contract-addresses), [Fees](/technical/fee-structure), and [Security](/technical/security).
