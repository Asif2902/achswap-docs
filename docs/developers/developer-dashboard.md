---
sidebar_position: 2
title: Developer Dashboard
sidebar_label: Developer Dashboard
description: "Manage your AchSwap API key, inspect Quoted vs Routed volume charts, track partner fee earnings, and test endpoints in the Developer Portal."
---

# Developer Dashboard

The [AchSwap Developer Portal](https://developer.achswap.app) gives you a self-service dashboard to create and manage your API key, monitor live usage and volume over a rolling 90-day window, track confirmed partner fee earnings, and test `/api/v1` endpoints interactively.

Sign in with **Google** or **GitHub** to open your dashboard.

## Overview

The **Overview** tab displays telemetry across your account over a selectable **1D**, **3D**, **7D**, **30D**, or **90D** window (hourly buckets for `1D` and `3D`; UTC daily buckets for `7D`, `30D`, and `90D`).

### Summary cards

- **Total requests:** Total authenticated calls broken down by quotes, swaps, and metadata calls (`/tokens`, `/volume`).
- **Success rate & Failed requests:** Overall success percentage alongside error, no-route, and rate-limited counts.
- **Quotes & latency:** Total quotes served with `p50` and `p95` response latency in milliseconds.
- **Volume (Traded vs Quoted):** Both figures are always displayed side by side:
  - **Traded:** Swaps generated with your API key that actually settled on chain via `AchRouteExecutorV3` (and prior `AchRouteExecutorV2` history), matched automatically by the route hash emitted on chain.
  - **Quoted:** Total USD value your key asked AchSwap to price. A quote is not a settled trade — it only counts toward **Traded** once a user signs and mines the transaction.
- **Partner earnings:** Confirmed on-chain partner fees paid to your `feeRecipient` address (up to `1%` / `100 bps`), alongside estimated fees from recent quotes.

### Charts

The Overview tab includes three time-series charts with interactive hover breakdowns:

- **Quoted volume (USD):** Shows how much USD volume was quoted through your API key in each hour or day, along with the quote count on hover.
- **Routed volume (USD):** Shows how much USD volume has actually been routed and settled on chain in each hour or day, along with confirmed partner fees earned in that bucket.
- **Requests & quotes:** Tracks total requests, quotes, swaps, and failed calls over the selected time window.

### Breakdowns and confirmed swaps

Below the charts, the dashboard breaks down traffic by **Top protocols**, **Top tokens**, **Requests by endpoint**, and **Failure breakdown**, followed by a **Recent confirmed on-chain partner fee swaps** table linking directly to each transaction on the Arc explorer.

## API keys

- **One active key per account:** Your free account includes `60 calls/min` and `10` concurrent in-flight requests.
- **Shown once:** AchSwap stores only a SHA-256 hash of your key. Copy and store the `ach_dev_…` secret in your server's environment variables when you create it.
- **Rotation:** If a key is lost or compromised, revoke it and generate a replacement immediately. Rate-limit budgets are tracked per account (not per key), and accounts can issue up to 10 keys in any 24-hour window.

## Playground

The **Playground** tab lets you test `POST /v1/quote`, `POST /v1/swap`, `GET /v1/tokens`, and `GET /v1/volume` directly against Arc Mainnet without writing boilerplate first:

1. Pick an endpoint and enter your parameters (token pair, amount, optional `slippageBps`, `feeBps`, and `feeRecipient`).
2. Run the request and inspect the live **Response**, ready-to-copy **Code** snippets, and **Headers** (`X-RateLimit-*`, `X-Request-Id`).

## Base Mainnet & multi-chain status (On hold)

The Developer Portal currently serves **Arc Mainnet (`5042`)** only. Extending the Developer Portal and `/api/v1` to **Base Mainnet (`8453`)** is a long-running process and is **on hold** until AchSwap completes onboarding and gains full access across all Base liquidity pools (including private and permissioned pools).

## Plans and support

Free accounts start at `60 calls/min` and `10` concurrent in-flight requests. For higher custom throughput or dedicated support, email **[support@achswap.app](mailto:support@achswap.app)** with your project details, portal account email, and expected requests per minute.
