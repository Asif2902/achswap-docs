---
sidebar_position: 1
description: "AchSwap's contracts on Arc Mainnet (5042) and Base Mainnet (8453): route executors and adapters, Arc V2/V3 liquidity, Arc-only gasless executor, and Safe + Operator governance."
---

# Smart contracts

AchSwap deploys completely isolated smart-contract suites per chain:

- **Arc Mainnet (`5042`):** V2 and V3 liquidity, **`AchRouteExecutorV3`** + 6 consolidated adapters (IDs `2, 3, 4, 5, 6, 8`), **`AchSponsoredExecutorV5`** (truly gasless zero-approval-tx execution, Arc-only), and the native USDC periphery helper (`AchArcNativeUsdcAdapter`).
- **Base Mainnet (`8453`, swap-only):** **`AchRouteExecutorBase`** (`0x57F8…07e1`) + 23 adapters (IDs `2, 3, 4, 6, 8–26`) covering 88 verified Base DEX sources, vaults, and prop-AMMs. No AchSwap V2/V3 liquidity contracts or gasless executor are deployed on Base. Agent Wallet (Automatic mode) on Base is **next upcoming**; Base Developer Portal / API expansion is **on hold** pending full onboarding across Base pools.

Earlier Arc Mainnet contracts are source-verified on [ArcScan](https://arc.etherscan.io) (checked 20 October 2026). The Arc V3 (9 December 2026), Arc Gasless V5 (`AchSponsoredExecutorV5`, 14 December 2026), and Base Mainnet 23-adapter (11 December 2026) contracts are live and sealed on chain and queued for explorer source verification. Source verification is not an audit: see [security](/technical/security#audit-and-verification-status). Every address and deployment transaction is in the [address reference](/technical/contract-addresses).

## AchSwap V2 and V3

The **V2 factory** creates constant-product pairs, and the **V2 router** handles swaps and liquidity. LP shares are fungible tokens.

The **V3 factory** creates concentrated-liquidity pools with fee tiers of 0.01%, 0.05%, 0.3%, 1% and 10%. The other V3 contracts:

- The **SwapRouter** executes swaps. It is a legacy SwapRouter that requires a deadline, not SwapRouter02.
- The **QuoterV2** returns quotes through calls.
- The **NonfungiblePositionManager** owns positions as NFTs.
- The **migrator** moves V2 positions to V3.

AchSwap's own V4 contracts are not deployed on Arc Mainnet. Uniswap V4 is an independent protocol that AchSwap routes through.

## Swap execution

**`AchRouteExecutorV3`** (Arc `5042`, deployed 9 December 2026, replacing `AchRouteExecutorV2`) and **`AchRouteExecutorBase`** (Base `8453`, unified 23-adapter deployment `0x57F8…07e1` on 11 December 2026) share the same exact-input interface and packed route versions:

- Unified **`v3` linear** routes (up to 8 branches, 8 steps per branch, 48 total steps, optional `FLAG_SINGLE_PULL` so multi-branch inputs pull once) and **`v4` topological DAG** routes (up to 16 tokens, 48 steps, `shareBps` split encoding, strict acyclic `inIdx < outIdx`).
- Direct executor-to-pool settlement via immutable **execution adapters** (no third-party routers):
  - **Arc (`AchRouteExecutorV3`):** Adapter `2` (4 V2 factories; ACTFUN dropped), `3` (13 V3 & Slipstream factories consolidated, incl. Aero CL `0x7F83`), `4` (Uniswap V4), `5` (Lunya), `6` (Virtuals launch curves), `8` (PancakeSwap Infinity CL).
  - **Base (`AchRouteExecutorBase`):** Adapter `2` (18 V2 factories), `3` (21 V3 & Slipstream factories), `4` (Uniswap V4 + swap-hooks), `6` (Virtuals Bonding V1/V2/V4), `8` (PancakeSwap Infinity CL V2 with hooks & dynamic fees), `9` (7 Solidly V2 factories incl. Mode 4), `10` (9 Algebra Integral/V1.9 factories), `11` (Curve all 5 factories), `12` (Fluid DEX T1 ERC-20 & native ETH), `13` (WOOFi V2.2), `14` (DODO V2 `DPP`/`DVM`/`DSP`), `15` (Maverick V2), `16` (Sky/Spark PSM3), `17` (Balancer V2 + Gyro ECLP), `18` (Balancer V3 + Frontier Finance), `19` (PancakeSwap Infinity Bin), `20` (12 Safe-allowlisted ERC-4626 vaults incl. 5 Aave V3 Static aTokens), `21` (Metric Prop-AMM), `22` (Oracle AMMs: `ElfoMofi`, `LiquidFi`, `Spire`), `23` (iZiSwap), `24` (EulerSwap V2), `25` (3 Liquidity Book factories: `SectorOne`, `E3`, `Umbrae`), `26` (`MantaAMMV2`, `Syntropia`).
- Measures what every step actually produced and applies the live protocol fee (currently **0% / 0 bps** on regular & Developer API swaps; Arc gasless swaps collect **0.12%** via the partner slot) once, on the final output. Fees go straight to the AchSwap treasury Safe (`0x0dbd…BCf0`); there is no fee vault.
- Pays the recipient and reverts if the recipient's real balance increase is below `minNetAmountOut`.
- Holds nothing between transactions: each step spends its full input, transient storage guards reentrancy, and Arc native USDC remainders below `10^12` wei are refunded.

The executors do not discover routes. AchSwap's [routing engine](/technical/routing-engine) computes them, and anyone can encode one. The interface, route encoding, adapter payloads and safety rules are on the [swap execution](/technical/swap-execution) page.

## Gasless (Arc Mainnet only)

**`AchSponsoredExecutorV5`** (`0xc71698D0992749315BE73D23F23F1876A3997643`, deployed atomically in 1 tx on 14 December 2026 on Arc `5042`, replacing `AchSponsoredExecutorV4`; not deployed on Base) runs **zero-approval-tx** gasless swaps:

1. If Permit2 lacks allowance, the user signs an exact-amount EIP-2612 `permit` to Permit2 (`value = order.amountIn`, `deadline = order.deadline`) off-chain with $0 gas.
2. The user signs a Permit2 `PermitWitnessTransferFrom` binding the entire swap.
3. An allowlisted relayer submits `executeWithPermit(...)` (or `execute(...)` if allowance already exists) and pays the gas.
4. On chain, the executor applies the exact permit inside `try/catch` (front-run immune), pulls `order.amountIn` via Permit2 (returning allowance to `0`), calls an allowlisted target (`AchRouteExecutorV3`, KyberSwap, or LI.FI), resets router approval to `0`, and enforces `minAmountOut` on the user's actual balance delta.

Inputs are limited to `USDC`, `EURC`, and `cirBTC`. Output tokens are not restricted. See [gasless architecture](/technical/gasless).

## Native USDC helper

**AchArcNativeUsdcAdapter** adds liquidity to AchSwap's own V2 and V3 contracts, and swaps on them, with USDC paid from the native balance. This saves the separate approval transaction.

## Arc USDC

The ERC-20 USDC at `0x3600000000000000000000000000000000000000` has 6 decimals. Native USDC uses 18-decimal units and is the same balance. `AchRouteExecutorV3` accepts and pays either form: it treats both as one balance (10¹² native units per ERC-20 unit), so no conversion step is needed. Pools and ordinary routers use the ERC-20 form. The V2/V3 routers' WETH placeholder is an unsupported contract, so their ETH-path methods are not used on Arc.

## Two-role governance (`Owner` Safe + `Operator` EOA) {#what-the-owners-can-and-cannot-do}

`AchRouteExecutorV3` (Arc), `AchSponsoredExecutorV5` (Arc), and `AchRouteExecutorBase` (Base) use **`Ownable2Step`** owned by the AchSwap treasury Safe (`0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0`) paired with a restricted **Operator EOA** (`0x5820cdcEE868F395eB26fA9b00123f4b7530DC11`). `AchRouteExecutorV3` and `AchRouteExecutorBase` have permanently sealed one-shot bootstraps (`initialized = true`); `AchSponsoredExecutorV5` wired all allowlists atomically in its constructor with zero bootstrap window.

| Contract | Safe (`Owner`) can | Operator (EOA) can | Neither can |
| --- | --- | --- | --- |
| `AchRouteExecutorV3` & `AchRouteExecutorBase` | Unpause after a pause. Activate a scheduled adapter after the 48-hour timelock. Disable an adapter. Lower the fee immediately, or schedule/execute a fee increase (max 1%) after 48 hours. Change the fee recipient (48-hour delay + acceptance). Update `operator`. Transfer ownership (2-step). | Schedule a new adapter (starts 48-hour timelock). Cancel a pending adapter. Emergency `pause()`. | Move user funds. Apply a new fee to a plan signed under an older `feeConfigVersion`. Reuse an existing adapter ID for new bytecode. Renounce ownership. |
| Execution adapters | Clear a denied Uniswap V4 hook (`setHookDenied(hook, false)`, adapter 4 only). | Deny a Uniswap V4 hook (`setHookDenied(hook, true)`, deny-only, adapter 4 only). | Change factories, fees, callback selectors, or PoolManagers. Call an adapter directly (only the executor can). |
| `AchSponsoredExecutorV5` (Arc only) | Add or remove input tokens, targets, spenders, and relayers. Unpause. Rescue tokens/native value sent by mistake to `owner()`. Update `operator`. | Emergency `pause()` and containment `remove*` (cannot add entries or unpause). | Alter a signed swap, pull more than `amountIn`, leave a standing Permit2 allowance, or bypass Permit2 verification. |

Live executor state is tracked on [status.achswap.app](https://status.achswap.app) ([System status](/help/status)).

## Verification

Earlier Arc contracts (V2/V3 DEX, `AchRouteExecutorV2`, `AchRouteExecutor`, `AchSponsoredExecutorV3`) are verified on [ArcScan](https://arc.etherscan.io) (checked 20 October 2026). The new `AchRouteExecutorV3`, `AchSponsoredExecutorV5`, `AchRouteExecutorBase`, and their adapters were compiled with `solc 0.8.24` (`via-IR`, optimizer 200 runs, EVM `cancun`) and are queued for source verification on ArcScan and BaseScan.

See [fees](/technical/fee-structure) and [smart routing](/achswap/smart-routing).
