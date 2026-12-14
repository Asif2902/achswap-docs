---
sidebar_position: 1
title: Quests and XP
description: "AchSwap's XP program: levels and badges, profiles, the leaderboard and the Quests page. XP is not a token."
---

# Quests and XP

:::info Status, 14 December 2026
**XP and the Quests page are live across Arc and Base.** Verified regular and gasless swaps on **both Arc Mainnet (`5042`) and Base Mainnet (`8453`)**, bridges, and eligible Arc liquidity are counted and distributed every day after 00:00 UTC. On-chain liquidity XP and Daily GM check-ins operate on Arc Mainnet only (there is no AchSwap-hosted liquidity on Base). Visit [trade.achswap.app/quests](https://trade.achswap.app/quests) to view your XP, level, tasks, invite link, and the leaderboard.
:::

:::note XP is not a token
XP measures your activity on AchSwap. It is not a token, has no monetary value, and can't be transferred or sold. Earning XP does not, by itself, entitle you to any token allocation, airdrop or other reward. Only an official announcement from AchSwap that says so explicitly could create such a commitment; nothing on this page does.
:::

Using AchSwap earns **XP**. Swaps, bridges, liquidity, a daily GM, tasks and inviting friends all add to one total, which sets your **level** (1 to 20), its **badge**, and your place on the **leaderboard**. Everything happens on the Quests page at [trade.achswap.app/quests](https://trade.achswap.app/quests). Your wallet is your account: connect it and you are in.

There is nothing to claim. Task and GM XP is added the moment you finish. Swaps, bridges, liquidity and referrals are added every day shortly after 00:00 UTC, for the day that just ended. See [when XP is added](/quests/distribution).

## The Quests page

| Page | What it shows |
|---|---|
| **Overview** | Your profile, level, badge and XP, what the next daily distribution will add, and your XP history award by award |
| **Activity** | Today's swaps, bridges and liquidity on the daily ladder, and how much each earns |
| **Tasks** | The daily GM and every task, with its reward |
| **Leaderboard** | Your rank, and the top wallets by XP, liquidity or volume |
| **Invite** | Your invite link and what it earns |

## Levels and badges

Every level has a badge, in one of seven tiers: Bronze, Silver, Gold, Platinum, Diamond, Mythic and Legendary.

| Level | Badge | XP | | Level | Badge | XP |
|---|---|---|---|---|---|---|
| 1 | 🥉 Bronze I — Initiate | 0 | | 11 | 💎 Platinum II — Dominant | 950 |
| 2 | 🥉 Bronze II — Seeker | 10 | | 12 | 💎 Platinum III — Sovereign | 1,400 |
| 3 | 🥉 Bronze III — Vanguard | 25 | | 13 | 💠 Diamond I — Celestial | 2,100 |
| 4 | 🥈 Silver I — Ascendant | 45 | | 14 | 💠 Diamond II — Immortal | 3,100 |
| 5 | 🥈 Silver II — Striker | 75 | | 15 | 💠 Diamond III — Divine | 4,500 |
| 6 | 🥈 Silver III — Elite | 120 | | 16 | 🔮 Mythic I — Eternal | 6,600 |
| 7 | 🥇 Gold I — Champion | 190 | | 17 | 🔮 Mythic II — Transcendent | 9,700 |
| 8 | 🥇 Gold II — Conqueror | 300 | | 18 | 🔮 Mythic III — Ascended | 14,000 |
| 9 | 🥇 Gold III — Warlord | 450 | | 19 | 👑 Legendary — Apex | 20,500 |
| 10 | 💎 Platinum I — Exalted | 650 | | 20 | 👑 Legendary — ??? | 30,000 |

Every wallet starts at level 1. The first levels come within a day; each level after that costs about 1.45 times the one before, so level 20 takes more than a year of the most XP a wallet can earn. When you reach a new level, the page plays a short level-up animation with your new badge once, on whichever device you open next. Your badge shows on your profile and on the leaderboard.

## Your profile

- **Username:** shown on the leaderboard instead of your wallet address. 3 to 20 characters: letters, numbers and underscores. Your first username earns 20 XP, once. You can change it later; a name another wallet uses is taken.
- **Basenames (`*.base.eth`):** if your wallet owns a primary **Basename** on Base Mainnet (resolved via Base's L2Resolver using ENSIP-19 reverse records with strict forward-address verification to prevent spoofing), AchSwap automatically displays your verified `name.base.eth` (and safe `https://` Basename avatar if set) in the wallet button on Base and across your Quests profile and leaderboard. Display precedence on Quests & Leaderboard is: **custom AchSwap username** → **verified `*.base.eth` Basename** → **shortened `0x…` address**. You can still set a custom AchSwap username at any time to claim the one-time 20 XP task.
- **Profile picture:** click your avatar on the Overview. PNG, JPEG, WebP or GIF, up to 2 MB. It is cropped to a square (a GIF shows its first frame) and shown on your profile and the leaderboard (taking precedence over a Basename avatar). You can remove it at any time.

Setting a username or a picture asks your wallet to sign a message. Signing costs no gas and moves no funds.

## The leaderboard

Wallets are ranked by XP. The **Liquidity** and **Volume** tabs re-sort the same wallets by their eligible liquidity and their swap and bridge volume. AchSwap's own wallets (the deployer and the gasless relayers) earn no XP and are not listed.

Next: [how to earn XP](/quests/earning-xp).
