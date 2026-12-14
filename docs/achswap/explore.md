---
sidebar_position: 8
description: Browse and search tokens trading on Arc Mainnet (5042) and Base Mainnet (8453) with live price, volume, liquidity, on-chain Multicall3 decimals verification, and multi-source logo enrichment.
---

# Explore tokens

The **Explore** page lists tokens trading on your currently selected network — **Arc Mainnet (`5042`)** or **Base Mainnet (`8453`)** — ranked by trading volume, with live market data:

| Column | Meaning |
| --- | --- |
| **Price** | Latest USD price (DEX Screener, with Base router reference-price fallback for tokens outside standard aggregator feeds such as tokenized RWAs). |
| **24h %** | Price change over the last 24 hours. |
| **24h Volume** | Value traded across DEXs on the selected chain over the last 24 hours. |
| **Market Cap** | Price × circulating supply, as reported for the token. |
| **Liquidity** | Total value locked across the token's pools (shown on wide screens). |

Market data combines [DEX Screener](https://dexscreener.com) with AchSwap's own indexed routers and refreshes every few minutes.

## Token metadata, decimals, and logos

- **On-chain `decimals()` verification:** Token decimals are verified directly against chain state via **Multicall3** (with GeckoTerminal metadata fallback and automatic client-side self-healing on custom token imports), ensuring non-standard decimals (such as 6-decimal stablecoins, 8-decimal wrapped BTC, or 18-decimal ERC-20s) never cause display or quote-scaling errors.
- **Multi-source logo resolution:** Token icons are enriched across curated lists, DEX Screener (including secondary base-pair lookups), and GeckoTerminal/CoinGecko batch metadata, served through AchSwap's image proxy so verified logos load reliably across both Arc and Base.

## Search

Type a token name, symbol, or contract address to search across the selected network, including tokens outside the top ranked list.

## Trade a token

Click any token to open the Swap page pre-filled with a trade into that token (`USDC → token` on Arc; `ETH → token` or `USDC → ETH` on Base). Tokens found via search or address import are saved to your local browser token list after on-chain `decimals()` verification.

## A listing is not an endorsement

Anyone can deploy a token on Arc or Base with any name or symbol, including imitating a well-known asset. Before buying:

- **Verify the contract address** against the project's official channels.
- **Check liquidity.** Thin pools can be hard to exit and suffer steep price impact even on small trades.
- **Watch for warnings on the Swap page.** AchSwap flags unverified tokens and warns when no provider can quote a sell route back.

AchSwap's native routers do not route fee-on-transfer, rebasing, or transfer-restricted tokens. See [smart routing](/achswap/smart-routing).
