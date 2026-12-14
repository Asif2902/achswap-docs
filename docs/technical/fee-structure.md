---
sidebar_position: 6
title: Fees
description: "Every fee on AchSwap: 0% regular swaps on Arc and Base, 0.12% Arc gasless / 0.05% default Base gasless, 0.25% bridges, partner fees, pool fees and gas."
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

Integrators who call the executor directly (or through the Developer API) may add their own **partner fee** of up to 1%, which is paid to their address in the same transaction. The AchSwap app does not add a partner fee on regular swaps (on gasless swaps, it collects the chain's gasless fee to the AchSwap treasury Safe to cover relayer gas: **0.12%** on Arc, **0.05% default** on Base).

## LI.FI

LI.FI is a separate provider. The app charges **0% AchSwap fee on regular LI.FI same-chain swaps**, **0.12% on Arc gasless LI.FI swaps**, **0.05% (default) on Base gasless LI.FI swaps**, and **0.25% on LI.FI bridge transfers**, on top of the route's own costs shown by LI.FI. Review the live quote, because the provider and route determine the total.

## KyberSwap

KyberSwap is a separate provider. The app charges **0% AchSwap fee on regular KyberSwap swaps**, **0.12% on Arc gasless KyberSwap swaps**, and **0.05% (default) on Base gasless KyberSwap swaps**, on top of the route's own costs shown by KyberSwap.

## Comparing providers

The swap screen compares every provider by what its route is expected to deliver: **net output after all fees**, less the route's network cost. A route with a better headline number but a higher fee or more gas does not win by mistake. See [how the best route is chosen](/achswap/smart-routing#how-the-best-route-is-chosen).

## Gasless swaps

| Network | Gasless fee | Default minimum |
| --- | --- | --- |
| **Arc Mainnet (`5042`)** | **0.12%** (12 bps) | **$5.00** |
| **Base Mainnet (`8453`)** | **0.05%** (5 bps default, adjustable) | **$1.00** |

The gasless fee is paid directly to the AchSwap treasury Safe across AchSwap, KyberSwap, and LI.FI routes to cover relayer gas sponsorship, while the relayer pays network gas. Regular swaps where you pay your own gas carry **0%** AchSwap fee on both networks. Gasless swaps earn full daily swap XP on both chains — see [Gasless swaps and XP](/quests/earning-xp#gasless-swaps-and-xp).

## Automatic mode

Automatic mode adds no fee of its own. Each trade pays its route's regular fees: **0%** AchSwap fee on swaps and **0.25%** on bridges. The relayer pays the gas and takes back exactly what it paid from the agent wallet's USDC, at most 1 USDC a day. See [Automatic mode](/ai/automatic-mode#gas).

## Pool fees and gas

Each pool charges its own trading fee, which goes to its liquidity providers (on some protocols, partly to the protocol):

- 0.30% for V2 pairs;
- the fee tier for V3 pools;
- the pool's current fee for V4, Slipstream and Lunya pools.

Every quote already includes these fees. Gas is paid in USDC on Arc Mainnet and varies with the transaction and network conditions. A failed transaction can still consume gas.

See [swap execution](/technical/swap-execution), [contract addresses](/technical/contract-addresses#swap-execution), [security](/technical/security) for what the fee limits guarantee, and the [API reference](/developers/api-reference#fees) for how partner fees are calculated.
