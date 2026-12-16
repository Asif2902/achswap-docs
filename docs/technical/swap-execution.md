---
sidebar_position: 2
description: "AchRouteExecutorV3 (Arc) and AchRouteExecutorBase (Base) reference: execute() interface, v3 linear and v4 DAG packed routes, limits, validation, adapters, and two-role governance."
---

# Swap execution

Every native AchSwap route executes in one transaction on **`AchRouteExecutorV3`** (`0xC78789b1c32DF7Dc2d92CE5795777AC5F3E0c1Cb`) on **Arc Mainnet (`5042`)** or **`AchRouteExecutorBase`** (`0x57F8C5C1950E70162778EE9643A9455D830407e1`) on **Base Mainnet (`8453`)**. Both executors share the same `execute()` signature, run an exact-input plan through a fixed set of immutable execution adapters, charge the protocol fee once on final output, pay the recipient, and verify the recipient's actual balance delta against `minNetAmountOut`.

Both executors hold no funds between transactions, make no arbitrary calls, use no `delegatecall`, and protect execution with EIP-1153 transient reentrancy locks.

On **Arc Mainnet**, `AchRouteExecutorV3` replaced `AchRouteExecutorV2` (`0xF69036De0e32566CfF7C79c29229D441cdE3e48E`) on 9 December 2026 with `v3` linear (`FLAG_SINGLE_PULL`) and `v4` topological DAG routes, compact adapter payload support, consolidated adapter 3 (all 13 V3/Slipstream factories including Aero CL `0x7F83`), ACTFUN removed from adapter 2, adapter 8 (PancakeSwap Infinity CL), and Safe-owned two-role governance. Addresses and deployment transactions for both chains are in [contract addresses](/technical/contract-addresses).

## Interface

```solidity
function execute(SwapRequest calldata request, PartnerFeeConfig calldata partner, bytes calldata route)
    external payable returns (uint256 netAmountOut);

struct SwapRequest {
    address tokenIn;          // address(0): native USDC (Arc) or native ETH (Base), sent as msg.value
    address tokenOut;         // address(0): native USDC (Arc) or native ETH (Base), paid as value
    address recipient;        // receives the output
    uint256 amountIn;         // exact input, in tokenIn's base units
    uint256 minNetAmountOut;  // least the recipient must receive, after every fee
    uint256 deadline;         // unix seconds
    uint64  feeConfigVersion; // must equal feeConfig().version
}

struct PartnerFeeConfig {
    address recipient;        // ignored when bps is 0
    uint16  bps;              // optional integrator (or gasless) fee, at most 100 (1%)
}
```

`netAmountOut` is how much the recipient's balance actually increased (in native 18-decimal units for native output).

| Read function | Returns |
| --- | --- |
| `feeConfig()` | `(protocolFeeRecipient, protocolFeeBps, version)` |
| `adapters(uint16 id)` | `(implementation, active)` |
| `paused()` | `true` while execution is paused |
| `operator()` | The restricted Operator EOA address |
| `nativeAlias()`, `nativeScale()` | Arc: `0x3600…0000` and `10^12`; Base: `WETH9` (`0x4200…0006`) and `1` |
| `pendingAdapters(uint16 id)` | A scheduled adapter and the timestamp it can be activated |
| `pendingProtocolFeeBps()`, `pendingProtocolFeeValidAt()` | A scheduled fee increase |
| `pendingProtocolFeeRecipient()`, `pendingRecipientValidAt()` | A scheduled fee-recipient change |

## Route encoding

`AchRouteExecutorV3` (Arc) and `AchRouteExecutorBase` (Base) both accept two packed calldata route versions (replacing legacy `v2` used by `AchRouteExecutorV2`):

**Version 3 — linear branches (with optional single-pull flag):**

```text
uint8   version        = 3
uint8   flags          = 0x00 | 0x01 (FLAG_SINGLE_PULL)
uint8   branchCount    (1..8)
per branch:
  uint128 amountIn
  uint8   stepCount    (1..8, max 48 total steps)
  per step:
    uint16  adapterId
    address tokenOut
    uint16  dataLength
    bytes   data       (dataLength bytes; compact or ABI-encoded)
```

**Version 4 — topological DAG (split/merge routing without redundant hops):**

```text
uint8     version            = 4
uint8     flags              = 0x00 | 0x01 (FLAG_SINGLE_PULL)
uint8     tokenCount         (2..16; index 0 = start token, tokenCount-1 = end token)
address[] intermediateTokens (tokenCount - 2 unique nonzero addresses)
uint8     stepCount          (1..48)
per step:
  uint8   inIdx
  uint8   outIdx             (strict topological order: inIdx < outIdx <= tokenCount - 1)
  uint16  adapterId
  uint16  shareBps           (1..10000 share of remaining balance at inIdx)
  uint16  dataLength
  bytes   data               (dataLength bytes)
```

On **Arc**, native USDC (`address(0)`, 18 decimals) is represented inside routes by `0x3600…0000` (6 decimals, `nativeScale = 10^12`). On **Base**, native ETH (`address(0)`, 18 decimals) is represented inside routes by `WETH9` (`0x4200…0006`, 18 decimals, `nativeScale = 1`); the Base executor wraps incoming `msg.value` and unwraps native ETH output automatically.

Example (`version 3` linear split): 1 USDC (`1,000,000` units) to token `X`, with `FLAG_SINGLE_PULL` (`0x01`) so ERC-20 input is pulled once instead of twice. 70% goes through a V2 pair and 30% goes through two concentrated pools via EURC:

```text
version 3, flags 0x01 (FLAG_SINGLE_PULL), 2 branches
branch 0  amountIn 700000  1 step:  (2, X,    abi.encode(v2Factory))
branch 1  amountIn 300000  2 steps: (3, EURC, abi.encode(v3Factory, 500)),
                                    (3, X,    abi.encode(v3Factory, 3000))
```

In a **`version 4` DAG**, multiple pools feeding the same intermediate token (for example, `WETH → USDC` split across Aerodrome and Uniswap V3, then `100%` of the combined `USDC` swapped into `cbBTC` on Curve) share one intermediate node `inIdx`, avoiding duplicate second-hop swaps and saving gas.

### Limits

| Limit | Value |
| --- | --- |
| Encoded route | 24,576 bytes |
| Branches (`v3`) | 8 |
| Steps per branch (`v3`) | 8 |
| Steps in total (`v3` / `v4`) | 48 (legacy `v2` was 32) |
| DAG tokens (`v4`) | 16 |
| Step `data` | 2,048 bytes |
| Protocol fee | 100 bps (1%) |
| Partner fee | 100 bps (1%) |

### Validation

`execute` reverts unless all of these hold (the route is checked as it runs, so anything wrong reverts the whole transaction):

- Execution is not paused, and `block.timestamp ≤ deadline`.
- `feeConfigVersion` equals the live `feeConfig().version`, so a plan built under one fee can never execute under another.
- `amountIn > 0`, `minNetAmountOut > 0`, and `tokenIn ≠ tokenOut` (native currency and its chain's `nativeAlias` count as the same token).
- The recipient is not the zero address, the executor, or a registered adapter. The same applies to the partner recipient when `partner.bps > 0`.
- `msg.value` equals `amountIn` for native input and is zero otherwise.
- The route is version `3` or version `4` and is consumed exactly: no trailing or missing bytes.
- For `v3`, every branch has a positive `amountIn` and 1–8 steps, and the branch inputs sum to exactly `amountIn / nativeScale`. For `v4`, every step obeys strict topological ordering (`inIdx < outIdx`), `shareBps` is in `1..10000`, and no unspent intermediate balance remains.
- Every step names an active adapter and does not output its own input token or `address(0)`. The final output token matches `tokenOut` (or `nativeAlias` for native output).

## Execution sequence

1. **Pull the input.** With `FLAG_SINGLE_PULL` (`0x01`), an ERC-20 input is pulled once from `msg.sender` via `transferFrom(msg.sender, executor, amountIn)` (without the flag, `v3` pulls branch by branch). The executor verifies its balance rose by the exact requested amount, so fee-on-transfer or rebasing tokens revert immediately with `UnsupportedToken`. On Arc, native USDC arrives as `msg.value` directly in the executor's `0x3600` balance; on Base, native ETH is wrapped into `WETH9`.
2. **Run the steps.** Input stays inside the executor until a pool requests it. For each step the executor records the active adapter, input token, and amount in transient storage and calls the adapter. The adapter pulls payment exclusively via `executor.pay(token, to, amount)` — restricted to the active adapter, that step's input token, and at most the remaining step input — and must spend 100% of the step's input. The executor measures the step's real output as the rise in its own `tokenOut` balance; zero output reverts.
3. **Take the fees.** Let `grossOut` be the total output produced across all branches or DAG terminal edges. Both fees round down in exact integer arithmetic:

$$
\text{protocolFee} = \left\lfloor \frac{\text{grossOut} \cdot \text{protocolFeeBps}}{10{,}000} \right\rfloor, \qquad
\text{partnerFee} = \left\lfloor \frac{\text{grossOut} \cdot \text{partner.bps}}{10{,}000} \right\rfloor
$$

$$
\text{netOut} = \text{grossOut} - \text{protocolFee} - \text{partnerFee} \ge \text{minNetAmountOut}
$$

   For Arc native USDC output, both fees are computed in whole 6-decimal units and scaled by `10^12`. If `netOut < minNetAmountOut`, the executor reverts with `Slippage`. Otherwise it transfers `protocolFee` to `protocolFeeRecipient` and `partnerFee` to `partner.recipient` (when non-zero).
4. **Pay the recipient.** On Base native ETH output, the executor unwraps `WETH9` and sends native ETH; otherwise it transfers `netOut` and measures the recipient's actual balance delta (starting *after* fee transfers so a fee paid to the recipient never counts toward `minNetAmountOut`).
5. **Refund dust.** On Arc native input, any remainder of `msg.value` below one 6-decimal unit (`< 10^12` wei) is refunded to `msg.sender`. Pre-existing balances in the executor are never used or paid out.
6. **Emit `Executed`.**

```solidity
event Executed(address indexed payer, address indexed recipient, address indexed tokenOut,
    address tokenIn, uint256 amountIn, uint256 grossOut, uint256 netOut,
    uint256 protocolFee, address partnerRecipient, uint256 partnerFee, bytes32 routeHash);
```

`routeHash` is `keccak256(route)`. Amounts are in the request's token units (18-decimal native units when native). The event signature is unchanged across V1, V2, V3, and Base executors.

## Adapters

Rules that apply to every adapter on both Arc and Base:

- Only the chain's executor can call it, and it delivers swap output strictly to the executor.
- It spends 100% of the step's input through `executor.pay`; partial fills revert.
- Every step must produce positive output.
- Pools are resolved through an immutable configured factory allowlist (or allowlisted singleton/vault), so a step can never call an arbitrary user-supplied address.
- Adapter factory/fee/callback configuration is immutable after deployment. Only Adapter 4's Uniswap V4 hook deny-list (and Adapter 20's vault allowlist on Base) can be updated by governance.

### Arc Mainnet (`AchRouteExecutorV3`) — 6 consolidated adapters

| Id | Contract | Step `data` | Trades |
| ---: | --- | --- | --- |
| 2 | `AchV2PairAdapterV3` | `abi.encode(address factory)` (or compact) | Constant-product pairs from 4 V2 factories (ACTFUN dropped) |
| 3 | `AchV3PoolAdapterV3` | `abi.encode(address factory, int24 key)` (or compact) | Concentrated-liquidity pools across all 13 V3 & Slipstream factories (incl. Aero CL `0x7F83`) |
| 4 | `AchV4HookAdapterV3` | `abi.encode(PoolKey key, bool zeroForOne, uint160 priceLimit, bytes hookData)` | Uniswap V4 pools, hookless and hooked |
| 5 | `AchLunyaPoolAdapterV3` | `abi.encode(address factory, uint8 poolType)` | Lunya concentrated and constant-product pools |
| 6 | `AchVirtualsBondingAdapterV3` | `abi.encode(address bonding)` | Virtuals launch curves against VIRTUAL |
| 8 | `AchInfinityCLAdapterV3` | `abi.encode(PoolKey key, bool zeroForOne, bytes hookData)` | PancakeSwap Infinity CL pools (hook-free, fixed-fee) |

There is no adapter 1 (native USDC requires no conversion step) and no adapter 7 on V3 (Aero CL's `0x7F83` factory was consolidated directly into adapter 3).

### Base Mainnet (`AchRouteExecutorBase`) — 23 adapters (88 verified sources)

| Id(s) | Contracts | Protocols covered |
| ---: | --- | --- |
| 2, 3 | `AchV2PairAdapterBase`, `AchV3PoolAdapterBase` | 18 V2 constant-product factories and 21 V3 / Slipstream factories |
| 4, 8, 19 | `AchV4HookAdapterBase`, `AchInfinityCLAdapterBase`, `AchInfinityBinAdapterBase` | Uniswap V4 (+ swap-hooks), PancakeSwap Infinity CL V2 (+ hooks & dynamic fees), PancakeSwap Infinity Bin |
| 6 | `AchVirtualsBondingAdapterBase` | Virtuals Bonding (`V1`, `V2`, `V4`) |
| 9, 10 | `AchSolidlyV2AdapterBase`, `AchAlgebraAdapterBase` | 7 Solidly V2 volatile/stable factories (incl. Mode 4) and 9 Algebra Integral/V1.9 factories |
| 11–18 | Curve, Fluid T1, WOOFi V2.2, DODO V2, Maverick V2, Sky PSM3, Balancer V2, Balancer V3 | Curve (5 factories), Fluid DEX T1 (ERC-20 & native ETH), WOOFi V2.2, DODO V2 (`DPP`/`DVM`/`DSP`), Maverick V2, Sky/Spark PSM3, Balancer V2 (+ Gyro ECLP), Balancer V3 (+ Frontier Finance) |
| 20 | `AchERC4626AdapterBase` | 12 Safe-allowlisted ERC-4626 vaults (incl. 5 Aave V3 Static aTokens) |
| 21, 22, 26 | Metric, Oracle AMM, Manta Prop | Metric Prop-AMM, `ElfoMofi`, `LiquidFi`, `Spire`, `MantaAMMV2`, `Syntropia` |
| 23–25 | iZiSwap, EulerSwap V2, Liquidity Book | iZiSwap DL-AMM, EulerSwap V2, and 3 Liquidity Book factories (`SectorOne`, `E3`, `Umbrae`) |

Every adapter address and factory allowlist is listed under [contract addresses](/technical/contract-addresses).

### 2 · V2 pairs

The pair is resolved via `factory.getPair(tokenIn, tokenOut)`. The executor pays the input to the pair, and the adapter requests the exact constant-product invariant output:

$$
\Delta y = \left\lfloor \frac{\Delta x \cdot m \cdot R_y}{R_x \cdot d + \Delta x \cdot m} \right\rfloor
$$

where `m/d` is the factory's fixed fee factor (`997/1000` for 0.30% factories; `9975/10000`, `998/1000`, `9984/10000`, or `9900/10000` on Base factories with custom tiers). The pair verifies its invariant on chain, so any shortfall or transfer tax reverts the step.

### 3 · V3 and Slipstream pools

The pool is resolved via `factory.getPool(token0, token1, key)`:

- For fee-keyed factories (Uniswap V3, PancakeSwap V3, and forks), `key` is the fee tier in hundredths of a basis point (e.g., `100`, `500`, `3000`).
- For tick-spacing-keyed factories (Slipstream, Aerodrome, Solidly V3), `key` is the pool's tick spacing.

The adapter calls `pool.swap(executor, zeroForOne, amountIn, limit, "")` with the full range price limit so partial fills revert. Each factory is configured with its exact callback selector (`uniswapV3SwapCallback`, `pancakeV3SwapCallback`, etc.). Transient storage enforces exactly one callback from the active pool with the exact expected input and positive output. `poolFor(tokenA, tokenB, factory, key)` resolves any valid payload on chain.

### 4 · Uniswap V4

Each step runs inside `PoolManager.unlock`. The adapter accepts callbacks exclusively from the chain's `PoolManager`, verifies and clears the transient payload hash before any external call, enforces exact-input settlement, and settles balances directly with the executor. Any hook may run unless placed on the deny-list (`deniedHook(hook)`). A hook that alters the input amount reverts, and the executor's `minNetAmountOut` always protects the recipient.

### 5 · Lunya (Arc)

Pools resolve via Lunya's factory `getPool(token0, token1, poolType)` (`0` concentrated, `1` constant product, `2` stable) using callback selector `0xd9c40d3a` under the same single-callback transient guard as adapter 3.

### 6 · Virtuals launch curves

Trades pre-graduation Virtuals launch tokens against `VIRTUAL` via the configured Bonding contract (`buy` / `sell`). The executor pays input to the adapter, which grants an exact-amount approval to the configured `FRouter` and resets the approval to `0` in the same step. Launches still in their anti-sniper period are excluded by the router; graduated tokens trade on V2 pools via adapter 2.

## Native currency handling

- **Arc Mainnet (native USDC):** `tokenIn = address(0)` sends 18-decimal `msg.value` directly into the executor's `0x3600` balance (`nativeScale = 10^12`), needing no approval and no wrap step. Dust below `10^12` wei is refunded to `msg.sender`.
- **Base Mainnet (native ETH):** `tokenIn = address(0)` wraps `msg.value` into `WETH9` (`nativeScale = 1`) with no approval step; `tokenOut = address(0)` unwraps `WETH9` and pays native ETH to `recipient`.

## Errors

| Error | Cause |
| --- | --- |
| `Paused()` | Execution is paused. |
| `Expired()` | `block.timestamp` is past `deadline`. |
| `StaleFeeConfig()` | `feeConfigVersion` is not the live fee configuration. Request a new quote. |
| `InvalidRoute()` | Invalid encoding, limit exceeded, broken token chain, mismatched input sum, inactive adapter, or unspent input. |
| `InvalidValue()` | `msg.value` does not match `amountIn` (or non-zero for ERC-20 input). |
| `InvalidConfig()` | Partner fee exceeds `100 bps`, or a disallowed recipient address was passed. |
| `UnsupportedToken()` | A token moved a different amount than requested (transfer taxes, rebasing, or blocked transfers). |
| `Slippage()` | Net output is below `minNetAmountOut`, or a step produced zero output. |
| `NativeTransferFailed()` | A native USDC/ETH payment was rejected by its receiver. |
| `NotPayer()` | `pay` was called by anything other than the active adapter for the current step's input token. |

Adapters revert with concise reasons (`pool`, `partial fill`, `partial input`, `zero output`, `hook denied`, `callback sender`, `callback selector`).

## Administration

`AchRouteExecutorV3` (Arc) and `AchRouteExecutorBase` (Base) use two-role governance: the **AchSwap treasury Safe** (`0x0dbd…BCf0`) as `Ownable2Step` **Owner**, paired with a restricted **Operator EOA** (`0x5820…DC11`). Both executors have permanently sealed one-shot bootstraps (`initialized = true`).

| Action | Who | Delay |
| --- | --- | --- |
| Pause execution (`pause`) | Owner or Operator | Immediate (`unpause` / `activate` is Owner Safe only) |
| Disable an adapter | Owner (Safe) | Immediate. The ID can never be re-enabled or reassigned. |
| Schedule a new adapter (`scheduleAdapter`) | Owner or Operator | Starts 48-hour timelock (`cancelAdapter` also available) |
| Activate a scheduled adapter (`activateAdapter`) | Owner (Safe) | After 48-hour timelock |
| Lower the protocol fee (`decreaseProtocolFee`) | Owner (Safe) | Immediate |
| Raise the protocol fee (`scheduleProtocolFee` → `executeProtocolFee`) | Owner (Safe) | 48-hour timelock, hard-capped at `100 bps` (1%) |
| Change fee recipient (`scheduleProtocolFeeRecipient` → `acceptProtocolFeeRecipient`) | Owner (Safe) + new recipient | 48-hour timelock + acceptance |
| Deny / clear a Uniswap V4 hook (`setHookDenied`) | Operator (deny-only) / Owner Safe (deny or clear) | Immediate |
| Rotate `operator` / transfer ownership | Owner (Safe) | Two-step ownership transfer; renouncing is disabled |

Every fee or recipient change increments `feeConfig().version`, invalidating quotes built under the old fee. Neither the Owner nor the Operator can move user funds.

## Calling the executor directly

The simplest integration on Arc is the [Developer API](/developers/developer-api), which returns a verified plan and builds/simulates the transaction. To encode a `v3` route directly (ethers v6):

```ts
import { AbiCoder, Contract, JsonRpcProvider, Wallet, ZeroAddress, getAddress } from "ethers";

// Arc Mainnet: AchRouteExecutorV3 (Base Mainnet: 0x57F8C5C1950E70162778EE9643A9455D830407e1)
const EXECUTOR = "0xC78789b1c32DF7Dc2d92CE5795777AC5F3E0c1Cb";
const FLAG_SINGLE_PULL = 0x01;
const coder = AbiCoder.defaultAbiCoder();
const hex = (value: bigint | number, bytes: number) => BigInt(value).toString(16).padStart(bytes * 2, "0");

type RouteStep = { adapterId: number; tokenOut: string; data: string };
type RouteBranch = { amountIn: bigint; steps: RouteStep[] };

// Packed v3 linear route: [{ amountIn, steps: [{ adapterId, tokenOut, data }] }].
function encodeRouteV3(branches: RouteBranch[], flags = FLAG_SINGLE_PULL): string {
  let out = "0x" + hex(3, 1) + hex(flags, 1) + hex(branches.length, 1);
  for (const b of branches) {
    out += hex(b.amountIn, 16) + hex(b.steps.length, 1);
    for (const s of b.steps) {
      const data = s.data.slice(2);
      out += hex(s.adapterId, 2) + getAddress(s.tokenOut).slice(2).toLowerCase() + hex(data.length / 2, 2) + data;
    }
  }
  return out;
}

async function executeDirectRoute() {
  const provider = new JsonRpcProvider("https://rpc.mainnet.arc.io");
  const signer = new Wallet(process.env.PRIVATE_KEY!, provider);
  const recipient = await signer.getAddress();

  const tokenIn = "0x3600000000000000000000000000000000000000"; // Arc USDC (6 decimals)
  const tokenOut = "0xbEf5f6d51CB62b58e6A8f77868681825C6fe21c1"; // Arc EURC (6 decimals)
  const v3Factory = "0xf0db7b58379503491d857dB50AC9ece64c653918"; // Uniswap V3 factory on Arc
  const amountIn = 10_000_000n; // 10 USDC
  const minNetAmountOut = 8_500_000n; // set from a fresh quote + slippage
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 1200);

  // One branch with one step: tokenIn -> tokenOut on a fee-keyed V3 pool.
  // Adapter 3's poolFor(tokenIn, tokenOut, v3Factory, 500) must return a non-zero pool.
  const route = encodeRouteV3([
    { amountIn, steps: [{ adapterId: 3, tokenOut, data: coder.encode(["address", "int24"], [v3Factory, 500]) }] },
  ]);

  const executor = new Contract(EXECUTOR, [
    "function feeConfig() view returns (address protocolFeeRecipient, uint16 protocolFeeBps, uint64 version)",
    "function execute((address tokenIn, address tokenOut, address recipient, uint256 amountIn, uint256 minNetAmountOut, uint256 deadline, uint64 feeConfigVersion) request, (address recipient, uint16 bps) partner, bytes route) payable returns (uint256)",
  ], signer);

  const [, , version] = await executor.feeConfig();
  // Approve EXECUTOR for amountIn of tokenIn first (native USDC on Arc / native ETH on Base needs no approval).
  await executor.execute(
    { tokenIn, tokenOut, recipient, amountIn, minNetAmountOut, deadline, feeConfigVersion: version },
    { recipient: ZeroAddress, bps: 0 },
    route,
  );
}

executeDirectRoute().catch(console.error);
```

Always simulate with `eth_call` before sending and set `minNetAmountOut` from a fresh quote. ERC-20 approvals granted to `AchRouteExecutor` or `AchRouteExecutorV2` do not carry over to `AchRouteExecutorV3`.

## Previous Arc executors

- **`AchRouteExecutorV2`** (`0xF69036De0e32566CfF7C79c29229D441cdE3e48E`, active 20 October to 9 December 2026): executed packed `v2` linear routes across adapters 2–8; remains indexed for trade history and XP.
- **`AchRouteExecutor`** (`0x1B844738455b8060D12839331b35893526E9d314`, active 1 to 20 October 2026): executed ABI-encoded `v1` routes with adapter 1 (`AchNativeAliasAdapter`); remains indexed for historical records.
