---
sidebar_position: 1
description: "AchSwap's contracts on Arc Mainnet (5042) and Base Mainnet (8453): route executors and adapters, zero-approval Gasless V5 executors, Arc V2/V3 liquidity, and Safe + Operator governance."
---

# Smart contracts

AchSwap deploys completely isolated smart-contract suites per chain:

- **Arc Mainnet (`5042`):** V2 and V3 liquidity, **`AchRouteExecutorV3`** + 6 consolidated adapters (IDs `2, 3, 4, 5, 6, 8`), **`AchSponsoredExecutorV5`** (`0xc716…7643`, zero-approval gasless swaps), **Limit Orders** (`AchLimitOrderProtocol` `0x00000000889E…2aeB`, `AchFeeTakerV2` `0x00000000c937…2407`, `AchStopPrice` `0x000000000db0…9a6a`, `AchLimitFiller`), and the native USDC periphery helper (`AchArcNativeUsdcAdapter`).
- **Base Mainnet (`8453`):** **`AchRouteExecutorBase`** (`0x57F8…07e1`) + 23 adapters (IDs `2, 3, 4, 6, 8–26`) covering 88 verified Base DEX sources, vaults, and prop-AMMs, **`AchSponsoredExecutorBaseV5`** (`0x75DF…a784`, zero-approval gasless swaps for `USDC`, `EURC`, and `cbBTC`), **Limit Orders** (reusing canonical 1inch LOP v4 `0x1111…2A65` + `AchFeeTakerV2` `0x00000000c937…2407` + `AchStopPrice` `0x000000000db0…9a6a` + `AchLimitFiller`), and **Agent Wallet V2** (reusing MetaMask Delegation Framework v1.3.0 at the same deterministic addresses as Arc for Base swaps, `WETH9` wrap/unwrap, and Arc ↔ Base agent-wallet bridging). No AchSwap V2/V3 liquidity contracts are deployed on Base. Base Developer Portal / API expansion is **on hold** pending full onboarding across Base liquidity pools.

All **40 / 40 live contracts** across Arc Mainnet (`AchRouteExecutorV3`, 6 V3 adapters, `AchSponsoredExecutorV5`, `AchLimitOrderProtocol`, `AchFeeTakerV2`, `AchStopPrice`, `AchLimitFiller` — 12 contracts) and Base Mainnet (`AchRouteExecutorBase`, 23 adapters, `AchSponsoredExecutorBaseV5`, `AchFeeTakerV2`, `AchStopPrice`, `AchLimitFiller` — 28 contracts) — plus earlier Arc contracts (`AchSwap` V2/V3, `AchRouteExecutorV2`, `AchRouteExecutor`, `AchSponsoredExecutorV3`, `AchFeeTaker` v1) — are **source-verified on Etherscan V2 ([ArcScan](https://arc.etherscan.io) & [BaseScan](https://basescan.org)) and Sourcify**. Source verification is not an audit: see [security](/technical/security#audit-and-verification-status). Every address and deployment transaction is in the [address reference](/technical/contract-addresses).

## AchSwap V2 and V3 (Arc Mainnet)

The **V2 factory** creates constant-product pairs, and the **V2 router** handles swaps and liquidity. LP shares are fungible tokens.

The **V3 factory** creates concentrated-liquidity pools with fee tiers of 0.01%, 0.05%, 0.3%, 1%, and 10%. The other V3 contracts:

- The **SwapRouter** executes swaps. It is a legacy SwapRouter that requires a deadline, not SwapRouter02.
- The **QuoterV2** returns quotes through calls.
- The **NonfungiblePositionManager** owns positions as NFTs.
- The **migrator** moves V2 positions to V3.

AchSwap's own V4 contracts are not deployed on Arc or Base; Uniswap V4 is an independent protocol that AchSwap routes through.

## Swap execution

**`AchRouteExecutorV3`** (Arc `5042`, deployed 9 December 2026, replacing `AchRouteExecutorV2`) and **`AchRouteExecutorBase`** (Base `8453`, unified 23-adapter deployment `0x57F8…07e1` on 11 December 2026) share the same exact-input interface and packed route versions:

- Unified **`v3` linear** routes (up to 8 branches, 8 steps per branch, 48 total steps, optional `FLAG_SINGLE_PULL` so multi-branch inputs pull once) and **`v4` topological DAG** routes (up to 16 tokens, 48 steps, `shareBps` split encoding, strict acyclic `inIdx < outIdx`).
- Direct executor-to-pool settlement via immutable **execution adapters** (no third-party routers):
  - **Arc (`AchRouteExecutorV3`):** Adapter `2` (4 V2 factories; ACTFUN dropped), `3` (13 V3 & Slipstream factories consolidated, incl. Aero CL `0x7F83`), `4` (Uniswap V4), `5` (Lunya), `6` (Virtuals launch curves), `8` (PancakeSwap Infinity CL).
  - **Base (`AchRouteExecutorBase`):** Adapter `2` (18 V2 factories), `3` (21 V3 & Slipstream factories), `4` (Uniswap V4 + swap-hooks), `6` (Virtuals Bonding V1/V2/V4), `8` (PancakeSwap Infinity CL V2 with hooks & dynamic fees), `9` (7 Solidly V2 factories incl. Mode 4), `10` (9 Algebra Integral/V1.9 factories), `11` (Curve all 5 factories), `12` (Fluid DEX T1 ERC-20 & native ETH), `13` (WOOFi V2.2), `14` (DODO V2 `DPP`/`DVM`/`DSP`), `15` (Maverick V2), `16` (Sky/Spark PSM3), `17` (Balancer V2 + Gyro ECLP), `18` (Balancer V3 + Frontier Finance), `19` (PancakeSwap Infinity Bin), `20` (12 Safe-allowlisted ERC-4626 vaults incl. 5 Aave V3 Static aTokens), `21` (Metric Prop-AMM), `22` (Oracle AMMs: `ElfoMofi`, `LiquidFi`, `Spire`), `23` (iZiSwap), `24` (EulerSwap V2), `25` (3 Liquidity Book factories: `SectorOne`, `E3`, `Umbrae`), `26` (`MantaAMMV2`, `Syntropia`).
- Measures what every step actually produced and applies the live protocol fee (currently **0% / 0 bps** on regular & Developer API swaps; gasless swaps collect the active fixed or [dynamic gasless fee](/technical/fee-structure#dynamic-gasless-fees) via the partner slot) once, on the final output. Fees go straight to the AchSwap treasury Safe (`0x0dbd…BCf0`); there is no fee vault.
- Pays the recipient and reverts if the recipient's real balance increase is below `minNetAmountOut`.
- Holds nothing between transactions: each step spends its full input, transient storage guards reentrancy, and Arc native USDC remainders below `10^12` wei are refunded.

The executors do not discover routes. AchSwap's [routing engine](/technical/routing-engine) computes them, and anyone can encode one. The interface, route encoding, adapter payloads, and safety rules are on the [swap execution](/technical/swap-execution) page.

## Gasless (Arc & Base)

**`AchSponsoredExecutorV5`** (`0xc71698D0992749315BE73D23F23F1876A3997643`, Arc `5042`, deployed atomically in 1 tx on 14 December 2026) and **`AchSponsoredExecutorBaseV5`** (`0x75DF8C95b31F0Dac9a68720C072f3d5da40Aa784`, Base `8453`, deployed atomically in 1 tx on 14 December 2026) run **zero-approval-tx** gasless swaps:

1. If Permit2 lacks allowance, the user signs an exact-amount EIP-2612 `permit` to Permit2 (`value = order.amountIn`, `deadline = order.deadline`) off chain (no native gas token needed).
2. The user signs a Permit2 `PermitWitnessTransferFrom` binding the entire swap (`target`, `spender`, `tokenOut`, `minAmountOut`, `recipient`, `value`, `callDataHash`).
3. An allowlisted relayer submits `executeWithPermit(...)` (or `execute(...)` if allowance already exists) — see [gasless fees](/technical/fee-structure#dynamic-gasless-fees).
4. On chain, the executor applies the exact permit inside `try/catch` (mempool front-run DoS immune), pulls `order.amountIn` via Permit2 (returning allowance to `0`), calls an allowlisted target (`AchRouteExecutorV3` / `AchRouteExecutorBase`, KyberSwap, or LI.FI), resets router approval to `0`, and enforces `minAmountOut` on the recipient's actual balance delta.

- **Arc inputs:** `USDC (0x3600)`, `EURC`, and `cirBTC`. Output tokens are unrestricted (including native USDC).
- **Base inputs:** `USDC`, `EURC`, and `cbBTC` (`cbETH` is excluded because it lacks EIP-2612 `permit()`). Output tokens are unrestricted — including native ETH (`address(0)`) with `order.value == 0` strictly enforced on chain.

See [gasless architecture](/technical/gasless) and [dynamic gasless fees](/technical/fee-structure#dynamic-gasless-fees).

## Limit Orders (Arc & Base)

Non-custodial, zero-lockup limit orders run on **verbatim audited 1inch Limit Order Protocol v4.3.5** settlement (`0x1111…2A65` reused directly on Base; CreateX vanity `AchLimitOrderProtocol` `0x00000000889E…2aeB` deployed on Arc) paired with three minimal Safe-owned contracts:

- **`AchFeeTakerV2`** (`Arc & Base: 0x00000000c937…2407`, identical cross-chain CreateX CREATE3 address) — governed subclass of audited 1inch `FeeTaker` v4.3.5 collecting **`0.01%`** (`10 / 1e5`, modifiable `0%`–`0.50%` with instant decreases and Safe-approved 48h timelocked increases) to the Safe while allowing permissionless `0s` head-start public keeper fills (`extraData[6] == 0x00`).
- **`AchLimitFiller`** (`Arc: 0x9FD2…7596`, `Base: 0x6E9F…458A`) — stateless flash-callback helper used solely by AchSwap's fallback keeper with an immutable 2-target swap allowlist (`AchRouteExecutorV3`/`AchRouteExecutorBase` + `KyberSwap` only). Users **never** approve `AchLimitFiller` or any keeper EOA.
- **`AchStopPrice`** (`Arc & Base: 0x000000000db0…9a6a`, the same address on both chains) — answers the price of an order with a [stop loss](/technical/limit-orders#6-take-profit-and-stop-loss) from Chainlink when it fills. Holds no funds and has no approvals. The Safe can add pairs; nobody can change or remove one.

See [Limit orders architecture & audit deep dive](/technical/limit-orders) for contract inheritance diagrams, exact fee/partial-fill math, and permissionless integrator examples.

## Native USDC helper (Arc)

**AchArcNativeUsdcAdapter** adds liquidity to AchSwap's own V2 and V3 contracts, and swaps on them, with USDC paid from the native balance. This saves the separate approval transaction.

## Arc USDC

The ERC-20 USDC at `0x3600000000000000000000000000000000000000` has 6 decimals. Native USDC uses 18-decimal units and is the same balance. `AchRouteExecutorV3` accepts and pays either form: it treats both as one balance (`10^12` native units per ERC-20 unit), so no conversion step is needed. Pools and ordinary routers use the ERC-20 form. The V2/V3 routers' WETH placeholder is an unsupported contract, so their ETH-path methods are not used on Arc.

## Two-role governance (`Owner` Safe + `Operator` EOA) {#what-the-owners-can-and-cannot-do}

`AchRouteExecutorV3` (Arc), `AchSponsoredExecutorV5` (Arc), `AchRouteExecutorBase` (Base), and `AchSponsoredExecutorBaseV5` (Base) use **`Ownable2Step`** owned by the AchSwap treasury Safe (`0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0`) paired with a restricted **Operator EOA** (`0x5820cdcEE868F395eB26fA9b00123f4b7530DC11`). `AchRouteExecutorV3` and `AchRouteExecutorBase` have permanently sealed one-shot bootstraps (`initialized = true`); both Gasless V5 executors wired all allowlists atomically in their constructors with zero bootstrap window.

| Contract | Safe (`Owner`) can | Operator (EOA) can | Neither can |
| --- | --- | --- | --- |
| `AchRouteExecutorV3` & `AchRouteExecutorBase` | Unpause after a pause. Activate a scheduled adapter after the 48-hour timelock. Disable an adapter. Lower the fee immediately, or schedule/execute a fee increase (max 1%) after 48 hours. Change the fee recipient (48-hour delay + acceptance). Update `operator`. Transfer ownership (2-step). | Schedule a new adapter (starts 48-hour timelock). Cancel a pending adapter. Emergency `pause()`. | Move user funds. Apply a new fee to a plan signed under an older `feeConfigVersion`. Reuse an existing adapter ID for new bytecode. Renounce ownership. |
| Execution adapters | Clear a denied Uniswap V4 hook (`setHookDenied(hook, false)`, adapter 4 only). Curate ERC-4626 vaults (Base adapter 20). | Deny a Uniswap V4 hook (`setHookDenied(hook, true)`, deny-only, adapter 4 only). | Change factories, fees, callback selectors, or PoolManagers. Call an adapter directly (only the executor can). |
| `AchSponsoredExecutorV5` & `AchSponsoredExecutorBaseV5` | Add or remove input tokens, targets, spenders, and relayers. Unpause. Rescue tokens/native value sent by mistake to `owner()`. Update `operator`. | Emergency `pause()` and containment `remove*` (cannot add entries or unpause). | Alter a signed swap, pull more than `amountIn`, leave a standing Permit2 allowance, or bypass Permit2 verification. |
| `AchLimitOrderProtocol` (Arc), `AchFeeTakerV2` & `AchLimitFiller` | `pause()` / `unpause()` Arc LOP and `AchLimitFiller`; `addKeeper` / `removeKeeper` / `setOperator` / `rescueTokens` on `AchLimitFiller`; `approveFeeIncrease` (48h cooldown, max `0.50%`), `releaseFeeIncrease`, `decreaseFee`, `cancelFeeIncrease`, `setFeeProposer` on `AchFeeTakerV2`. | Emergency `pause()` and `removeKeeper()` on `AchLimitFiller`; immediate `decreaseFee`, submit/cancel fee increase request, or release Safe-approved increase after 48h on `AchFeeTakerV2`. | Move maker funds, raise limit fee above `0.50%` or skip the 48h Safe-approved delay, block maker cancellations (`cancelOrder`/`increaseEpoch`), alter signed prices, add swap targets to `AchLimitFiller`, or `renounceOwnership()`. |
| `AchStopPrice` | Add a pair of a coin and its Chainlink price. | Nothing. | Change or remove a pair, change a signed order, pause it, hold or move funds, or renounce ownership. |

Live executor state is tracked on [status.achswap.app](https://status.achswap.app) ([System status](/help/status)).

## Verification

All **40 / 40 live contracts** across Arc Mainnet (`AchRouteExecutorV3`, 6 V3 adapters, `AchSponsoredExecutorV5`, `AchLimitOrderProtocol`, `AchFeeTakerV2`, `AchStopPrice`, `AchLimitFiller` — 12 contracts) and Base Mainnet (`AchRouteExecutorBase`, 23 adapters, `AchSponsoredExecutorBaseV5`, `AchFeeTakerV2`, `AchStopPrice`, `AchLimitFiller` — 28 contracts) — as well as earlier Arc contracts (`AchSwap` V2/V3, `AchRouteExecutorV2`, `AchRouteExecutor`, `AchSponsoredExecutorV3`, `AchFeeTaker` v1) — are **source-verified on Etherscan V2 ([ArcScan](https://arc.etherscan.io) & [BaseScan](https://basescan.org)) and Sourcify**.

See [fees](/technical/fee-structure) and [smart routing](/achswap/smart-routing).
