---
sidebar_position: 6
title: Fees
description: "Every fee on AchSwap: 0% regular swaps on Arc and Base, dynamic gasless execution fees recovering relayer network gas, 0.01% limit orders, 0.25% bridges, partner fees, pool fees and gas."
---

# Fees

## AchSwap routes

A route from AchSwap's router executes on `AchRouteExecutorV3` (Arc Mainnet) or `AchRouteExecutorBase` (Base Mainnet), both of which currently charge a **0% (0 bps) promotional protocol fee on regular swaps** (including Arc [Developer API](/developers/developer-api) swaps). This 0% promotional rate is not permanent: the active protocol fee is read live from `feeConfig()` on chain and reported in every quote. When non-zero, it is charged once on the final output — however many splits and hops the route uses — and paid in the same transaction to the AchSwap treasury Safe `0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0`. There is no fee vault and nothing accrues in the contract.

```text
protocolFee = grossOut × protocolFeeBps / 10000      (rounded down; 0 today on regular swaps)
you receive = grossOut − protocolFee
```

`grossOut` is the output the route actually produced, measured on chain. The quoted amount already deducts any applicable fee, and your minimum received applies after it.

On-chain limits:

- The contract caps the protocol fee at **1%**.
- An increase only takes effect two days after it is scheduled. A decrease takes effect immediately.
- Every fee or recipient change bumps the fee-configuration version. A transaction built under the old version reverts instead of paying the new fee, so you always pay the fee your quote showed.
- You can verify the current live `feeConfig()` and any scheduled 48-hour timelocked fee or recipient changes at [status.achswap.app](https://status.achswap.app) (see [System status](/help/status)).

Integrators who call the executor directly (or through the Developer API) may add their own **partner fee** of up to 1%, which is paid to their address in the same transaction. The AchSwap app does not add a partner fee on regular swaps. On gasless swaps, network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee (or the chain's configured flat rate: **0.12%** default on Arc, **0.05%** default on Base) sent directly to the AchSwap treasury Safe.

## LI.FI

LI.FI is a separate provider. The app charges **0% AchSwap fee on regular LI.FI same-chain swaps**, the chain's active gasless execution fee on gasless LI.FI swaps (dynamic curve or configured flat rate), and **0.25% on LI.FI bridge transfers**, on top of the route's own costs shown by LI.FI. Review the live quote, because the provider and route determine the total.

## KyberSwap

KyberSwap is a separate provider. The app charges **0% AchSwap fee on regular KyberSwap swaps** and the chain's active gasless execution fee on gasless KyberSwap swaps (dynamic curve or configured flat rate), on top of the route's own costs shown by KyberSwap.

## Comparing providers

The swap screen compares every provider by what its route is expected to deliver: **net output after all fees**, less the route's network cost. A route with a better headline number but a higher fee or more gas does not win by mistake. See [how the best route is chosen](/achswap/smart-routing#how-the-best-route-is-chosen).

## Gasless swaps

| Network | Flat mode default | Dynamic mode ($1 trade → large trades) | Cap / configured floor | Minimum trade |
| --- | --- | --- | --- | --- |
| **Arc Mainnet (`5042`)** | **0.12%** (12 bps) | **1.00% → 0.02%** (100 bps at $1 → rounds up to 2 bps on large trades) | **100 bps (1%)** on-chain cap; **1 bp** configured floor (ceiling-rounds to 2 bps) | Down to **$1.00** (dynamic) / **$5.00** (flat) |
| **Base Mainnet (`8453`)** | **0.05%** (5 bps) | **~0.38% → 0.02%** (~38 bps at $1 → rounds up to 2 bps on large trades) | **100 bps (1%)** on-chain cap; **1 bp** configured floor (ceiling-rounds to 2 bps) | **$1.00** |

Network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee (or the chain's configured flat fee) paid directly to the AchSwap treasury Safe across AchSwap, KyberSwap, and LI.FI routes. Because the dynamic formula adds a strictly positive gas-recovery and hyperbolic spread term above the configured `1 bp` (`minBps`) floor and applies ceiling rounding (`⌈rawBps⌉`), large trades settle at **2 bps (`0.02%`)** rather than `1 bp`. Regular swaps where you pay your own gas carry **0%** AchSwap fee on both networks. Gasless swaps earn full daily swap XP on both chains — see [Gasless swaps and XP](/quests/earning-xp#gasless-swaps-and-xp).

### Dynamic gasless fee curve {#dynamic-gasless-fees}

Flat percentage fees overcharge large trades (`$100,000 × 0.12% = $120`) while under-recovering network gas on `$1–$5` trades. When dynamic gasless pricing is active on a chain, AchSwap computes an integer basis-point fee from the trade's USD notional **V** and the chain's live sampled typical relayer gas cost **G_c** (USD):

$$
\text{rawBps}(V, G_c) = \underbrace{\frac{G_c \cdot m}{V} \cdot 10{,}000}_{\text{live gas recovery}} \;+\; \underbrace{\text{minBps} + \frac{\text{baseBps} - \text{minBps}}{1 + V / K}}_{\text{hyperbolic declining spread}}
$$

$$
\text{feeBps}(V, G_c) = \operatorname{clamp}\!\left(\left\lceil \text{rawBps}(V, G_c) \right\rceil,\ \text{minBps},\ \text{maxBps}\right)
$$

It looks dense at first glance, but it is just **two simple pieces added together**:

1. **Live gas recovery** — recovers the relayer's real network gas cost (`G_c × m`, where `m = 1.20` buffers multi-hop and EIP-2612 permit overhead) divided by the trade size `V`. On a `$1` swap this pays for gas; on a `$10,000` swap it shrinks to virtually `0 bps`.
2. **Hyperbolic declining spread** — starts at `baseBps` on small trades and smoothly decays halfway toward the whale floor `minBps` at half-life `K` (`$2,500` on Arc, `$1,500` on Base), with **zero step-function cliffs**.

#### Why it cannot be gamed by splitting trades

Because both terms are strictly decreasing in trade size `V`, the clamped integer rate `feeBps(V)` is **monotonically non-increasing**. For any split of one trade into smaller chunks `A > 0` and `B > 0`:

$$
\text{feeBps}(A) \ge \text{feeBps}(A + B) \quad \land \quad \text{feeBps}(B) \ge \text{feeBps}(A + B)
$$

$$
\implies A \cdot \text{feeBps}(A) + B \cdot \text{feeBps}(B) \;\ge\; (A + B) \cdot \text{feeBps}(A + B)
$$

Splitting a `$100,000` trade into smaller gasless swaps **always costs strictly more** in total USD fees (and pays the gas-recovery term on every split). Every integer basis-point output (`0..100 bps`) maps identically across `AchRouteExecutorV3`/`AchRouteExecutorBase`, KyberSwap, and LI.FI.

#### Automatic gas-spike floor protection

During normal network conditions both chains support down to **$1.00** gasless swaps. If L1/L2 gas spikes sharply so that even `maxBps` (`1.00%`) cannot cover `G_c` within the chain's small overrun allowance `δ`, the effective minimum floats upward automatically and returns to `$1.00` as soon as gas normalizes:

$$
V_{\min}(G_c) = \max\!\left(V_{\text{base}},\ \frac{\max(0,\ G_c - \delta)}{\text{maxBps} / 10{,}000}\right)
$$

#### Reference dynamic fee schedule

*Reference parameters: **Base** (`G ≈ $0.0025`, `m = 1.20`, `baseBps = 8`, `minBps = 1`, `K = $1,500`, `maxBps = 100`) and **Arc** (`G ≈ $0.0084`, `m = 1.20`, `baseBps = 12`, `minBps = 1`, `K = $2,500`, `maxBps = 100`).*

| Trade size | Base dynamic fee | Base fee (USD) | Arc dynamic fee | Arc fee (USD) |
| --- | --- | --- | --- | --- |
| **$1** | **0.38%** (38 bps) | ~$0.0038 | **1.00%** (100 bps) | ~$0.010 |
| **$2** | **0.23%** (23 bps) | ~$0.0046 | **0.63%** (63 bps) | ~$0.0126 |
| **$5** | **0.14%** (14 bps) | ~$0.0070 | **0.33%** (33 bps) | ~$0.0165 |
| **$10** | **0.11%** (11 bps) | ~$0.011 | **0.23%** (23 bps) | ~$0.023 |
| **$50** | **0.09%** (9 bps) | ~$0.045 | **0.14%** (14 bps) | ~$0.070 |
| **$500** | **0.07%** (7 bps) | ~$0.35 | **0.11%** (11 bps) | ~$0.55 |
| **$1,000** | **0.06%** (6 bps) | ~$0.60 | **0.09%** (9 bps) | ~$0.90 |
| **$10,000** | **0.02%** (2 bps) | ~$2.00 | **0.04%** (4 bps) | ~$4.00 |
| **$100,000** | **0.02%** (2 bps) | ~$20.00 | **0.02%** (2 bps) | ~$20.00 |

## Limit orders {#limit-orders}

| Network | Protocol fee (on fill) | Placing / expiry gas | Execution gas | Default minimum size |
| --- | --- | --- | --- | --- |
| **Arc Mainnet (`5042`)** | **0.01%** (`1 bp` via `AchFeeTakerV2`, `0%`–`0.50%` governed cap) | **$0 gas** (off-chain EIP-712; 1 ERC-20 approve once) | **Gas covered on fill** (`1.0x` gas recovery) | **$1.00** (**$5.00** with a stop loss; configurable in `/admin`) |
| **Base Mainnet (`8453`)** | **0.01%** (`1 bp` via `AchFeeTakerV2`, `0%`–`0.50%` governed cap) | **$0 gas** (off-chain EIP-712; 1 ERC-20 approve once) | **Gas covered on fill** (`1.0x` gas recovery) | **$1.00** (**$5.00** with a stop loss; configurable in `/admin`) |

The live protocol fee (currently **`0.01%`** / `10 / 100,000`, modifiable between `0%` and a hard immutable **`0.50%`** cap) is read from `AchFeeTakerV2.feeConfig()` (`0x00000000c937a3d8ae5260F563C043f336612407` on both Arc and Base) and paid atomically to the AchSwap Safe (`0x0dbd…BCf0`) only when an order fills (partially or in full). Fee decreases take effect immediately; any fee increase requires Safe multisig approval plus a mandatory **48-hour** cooldown before release. Maker net output is grossed up with ceiling rounding so you always receive at least your signed target price after the fee. An order with a stop loss pays the same fee. When its stop loss sells, it does so slightly under Chainlink's price, usually 0.5% to 1%: that discount goes to whoever fills the order, not to AchSwap. See [supported coins](/achswap/limit-orders#supported-coins) and [Limit orders architecture & fee math](/technical/limit-orders#3-exact-mathematical-specification).

## Automatic mode

Automatic mode adds no fee of its own. Each trade pays its route's regular fees: **0%** AchSwap fee on swaps (Arc and Base) and **0.25%** on Arc ↔ Base bridges. AchSwap pays each chain's gas (Arc USDC; Base ETH including OP-Stack L1 fees) and puts exactly that cost on one gas tab, which your next withdrawal or USDC deposit pays. See [Automatic mode](/ai/automatic-mode#gas).

## Pool fees and gas

Each pool charges its own trading fee, which goes to its liquidity providers (on some protocols, partly to the protocol):

- 0.30% for V2 pairs;
- the fee tier for V3 pools;
- the pool's current fee for V4, Slipstream and Lunya pools.

Every quote already includes these fees. On regular swaps, gas is paid in USDC on Arc Mainnet and ETH on Base Mainnet and varies with the transaction and network conditions; a failed regular transaction can still consume gas. On gasless swaps, network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee.

See [swap execution](/technical/swap-execution), [contract addresses](/technical/contract-addresses#swap-execution), [security](/technical/security) for what the fee limits guarantee, and the [API reference](/developers/api-reference#fees) for how partner fees are calculated.
