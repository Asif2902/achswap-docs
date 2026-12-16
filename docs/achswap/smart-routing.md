---
sidebar_position: 3
title: Smart routing and route comparison
sidebar_label: Smart routing
description: "How AchSwap's router builds direct, multi-hop, split, and DAG routes across Arc (5042) and Base (8453) DEXs, and compares them with KyberSwap and LI.FI after gas and fees."
---

# Smart routing

Every swap on **Arc Mainnet (`5042`)** and **Base Mainnet (`8453`)** is quoted in parallel by AchSwap's own indexed router, **KyberSwap**, and **LI.FI**. The app selects and executes the route expected to leave you the most tokens after every fee and network gas cost: see [how the best route is chosen](#how-the-best-route-is-chosen). No router can use liquidity it cannot see, so the result is the best of these three providers rather than a guarantee of the best price anywhere.

## AchSwap's router

AchSwap runs a dedicated indexed router for each supported chain. When you request a quote, it:

- searches direct pools and multi-hop paths through deep intermediate assets (`USDC`, `EURC`, `cirBTC` on Arc; `WETH`, `USDC`, `cbBTC`, `EURC`, `USDS` on Base), up to three hops;
- splits a trade across multiple pools and DEXs — either as parallel branches (`v3`) or a merged topological graph (`v4` DAG) — whenever splitting improves output after gas;
- refreshes competitive pools at the same block before finalizing large or multi-branch trades;
- prices every candidate pool using the pool's own integer math;
- simulates the exact `execute()` transaction on chain before displaying the quote, so the figure you see is what the contract returned at that block.

AchSwap's router does not route tokens with transfer taxes, rebasing balances, or transfer restrictions. KyberSwap or LI.FI may still return quotes for them.

Quotes typically arrive in a fraction of a second. The first quote for a newly discovered token can take a second or two.

## What executes

An AchSwap route executes atomically in **one transaction** on **`AchRouteExecutorV3`** (`0xC787…c1Cb`) on Arc Mainnet or **`AchRouteExecutorBase`** (`0x57F8…07e1`) on Base Mainnet:

- Every split, merge, and hop runs in one atomic call. If any leg fails, the entire swap reverts and you keep your input tokens.
- Regular swaps carry **0% AchSwap fee** (`0 bps`, read live from `feeConfig()` on chain).
- [Gasless swaps](/achswap/gasless) work on AchSwap routes too — with **zero approval transactions** — for `USDC`, `EURC`, and `cirBTC` on Arc and `USDC`, `EURC`, and `cbBTC` on Base. Network gas is covered by AchSwap's relayer and recovered through a [dynamic execution fee](/technical/fee-structure#dynamic-gasless-fees) (or the chain's configured flat fee).
- You receive at least `minNetAmountOut` (set by your slippage tolerance and measured on your wallet's real balance delta), or the transaction reverts.
- Native **USDC on Arc** and native **ETH on Base** execute directly with no ERC-20 approval transaction.

How the contracts encode and settle routes is documented in [swap execution](/technical/swap-execution).

## Liquidity sources

### Arc Mainnet (`5042`) — 6 consolidated adapters

| Source | Status |
| --- | --- |
| Uniswap V2, V3, and V4 (including V4 pools with hooks) | Live |
| AchSwap V2 and V3 | Live |
| Synthra V3 (two factories) and UnitFlow V3 | Live |
| Slipstream: Aero CL (all three factories, consolidated into Adapter 3), Archery, Topaz | Live |
| PancakeSwap Infinity CL | Live |
| Lunya concentrated and constant-product pools | Live |
| DyorSwap, Architex, SushiSwap V3, Bugle, FlutchPad | Live |
| Virtuals launch curves (before graduating to a Uniswap V2 pair) | Live |

### Base Mainnet (`8453`) — 23 adapters, 88 verified sources

| Category | Major sources covered | Status |
| --- | --- | --- |
| V2 & Solidly V2 | Uniswap V2, Aerodrome V2, AlienBase V2, BaseSwap V2, PancakeSwap V2, SushiSwap V2, SwapBased V2, DackieSwap V2, Omni V2, QuickSwap V2 (25 factories total) | Live |
| V3, Slipstream & Algebra | Aerodrome Slipstream (all 4 factories), Uniswap V3, PancakeSwap V3, SushiSwap V3, AlienBase CL, BaseSwap V3, DackieSwap V3, Thick V3, Solidly V3, Topaz CL, QuickSwap V4, Hydrex Integral, Treble V4 (30 factories total) | Live |
| V4 & Infinity | Uniswap V4 (hookless & swap-hooks), PancakeSwap Infinity CL V2 (hooks & dynamic fees) & Infinity Bin | Live |
| Stable, Vault & Specialized AMMs | Curve (5 factories), Fluid DEX T1, WOOFi V2.2, DODO V2, Maverick V2, Sky/Spark PSM3, Balancer V2 (+ Gyro ECLP), Balancer V3 (+ Frontier), 12 Safe-allowlisted ERC-4626 vaults (incl. Aave V3 Static aTokens), iZiSwap, EulerSwap V2, Liquidity Book (`SectorOne`, `E3`, `Umbrae`) | Live |
| Bonding & Prop-AMMs | Virtuals Bonding (`V1`/`V2`/`V4`), Metric Prop-AMM, `ElfoMofi`, `LiquidFi`, `Spire`, `MantaAMMV2`, `Syntropia` | Live |

A source contributes only when it holds usable liquidity for your pair. Adding any new execution adapter on chain requires a 48-hour timelock.

## Route shapes

AchSwap's router builds four route shapes (both `v3` parallel branches and `v4` topological DAGs that merge shared intermediate legs):

```mermaid
flowchart TD
  subgraph direct["Direct: one pool"]
    direction LR
    D1["USDC"] --> D2["EURC"]
  end
  subgraph multi["Multi-hop: through a liquid token"]
    direction LR
    M1["Token A"] --> M2["USDC"] --> M3["Token B"]
  end
  subgraph split["Split: one trade, several pools"]
    direction LR
    S1["1,000 USDC"] -->|"67% Aero CL"| S3["EURC"]
    S1 -->|"33% Topaz"| S3
  end
  subgraph mixed["Mixed / DAG: splits and merged hops"]
    direction LR
    X1["Token A"] -->|"60% Uniswap V3"| X2["USDC"]
    X1 -->|"40% Aerodrome"| X2
    X2 -->|"Curve / V3"| X3["Token B"]
  end
  direct ~~~ multi ~~~ split ~~~ mixed
```

- **Direct:** one pool between your two tokens.
- **Multi-hop:** through one or two deep intermediate tokens, up to three hops, when there is no deep direct pool.
- **Split:** the input is divided across up to eight branches when one pool would move its price too far.
- **Mixed / DAG (`v4`):** splits that merge into a shared intermediate token and route onward in one atomic transaction, saving gas by avoiding duplicate downstream hops.

## How the best route is chosen

The three providers generate quotes differently, so the app ranks routes by **expected net delivery** to your wallet rather than raw headline output:

$$
\text{Expected Delivery}(r) = \text{Quote}(r)\cdot\bigl(1 - \delta_{\text{src}}\bigr) - \frac{\text{GasCost}_{\text{USD}}(r)}{P_{\text{out}}}
$$

```mermaid
flowchart TD
  A["AchSwap quote<br/>(already simulated on chain)"] --> GA["− network gas cost"]
  K["KyberSwap quote"] --> KX["− 0.12 bp"] --> GK["− network gas cost"]
  L["LI.FI quote"] --> GL["− network gas cost"]
  GA --> C{"Highest expected delivery"}
  GK --> C
  GL --> C
  C --> R["Route you see and sign,<br/>with its minimum received"]
```

1. **Start from each provider's net quote.** Each quote already deducts pool fees and any applicable AchSwap fee (**0%** on regular swaps; the active flat or dynamic fee on gasless swaps).
2. **Subtract network gas cost.** On **Arc**, gas is paid in USDC; on **Base**, gas includes both L2 execution gas and the OP-Stack L1 data fee paid in ETH. Each route's gas estimate is converted into units of the output token using live reference prices and subtracted from its quote.
3. **Apply execution calibration (`δ_src`).** AchSwap quotes are simulated directly against live chain state before display (`δ = 0`). KyberSwap quotes come from KyberSwap's off-chain model, which empirical simulations measured delivering a median `0.12 bp` (`0.0012%`) below quoted output, so `0.12 bp` is deducted from KyberSwap quotes for an apples-to-apples comparison. LI.FI quotes are compared as returned (`δ = 0`).
4. **Highest expected delivery wins.** The app's tie-margin setting is currently **0**, so the highest net expected delivery wins outright.

Gas cost matters most on small trades: a route with slightly better gross output can leave you worse off if it consumes substantially more gas. On large trades, gas is negligible and pure price execution dominates.

Routes touching blocked DEXs or fee-on-transfer tokens are filtered out before ranking (or shown with a clear warning if no other route exists). Exact-output trades are quoted only by AchSwap's router.

### A worked example

USDC to EURC at two sizes, quoted by AchSwap's router and by KyberSwap's public API at the same moment (Arc block `25,271,330`, gas price `20 gwei`, amounts in EURC):

| 1 USDC → EURC | AchSwap | KyberSwap |
| --- | --- | --- |
| Route | Uniswap V3, one pool | Aero CL, one pool |
| Quoted output (fees included) | 0.890705 | 0.890898 |
| Gas estimate | 291,150 | 330,498 |
| Network cost, in EURC | 0.005199 | 0.005902 |
| KyberSwap adjustment (0.12 bp) | — | 0.000011 |
| **Expected delivery** | **0.885506** | **0.884986** |

KyberSwap's gross quote was 0.022% higher, but its route needed 39,348 more gas — worth more than that spread on a $1 trade. AchSwap's route delivered 0.059% more net, so the app marked it **Best**.

| 1,000 USDC → EURC | AchSwap | KyberSwap |
| --- | --- | --- |
| Route | Split: 66.6% Aero CL, 33.4% Topaz | Aero CL, one pool |
| Quoted output (fees included) | 890.925289 | 890.896029 |
| Gas estimate | 776,549 | 330,498 |
| Network cost, in EURC | 0.013871 | 0.005903 |
| KyberSwap adjustment (0.12 bp) | — | 0.010690 |
| **Expected delivery** | **890.911418** | **890.879436** |

At $1,000, the split route's extra cent of gas is easily outweighed by its better price, delivering ~0.032 EURC more. Prices move every block, so the winner updates dynamically with live liquidity.

## Quoted output, minimum and what you receive

| Figure | What it is |
| --- | --- |
| **Quoted output** | What the route pays if pool state does not move before execution. For AchSwap routes, this is verified by on-chain simulation at the quote's block. |
| **Minimum received** | Quoted output minus your slippage tolerance. Enforced on chain: below this, the transaction reverts. |
| **What you receive** | Actual tokens delivered when mined — usually close to the quote, never below the minimum. |
| **Network cost** | Paid from your wallet's gas balance (USDC on Arc, ETH on Base). In gasless mode it displays **"Gas covered"** — network gas is covered by AchSwap's relayer and recovered through a dynamic execution fee included in your quote. |

**Freshness.** Quotes auto-refresh every 30 seconds by default, and immediately whenever you change tokens or amounts. Identical requests within a few seconds may share a cached quote. Configure refresh interval, slippage, and deadline in [swap settings](/achswap/swap#settings).

**Why another aggregator can show a different route.** Different aggregators index different pools, may include private/permissioned RFQ venues, estimate gas differently, or display unsimulated model quotes. AchSwap compares the three providers it queries after gas and fees.

## Route details

Next to the exchange rate, logos identify the winning provider and every DEX protocol the route traverses. Open **Trade details** for the exchange rate, price impact, minimum received, slippage, AchSwap fee (0% on regular swaps, or the live bps in gasless mode), and network cost.

Turn on **Detailed route** in your account menu to inspect the full route and side-by-side provider comparison. These display preferences never alter your quote.

**The route** can be viewed as **Text** or an interactive **Map** (pan, zoom, scroll, or pinch):

- Each branch or DAG edge with its input share, DEX, pool fee, and pool address.
- A shield indicates a verified pool:
  - On AchSwap routes, every pool is resolved on chain by the executor from its configured factory allowlist.
  - On KyberSwap and LI.FI routes, each pool is checked against AchSwap's known-factory index; unrecognized factories display a warning.
  - Because LI.FI does not list individual pools in its quote response, AchSwap simulates LI.FI's transaction off chain to discover and check the pools.

**You receive, after gas** lists each provider's net delivery after gas cost:

- **Best** marks the winning route.
- Percentages next to other providers show how far behind they sit after gas and adjustments.
- If a provider returned no quote, the reason is shown (for example, LI.FI requires a connected wallet address).

For exact-output trades, the comparison lists the required input instead. Always review the live quote right before signing.

Technical internals are in [routing engine](/technical/routing-engine).
