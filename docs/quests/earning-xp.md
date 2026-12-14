---
sidebar_position: 2
description: "The XP rules: the daily doubling ladder for swaps, bridges and liquidity, eligible pools, holding boosts, daily GM, tasks and referrals."
---

# How to earn XP

These are the rules the daily distribution applies, as of **14 December 2026**. Rule changes are listed in the [changelog](/quests/distribution#rule-changes).

```mermaid
flowchart TD
  A["Your activity on AchSwap"] --> B{"Which kind?"}
  B -->|"Regular or gasless swap<br/>(Arc or Base) or bridge"| C["Add up the UTC day's<br/>swap total and bridge total"]
  B -->|"Liquidity in an eligible<br/>Arc USDC pool"| L["Held 24 h? V3 in range?<br/>Checked every 30 min"]
  B -->|"Daily GM (Arc), task,<br/>first username"| I["Added at once"]
  C --> D["Count ladder steps:<br/>$1, $2, $4 … $524,288"]
  L --> LD["Count ladder steps on the<br/>liquidity value × holding boost"]
  D --> M["× 1 for swaps, × 1.2 for bridges<br/>(× 1.5 more on genesis days)"]
  LD --> N["0.5 XP per step a day"]
  M --> R["Your referrer gets 10% of this,<br/>up to 2,500 XP a week"]
  N --> R
  R --> S["Daily distribution after 00:00 UTC<br/>adds the day to your total"]
  I --> T["Your total sets your level and rank"]
  S --> T
```

| Source | Networks | XP | When it is added |
|---|---|---|---|
| Swaps (regular & gasless) | Arc & Base | 1 per step of the daily ladder | Daily, after 00:00 UTC |
| Bridges | 65+ chains via LI.FI widget | 1.2 per step, on a ladder of their own | Daily, after 00:00 UTC |
| Liquidity | Arc only | 0.5 per step a day, × up to 1.75 for holding | Daily, after 00:00 UTC |
| Daily GM | Arc only | 1 a day, +20 on every 30th day in a row | At once |
| Tasks | Wallet signature | The task's reward (25 for most) | At once |
| First username | Wallet signature | 20, once | At once |
| Referrals | Arc & Base | 10% of your friends' swap, bridge and liquidity XP | Daily, after 00:00 UTC |

## The daily ladder

Swaps, bridges and liquidity are not paid per dollar. Each UTC day, your USD total **V** climbs a logarithmic doubling ladder capped at 20 steps:

$$
\text{Steps}(V) = \begin{cases}
0 & \text{if } V < 1 \\
\min\!\Bigl(20,\; \bigl\lfloor \log_2 V \bigr\rfloor + 1\Bigr) & \text{if } V \ge 1
\end{cases}
$$

$$
\text{XP}_{\text{day}} = \text{Steps}(V_{\text{swap}}) + 1.2 \cdot \text{Steps}(V_{\text{bridge}}) + 0.5 \cdot \text{Steps}\!\bigl(b_{\text{hold}} \cdot V_{\text{LP}}\bigr)
$$

where `b_hold` is your eligible Arc liquidity holding boost (`1.00`, `1.25`, `1.50`, or `1.75`; genesis days apply an additional `× 1.5` swap/bridge multiplier). Every doubling step reached earns XP:

| Day's total | Steps | | Day's total | Steps |
|---|---|---|---|---|
| $1 | 1 | | $1,000 | 10 |
| $2 | 2 | | $10,000 | 14 |
| $10 | 4 | | $100,000 | 17 |
| $100 | 7 | | $524,288 or more | 20 (the top) |

Your first dollars count the most, so a new user sees progress on day one, and a hundred times the money earns only about seven more steps. Splitting a trade into smaller ones earns nothing extra: what counts is the day's total.

## Swaps and bridges

- **Swaps (Arc & Base)** earn **1 XP per step** of your combined UTC day's swap total across both **Arc Mainnet (`5042`)** and **Base Mainnet (`8453`)** — including both regular swaps and [gasless swaps](/achswap/gasless).
- **Bridges** earn **1.2 XP per step** on a ladder of their own, so a wallet that both swaps and bridges earns more than one that puts everything into either.
- **What counts:**
  - **AchSwap routes:** every swap through `AchRouteExecutorV3` (Arc) or `AchRouteExecutorBase` (Base) counts automatically — including at the current **0%** regular swap fee.
  - **Gasless swaps:** every swap through `AchSponsoredExecutorV5` (Arc) or `AchSponsoredExecutorBaseV5` (Base) counts automatically (details below).
  - **External aggregator & bridge routes:** KyberSwap and LI.FI routes count when they carry AchSwap's verified integrator fee mark (gasless swaps and LI.FI bridges through AchSwap's widget). Trades executed on other sites do not count.
- **How USD value is priced:** USD values are resolved dynamically from AchSwap's live 4-layer pricing engine (local Base/Arc router reference prices → cached market snapshot → DeFiLlama → bounded 24-hour last-known-good store; verified non-yield USD stablecoins are valued at $1.00, with zero hardcoded volatile token prices). Verified Base tokens outside major asset classes (such as RWA pairs) use funded Base router reference prices. If a token cannot be reliably priced, it is recorded at $0 USD rather than awarding unintended XP.
- **Genesis:** swaps and bridges on 16 to 19 September 2026 (UTC), Arc Mainnet's first days, earn 1.5 times (bridges 1.8 times).
- **History:** everything since Arc Mainnet's launch on 16 September 2026 counts, once. A transaction recorded late (a bridge that completes after it starts, for example) is added by the next daily distribution and never counted twice.

Example: $60 of regular swaps on Arc and $40 of gasless swaps on Base in the same UTC day make **$100** total swap volume = **7 steps = 7 XP**. $50 of bridges the same day reaches 6 steps on the bridge ladder = **7.2 XP**.

### Gasless swaps and XP {#gasless-swaps-and-xp}

**Yes — gasless swaps earn XP on the exact same daily swap ladder as regular swaps**, with no penalty and no extra steps required:

- **Credited to your wallet, not the relayer:** Even though an AchSwap relayer broadcasts the transaction and pays network gas, the volume ledger reads the `SponsoredExecuted` event emitted by `AchSponsoredExecutorV5` (Arc) or `AchSponsoredExecutorBaseV5` (Base) and credits 100% of the trade volume and XP to `order.user` — the wallet that signed the Permit2 order. Relayer wallets and executor contracts are permanently excluded from earning XP.
- **Valued on actual `spentIn`:** The on-chain `SponsoredExecuted` event emits the exact input spent (net of any refunded leftover input from partial fills). Your swap's USD volume is calculated from that actual spent amount using the same live dynamic pricing rules as regular swaps.
- **Counted exactly once (no double-counting):** Internally, a gasless swap executes through `AchRouteExecutorV3` / `AchRouteExecutorBase`, KyberSwap, or LI.FI in the same transaction. The volume ledger explicitly deduplicates those inner `Executed` / `Swapped` events (and skips executor-sent LI.FI transfers), so a gasless swap is never counted twice.
- **Same daily ladder & referrals:** Gasless swap volume combines with your regular Arc and Base swap volume for the UTC day, settles at 00:05 UTC with everything else, and qualifies your referrer for the standard 10% referral XP share.

## Liquidity

> **Arc Mainnet only:** Liquidity XP applies exclusively to eligible AchSwap V2 and V3 pools on **Arc Mainnet (`5042`)**. AchSwap does not host liquidity pools on Base Mainnet (`8453`); on Base, only swaps count toward daily XP.

| Rule | |
|---|---|
| Pools | AchSwap V2 and V3 pools on Arc of **USDC/EURC**, **USDC/Circle BTC**, **USDC/Gold** (XAUM) and **USDC/WETH**. Other pools earn no XP |
| Rate | Your liquidity in those pools, added up, climbs the same ladder: 0.5 XP a day per step. $200 earns 4 XP a day, $1,000 earns 5, $1,000,000 earns 10 |
| Minimum hold | 24 hours. Liquidity starts earning only after it has been held 24 hours, and only for the time held after that |
| Holding boost | × 1.00 from 24 hours, × 1.25 from 7 days, × 1.50 from 14 days, × 1.75 from 30 days |
| V3 positions | Earn only while in range. Out of range, they keep their age but earn nothing |
| Checked | Every 30 minutes; each check pays a 48th of the day's rate |

How holding time is counted:

- **Adding to a position:** the added liquidity is new and waits its own 24 hours. It never borrows the age of what was already there.
- **Removing part of a position:** what you added most recently goes first, so what stays keeps its age.
- **Removing and adding back within 30 minutes:** counted as new liquidity; it starts again.
- **Moving a position to another wallet** (an LP token transfer, a V3 NFT transfer): it starts again in the new wallet.
- **Several positions:** they share one ladder, so splitting the same liquidity across positions earns nothing extra.

Liquidity held for 6 hours and then removed earns nothing. Held for 30 hours, it earns for the last 6.

## Daily GM

> **Arc Mainnet only:** Daily GM check-ins operate on Arc Mainnet (`5042`).

Say GM once per UTC day on the Tasks page for 1 XP. Every 30th day in a row adds 20 XP, so 30 days in a row earn 50 XP, and every 30 days after that earn 50 again, for as long as the streak lasts. Missing a day resets the streak. GM resets at 00:00 UTC.

## Tasks

| Task | XP | How it is checked |
|---|---|---|
| Set a username | 20, once | Your first AchSwap username (even if your wallet already displays a verified `*.base.eth` Basename) |
| Post about AchSwap | 25 | **Post on X** opens X with the text filled in. Post it (you may add to it), then paste the link to your post. The post must be public and contain the text. Each post, and each X account, counts once per task |
| Join Telegram | 25 | Join the channel, then sign in with Telegram on the page so membership can be checked |
| Join Discord | 25 | Connect Discord and join the server; membership is checked |
| Limited tasks | As shown | Tasks added by the AchSwap team, each with its own reward and check. Some have an end time: the card counts down, and the task closes at that moment |

Each task pays once per wallet. Its XP is added the moment it is verified.

## Referrals

- **Your link:** the Invite page shows your invite link. A friend who opens it and connects a wallet is tied to you, once and for good. A wallet has one referrer, and you cannot refer yourself.
- **What you earn:** 10% of the XP your friends earn from swaps, bridges and liquidity. Not from their GM, tasks or own referrals.
- **Weekly limit:** up to 2,500 referral XP per UTC week (Monday to Sunday), across everyone you invite. XP above it is not paid or carried over.
- **Confirmation:** a referral is confirmed when your friend first earns swap, bridge or liquidity XP.

## Who does not earn

AchSwap's own wallets (the deployer and the gasless relayers) earn no XP of any kind and are not on the leaderboard. AchSwap's contracts across Arc and Base — including route executors (`AchRouteExecutorV3`, `AchRouteExecutorBase`), gasless executors (`AchSponsoredExecutorV5`, `AchSponsoredExecutorBaseV5`, and prior versions), KyberSwap/LI.FI routers, LI.FI fee forwarders, and treasuries — never earn either.

The bridge multiplier, the liquidity rate and boosts, and the referral share and weekly limit are settings AchSwap can change. Changes apply from the next distribution and are shown on the Quests page.
