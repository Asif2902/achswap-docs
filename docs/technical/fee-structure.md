---
sidebar_position: 6
title: Fees
description: "Every fee on AchSwap: 0% regular swaps, 0.12% gasless swaps, 0.25% bridges, partner fees, pool fees and gas paid in USDC."
---

# Fees

## AchSwap routes

A route from AchSwap's router executes on `AchRouteExecutorV2`, which currently charges a **0% (0 bps) promotional protocol fee on regular swaps** (including [Developer API](/developers/developer-api) swaps). This 0% promotional rate is not permanent: the active protocol fee is read live from `feeConfig()` on chain and reported in every quote. When non-zero, it is charged once on the final output — however many splits and hops the route uses — and paid in the same transaction to the AchSwap treasury Safe `0x0dbd33291b0bc85e75465d0d7F261b4cF758BCf0`. There is no fee vault and nothing accrues in the contract.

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

Integrators who call the executor directly (or through the Developer API) may add their own **partner fee** of up to 1%, which is paid to their address in the same transaction. The AchSwap app does not add a partner fee on regular swaps (on gasless swaps, it collects the 0.12% gasless fee to the AchSwap treasury Safe to cover relayer gas).

## LI.FI

LI.FI is a separate provider. The app charges **0% AchSwap fee on regular LI.FI same-chain swaps**, **0.12% on gasless LI.FI swaps**, and **0.25% on LI.FI bridge transfers**, on top of the route's own costs shown by LI.FI. Review the live quote, because the provider and route determine the total.

## KyberSwap

KyberSwap is a separate provider. The app charges **0% AchSwap fee on regular KyberSwap swaps** and **0.12% on gasless KyberSwap swaps**, on top of the route's own costs shown by KyberSwap.

## Comparing providers

The swap screen compares every provider by what its route is expected to deliver: **net output after all fees**, less the route's network cost. A route with a better headline number but a higher fee or more gas does not win by mistake. See [how the best route is chosen](/achswap/smart-routing#how-the-best-route-is-chosen).

## Gasless swaps

Gasless swaps carry a **0.12% AchSwap fee** on the output (paid to the AchSwap treasury Safe across AchSwap, KyberSwap and LI.FI routes) to cover relayer gas sponsorship, while the relayer pays the network gas. Regular swaps where you pay your own gas carry **0%** AchSwap fee.

## Automatic mode

Automatic mode adds no fee of its own. Each trade pays its route's regular fees: **0%** AchSwap fee on swaps and **0.25%** on bridges. The relayer pays the gas and takes back exactly what it paid from the agent wallet's USDC, at most 1 USDC a day. See [Automatic mode](/ai/automatic-mode#gas).

## Pool fees and gas

Each pool charges its own trading fee, which goes to its liquidity providers (on some protocols, partly to the protocol):

- 0.30% for V2 pairs;
- the fee tier for V3 pools;
- the pool's current fee for V4, Slipstream and Lunya pools.

Every quote already includes these fees. Gas is paid in USDC on Arc Mainnet and varies with the transaction and network conditions. A failed transaction can still consume gas.

See [swap execution](/technical/swap-execution), [contract addresses](/technical/contract-addresses#swap-execution), [security](/technical/security) for what the fee limits guarantee, and the [API reference](/developers/api-reference#fees) for how partner fees are calculated.
