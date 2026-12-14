---
sidebar_position: 9
description: How AchSwap counts swap and bridge volume, trades and wallets on its Analytics page, from on-chain records and LI.FI transfer data.
---

# Analytics

The **Analytics** page at [trade.achswap.app/analytics](https://trade.achswap.app/analytics) (also linked under **More → Analytics** in the app) shows how much has been traded through AchSwap. Every figure is counted from on-chain events and LI.FI transfer records you can check yourself. Nothing is estimated or projected: a day without trades shows zero.

## What's on the page

**All-time overview.** Total cumulative swap and bridge volume since the first recorded trade, total verified trades and unique wallets, a swaps-vs-bridges share bar, and a **Today (UTC)** live summary.

For the period you pick (`7D`, `30D`, `90D` or `All`):

| Figure | What it counts |
| --- | --- |
| **Volume** | The USD value of swaps and bridges together. |
| **Swaps** | Swaps made through AchSwap, and their value. |
| **Bridges** | Bridge transfers made through AchSwap, and their value. |
| **Wallets** | Distinct wallets that made at least one trade. |

Each figure shows the change against the previous period of the same length, for example the last 30 days against the 30 before.

Below the totals:

- **Protocol insights**: average trade size (with swap and bridge averages), peak single day in the selected period, and data coverage (percentage of trades with a USD price feed and active UTC days).
- **Daily activity**: interactive chart per UTC day with **Volume**, **Trades**, **Wallets**, and **Cumulative** views, plus a tabular view toggle.
- **Volume by routing source**: separate volume and trade breakdown across **AchSwap** (native Arc & Base aggregators), **KyberSwap**, and **LI.FI** (with swaps and cross-chain bridges shown separately).
- **Most traded pairs**: swap volume by token pair in either direction.
- **Top traded tokens**: swap volume touching each listed token on either side of a swap.
- **Bridge routes**: cross-chain bridge volume by source and destination network.

A **Live** dot next to the update time means the figures are current. **Delayed** means the latest records are more than 15 minutes old.

## How trades are counted

**Swaps** are counted when:

- they settle on AchSwap's route executors — **`AchRouteExecutorV3`** (`0xC78789b1c32DF7Dc2d92CE5795777AC5F3E0c1Cb`, plus earlier `AchRouteExecutorV2` and `AchRouteExecutor` history on Arc) and **`AchRouteExecutorBase`** (`0x57F8C5C1950E70162778EE9643A9455D830407e1` on Base) — or gasless executors (**`AchSponsoredExecutorV5`** `0xc716…7643` and earlier V4/V3/V2 on Arc; **`AchSponsoredExecutorBaseV5`** `0x75DF…a784` on Base), which you can inspect on [ArcScan](https://arc.etherscan.io) and [BaseScan](https://basescan.org); or
- they were placed on AchSwap and filled by KyberSwap or LI.FI, recognised by the verified AchSwap fee/integrator record they carry (inner calls from gasless executors are deduplicated so each swap counts once).

Swaps made directly on other DEXs, or through other apps, are not counted, even when they use the same pools.

**Bridges** are counted from LI.FI's record of each transfer made through AchSwap's bridge. Transfers that were refunded are left out.

**USD values** are resolved at recording time via AchSwap's 4-layer dynamic pricing engine (local Arc/Base router reference prices → cached market snapshot → DeFiLlama → 24-hour bounded last-known-good store; verified non-yield USD stables at $1.00, zero hardcoded volatile fallbacks). A trade is never revalued later, so subsequent market moves don't change past volume. A trade whose token cannot be reliably priced counts as a trade with $0 volume.

**Days** are UTC days. Each trade is counted once, on the day it happened.

## Privacy

The page shows aggregate protocol totals only. Unique wallets are counted, and no wallet addresses, transaction hashes, or fee revenue totals are exposed.

## How this differs from pool figures

A [pool page](/achswap/pools) shows the volume of one AchSwap pool, including trades routed into it from other apps. The Analytics page shows trades made through AchSwap, whichever pools they used. The two measure different things, so their numbers don't add up to each other.
