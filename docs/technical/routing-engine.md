---
sidebar_position: 3
description: "How AchSwap's routing engine finds routes on Arc (5042) and Base (8453): liquidity sources, exact pricing, v3/v4 DAG splits, same-block refresh, on-chain simulation verification, exact output, and price impact."
---

# Routing engine

AchSwap runs dedicated off-chain indexed routers for **Arc Mainnet (`5042`)** and **Base Mainnet (`8453`)**, while the chain's [route executor](/technical/swap-execution) (`AchRouteExecutorV3` on Arc, `AchRouteExecutorBase` on Base) executes the swap atomically on chain. The router has no part in settlement: every route it returns is a standard `execute()` call that anyone can decode and simulate.

## Liquidity sources

### Arc Mainnet (`5042`) — `AchRouteExecutorV3` (6 adapters)

| Source | Pools | Adapter |
| --- | --- | ---: |
| Uniswap V2, AchSwap V2, DyorSwap and Architex | Constant product, 0.30% (ACTFUN dropped in V3) | 2 |
| Uniswap V3, AchSwap V3, Synthra V3 (two factories), UnitFlow V3, SushiSwap V3, Bugle, FlutchPad, and Slipstream (Aero CL all three factories incl. `0x7F83`, Archery, Topaz) | Concentrated liquidity (13 factories consolidated) | 3 |
| Uniswap V4, including launchpad hooks (Aka.fun, o1 Launchpad, Minara.fun, Argus, Long.supply, Foci, Faze, Peach, FlutchPad) | Hookless and hooked pools (Safe/Operator hook deny-list) | 4 |
| Lunya | Concentrated-liquidity and constant-product pools | 5 |
| Virtuals launch curves, for tokens that have not yet graduated to a Uniswap V2 pair | Bonding curve against VIRTUAL | 6 |
| PancakeSwap Infinity CL | Hook-free, fixed-fee concentrated liquidity pools | 8 |
| Native USDC ↔ `0x3600` USDC | One balance, two scales (`10^12`); handled natively by the executor | No adapter |

### Base Mainnet (`8453`) — `AchRouteExecutorBase` (23 adapters, 88 verified sources)

| Protocol family | Coverage | Adapter(s) |
| --- | --- | ---: |
| Constant-product V2 | 18 V2 factories (Uniswap V2, AlienBase V2, BaseSwap V2, SushiSwap V2, PancakeSwap V2, SwapBased V2, DackieSwap V2, Omni V2, QuickSwap V2, and more) | 2 |
| Concentrated liquidity (V3 & Slipstream) | 21 factories (Aerodrome Slipstream V1/V2/V3/New, Uniswap V3, PancakeSwap V3, SushiSwap V3, AlienBase CL, BaseSwap V3, DackieSwap V3, Thick V3, Solidly V3, Topaz CL, and more) | 3 |
| Uniswap V4 & PancakeSwap Infinity | Uniswap V4 PoolManager (hookless + swap-hooks), PancakeSwap Infinity CL V2 (hooks + dynamic fees), PancakeSwap Infinity Bin | 4, 8, 19 |
| Solidly V2 & Algebra | 7 Solidly V2 volatile/stable factories (Aerodrome V2, Aero Basic, Velocimeter, etc.) and 9 Algebra Integral/V1.9 factories (QuickSwap V4, Hydrex, Treble, etc.) | 9, 10 |
| Stable, Vault & Specialized AMMs | Curve (all 5 factories), Fluid DEX T1 (ERC-20 & native ETH), WOOFi V2.2, DODO V2 (`DPP`/`DVM`/`DSP`), Maverick V2, Sky/Spark PSM3, Balancer V2 (+ Gyro ECLP), Balancer V3 (+ Frontier Finance), 12 Safe-allowlisted ERC-4626 vaults (incl. 5 Aave V3 Static aTokens), iZiSwap, EulerSwap V2, 3 Liquidity Book factories (`SectorOne`, `E3`, `Umbrae`) | 11–18, 20, 23–25 |
| Bonding Curves & Proprietary AMMs | Virtuals Bonding (`V1`/`V2`/`V4`), Metric Prop-AMM (6-bracket inventory-aware curves), Oracle AMMs (`ElfoMofi`, `LiquidFi`, `Spire`), `MantaAMMV2` & `Syntropia` | 6, 21, 22, 26 |
| Native ETH ↔ WETH9 | Wrapped/unwrapped automatically by `AchRouteExecutorBase` (`nativeScale = 1`) | No adapter |

The full factory and adapter reference is under [contract addresses](/technical/contract-addresses). A source only contributes when it has a pool for the pair with usable, active liquidity.

## How a route is chosen

- **Live indexed pool state.** Each router keeps supported pools in memory and streams block-by-block state updates across every active protocol family (including V2, V3/Slipstream, `PANCAKE_V3_SWAP`, V4, Solidly, Algebra, Curve, Infinity, and Liquidity Book), with automatic RPC failover and a 30-block freshness safeguard so stale indices never serve unverified quotes.
- **Paths & DAG splits (`v3` / `v4`).** The router searches direct pools, multi-hop paths (up to three hops through deep hub tokens such as `USDC`, `EURC`, `cirBTC` on Arc and `WETH`, `USDC`, `cbBTC`, `EURC`, `USDS` on Base), multi-branch linear splits (`v3`, up to 8 branches with `FLAG_SINGLE_PULL`), and topological directed acyclic graphs (`v4`, up to 16 tokens and 48 total steps) so shared intermediate legs merge cleanly without redundant swaps.
- **Exact pricing (Pricing V2).** Every candidate pool is priced using the same integer math the pool contract executes, including V2/Solidly fixed fees, V3/Slipstream tick-bitmap traversal and per-pool fees, Uniswap V4 LP/protocol/hook fees, Curve StableSwap/CryptoSwap invariants, Balancer weighted/stable/ECLP curves, ERC-4626 conversion rates, and Metric Prop-AMM 6-bracket executable inventory limits (falling back cleanly when a bracket cannot execute).
- **Same-block competitive pool refresh.** Before finalizing large or split trades, competitive candidate pools are refreshed together at the exact quoting block and the split allocation is re-optimized if refreshed prices materially shift — preserving strict gas scoring and response-latency bounds.
- **Net-delivery ranking.** Both internal split selection and cross-provider comparison (against KyberSwap and LI.FI) maximize expected wallet delivery after fees and network gas:

$$
U(r) = \text{out}_{\text{net}}(r)\cdot\bigl(1 - \delta_{\text{src}}\bigr) - \frac{C_{\text{gas}}(r)}{P_{\text{out}}}
$$

where `out_net(r)` is the route's quoted output after pool fees and any applicable AchSwap fee (**0%** on regular and Developer API swaps; fixed or [self-funding dynamic fee](/technical/fee-structure#dynamic-gasless-fees) on gasless swaps), `C_gas(r)` is the route's estimated gas cost in USD (Arc USDC execution gas, or Base L2 execution plus OP-Stack L1 data fee), `P_out` is the output token's reference price in USD, and `δ_src` is the empirical execution-slippage calibration (`0` for AchSwap simulated routes and LI.FI; `0.12 bp` for KyberSwap). See [how the best route is chosen](/achswap/smart-routing#how-the-best-route-is-chosen).

### Continuous split optimization (KKT & Pairwise Frank-Wolfe) {#continuous-split-optimization}

Rather than splitting large trades on a coarse percentage grid, Pricing V2 treats multi-pool liquidity splitting as a **convex optimization problem** over candidate paths `i = 1, ..., n` with total input `X`:

$$
\max_{x_1,\dots,x_n \ge 0} \sum_{i=1}^{n} f_i(x_i) \qquad \text{subject to} \qquad \sum_{i=1}^{n} x_i = X
$$

Because each AMM output curve `f_i(x)` is concave and increasing in input size, the **Karush–Kuhn–Tucker (KKT)** optimality condition states that at the global maximum, every active branch executes at the exact same marginal output rate `λ`:

$$
f_i'(x_i^*) = \lambda \quad (\text{if } x_i^* > 0), \qquad f_i'(0) \le \lambda \quad (\text{if } x_i^* = 0)
$$

1. **Analytic & piecewise inverse marginals `x_i(λ)`:** For constant-product pools with reserves `(R_in, R_out)` and post-fee factor `φ`, the marginal-rate inverse has an exact `O(1)` closed form:

$$
x_i(\lambda) = \operatorname{clamp}\!\left(\frac{\sqrt{R_{\text{out},i}\, R_{\text{in},i}\, \phi_i / \lambda} - R_{\text{in},i}}{\phi_i},\; 0,\; x_{\max,i}\right)
$$

   Concentrated-liquidity pools (V3, Slipstream, Uniswap V4, Lunya, PancakeSwap Infinity CL) build piecewise tick-segment tables inverted via binary search.
2. **Multi-hop chain rule:** For a path of `m` sequential pools `f_1, ..., f_m`, the end-to-end marginal output rate is the product of each hop's marginal derivative along the path:

$$
F_{\text{path}}'(x) = \prod_{k=1}^{m} f_k'\!\bigl(y_{k-1}(x)\bigr), \qquad y_0(x) = x,\quad y_k(x) = f_k\bigl(y_{k-1}(x)\bigr)
$$

3. **1D root solving & gas-aware pruning:** A bounded 1D root solver finds the unique clearing marginal price `λ*` satisfying `∑ x_i(λ*) = X`. Backward greedy pruning then removes any branch whose incremental output improvement does not outweigh its marginal on-chain execution gas:

$$
\Delta \text{out}_{\text{branch}} < \frac{C_{\text{gas,branch}}}{P_{\text{out}}}
$$

4. **Pairwise Frank-Wolfe polish over exact integer math:** Whenever candidate paths share an underlying liquidity pool inside a `v4` DAG, their derivatives are coupled. A final **Pairwise Frank-Wolfe** step shifts flow from the lowest-marginal active branch to the highest-marginal branch directly on exact integer (`BigInt`) pool evaluations, before on-chain `eth_call` verification confirms the final delivery.

## Verification

Before an AchSwap quote is shown, its exact `execute()` call is simulated against live chain state (`eth_call` / `eth_simulateV1`) at the quote's block, and the quote shown is what that simulation actually paid out:

- **Deterministic slot probing:** To simulate ERC-20 inputs for any wallet (even before approvals or without holding the token yet), the router probes standard and non-standard ERC-20 balance/allowance storage slots deterministically in a single call, expanding verified quote coverage across diverse token implementations without relying on paid RPC extensions.
- **Simulation matches or beats the estimate:** you see the verified simulated output.
- **Simulation pays up to 0.01% (1 bp) less than the estimate:** you see the lower simulated amount immediately while the router reconciles pool state in the background.
- **Simulation reverts or deviates further:** the route is repaired, re-allocated (for example around a reverting prop-AMM bracket), or dropped, and the trade is routed again. A route that fails simulation is never shown as verified.

When you build a transaction, it is simulated again from your wallet address with balance/allowance state overrides where needed. As a result:

- A verified quote never shows more than `execute()` would deliver at the quote's block.
- If pool state moves before your transaction is mined, it delivers the new on-chain amount, or reverts cleanly if that falls below `minNetAmountOut`.

## Tokens that are not routed

The route executors require every ERC-20 transfer to move the exact requested amount (`UnsupportedToken` reverts otherwise). Tokens with transfer taxes, reflection or rebasing balances, or transfer restrictions cannot settle on `AchRouteExecutorV3` or `AchRouteExecutorBase`, so AchSwap's router skips them; KyberSwap or LI.FI may still return a quote. Uniswap V4 or PancakeSwap Infinity pools whose hooks behave non-deterministically or are on the hook deny-list are also excluded.

## Exact output

When you enter an amount in the **To** field:

1. The router searches for the smallest input whose verified simulated output reaches your target amount.
2. The built transaction is an exact-input swap spending that quoted input plus your slippage tolerance, with your requested output set as the on-chain minimum `minNetAmountOut`.
3. If the price holds, the extra input purchases slightly more output than requested; if the price moves past your slippage tolerance, the swap reverts and you keep your tokens.

Only AchSwap's router quotes exact output. KyberSwap and LI.FI only quote exact input.

## Route transparency

The swap page shows the winning route regardless of which provider won:

- **AchSwap routes:** every branch, split percentage, and hop with its protocol, pool fee, and pool address. Every pool is resolved on chain by the executor from its immutable factory allowlist.
- **KyberSwap routes:** every path KyberSwap reports, with each pool checked against AchSwap's index of known factories; unrecognized factories are flagged.
- **LI.FI routes:** LI.FI names only its top-level venue, so AchSwap simulates LI.FI's transaction off chain to inspect the underlying pools and check them the same way (nothing is signed or sent).

With **Detailed route** enabled, the app displays the route as text or as an interactive map, alongside each provider's net delivery after gas.

## Price impact

Price impact measures how much less a route delivers than market reference prices, **before** any AchSwap fee:

$$
\text{Impact} = \left(1 - \frac{\text{out}_{\text{gross}}\cdot P_{\text{out}}}{\text{in}\cdot P_{\text{in}}}\right) \times 100\%
$$

Pool fees, hook fees, and liquidity depth count toward price impact; AchSwap's fee (0% on regular swaps, or the active gasless fee) is always shown separately.

- Each token's reference price (`P_in`, `P_out`) comes from its deepest route to core quote assets (`USDC` on Arc; `WETH` / `USDC` on Base) through verified non-custom-curve pools, so thin or manipulated pools cannot skew it.
- The **exact same formula and reference prices** are applied to AchSwap, KyberSwap, and LI.FI, so price impact is directly comparable across providers.
- A **negative** price impact means the route beats the reference price (for example via arbitrage or a slightly better pool rate). Only when a token has no reference price does the app fall back to comparing the trade against a small probe quote on the same pair.

## API

Applications can request verified Arc Mainnet AchSwap routes and ready-to-sign `AchRouteExecutorV3` transactions through the [Developer API](/developers/developer-api). Create a free API key in the [AchSwap Developer Portal](https://developer.achswap.app), or email [support@achswap.app](mailto:support@achswap.app) for higher rate limits. (Base Mainnet Developer API expansion is currently on hold pending full onboarding across Base liquidity pools.)
