---
sidebar_position: 2
title: System status
description: "Check live availability for AchSwap trading, APIs, MCP server, and Arc Mainnet contract state (protocol fee, active adapters, and 48-hour timelocks) at status.achswap.app."
---

# System status

Check live service health and on-chain contract status at **[status.achswap.app](https://status.achswap.app)**.

The status page is hosted independently from AchSwap's trading servers so it stays reachable during an incident. It is read-only: checks run automatically on a 5-minute schedule on the server, and results are cached between runs.

## What is monitored

Every 5 minutes, the monitor checks eight components across three groups:

| Group | Component | What is checked |
| --- | --- | --- |
| Core Trading | **AchSwap Trading App** | `trade.achswap.app` availability and response time. |
| Core Trading | **Core API & State** | `trade.achswap.app/health` API server and router liveness. |
| Core Trading | **Swap Quotes & Routing** | Live `POST /api/v1/quote` simulation (10 USDC → EURC on Arc Mainnet) verifying quote generation and on-chain verification. |
| Developer & AI | **Developer API (v1)** | `trade.achswap.app/api/v1/tokens` availability and latency. |
| Developer & AI | **Developer Portal** | `developer.achswap.app` sign-in and dashboard availability. |
| Developer & AI | **AchSwap MCP Server** | `trade.achswap.app/mcp/health` remote MCP connector status, index health and version. |
| On-Chain & Ecosystem | **Arc Mainnet & Executor V2** | Arc Mainnet RPC liveness, latest block, and live `AchRouteExecutorV2` contract state. |
| On-Chain & Ecosystem | **Landing & Documentation** | `achswap.app` and `docs.achswap.app` reachability. |

### How incidents are confirmed

To avoid false alarms from brief network or RPC blips:

- Each failing check is retried before the cycle finishes.
- On a first failure, the monitor runs a confirmation re-check 30 seconds later before marking the component degraded.
- A component is marked down only after failing two consecutive cycles.
- Issues on non-core surfaces (such as the marketing website or documentation) are reported on their own row and never flag core swap execution as down.

## Live on-chain contract status

The status page reads `AchRouteExecutorV2` (`0xF69036De0e32566CfF7C79c29229D441cdE3e48E`) directly from Arc Mainnet RPC on every check cycle and displays:

- **Current protocol fee:** read live from `feeConfig()` (currently **0% / 0 bps** promotional rate on regular and Developer API swaps; this promotional rate is not permanent and is always read live from the contract).
- **Pause state:** whether `paused()` is active on the executor.
- **Active execution adapters:** dynamically scanned from the executor's `adapters(uint16)` mapping, with direct ArcScan links for each active adapter.
- **Upcoming 48-hour timelocked updates:** any scheduled protocol fee increase (`pendingProtocolFeeBps`), fee recipient change (`pendingProtocolFeeRecipient`), newly scheduled adapter (`pendingAdapters`), or pending ownership transfer (`pendingOwner`), together with the UTC activation timestamp when it becomes eligible.

See [Smart contracts](/technical/smart-contracts#what-the-owners-can-and-cannot-do) and [Fees](/technical/fee-structure#achswap-routes) for the full on-chain timelock rules.

## Machine-readable JSON feed

Integrators and monitoring tools can poll the read-only JSON endpoint:

```http
GET https://status.achswap.app/api/status
```

The response includes:

- `overall`: summary `status` (`operational`, `degraded`, or `outage`), `headline`, and `detail`;
- `components`: per-component `status`, `latencyMs`, `uptime24hPct`, `summary`, `lastCheckedAt`, and rolling `history`;
- `protocol`: live Arc Mainnet `blockNumber`, `executorAddress`, `paused`, `feeConfig`, active `adapters` (`activeAdapterCount`, `maxAdapterSlots`), and `pending` 48-hour timelocks (`protocolFee`, `feeRecipient`, `owner`, `adapters`, `count`);
- `platform`: live enabled `features` and active `routing` aggregators;
- `updates`: recent status and protocol transitions observed since the monitor started.

Poll no more than once every 1–5 minutes; underlying probes refresh every 5 minutes (`checkIntervalSec: 300`).
